import request from "supertest";
import { NOW, bearer, createTestContext, eventPayload } from "./helpers";

async function setup(eventOverrides: Record<string, unknown> = {}) {
  const ctx = createTestContext();
  const admin = await ctx.loginAsAdmin();
  const alice = await ctx.registerUser("Alice");
  const bob = await ctx.registerUser("Bob");
  const created = await request(ctx.app).post("/api/events").set(bearer(admin)).send(eventPayload(eventOverrides));
  const event = created.body;
  const book = (token: string, body: unknown, eventId = event.id) =>
    request(ctx.app)
      .post(`/api/events/${eventId}/book`)
      .set(bearer(token))
      .send(body as object);
  const seats = async () =>
    (await request(ctx.app).get(`/api/events/${event.id}`).set(bearer(admin))).body.seatsAvailable as number;
  const myBookings = (token: string) => request(ctx.app).get("/api/bookings/me").set(bearer(token));
  const cancel = (token: string, bookingId: number) =>
    request(ctx.app).post(`/api/bookings/${bookingId}/cancel`).set(bearer(token));
  return { ...ctx, admin, alice, bob, event, book, seats, myBookings, cancel };
}

describe("POST /api/events/:id/book", () => {
  it("books tickets, records the booking and decreases seats available", async () => {
    const { book, alice, event, seats } = await setup();

    const res = await book(alice.token, { tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(Number),
      tickets: 2,
      ticketPrice: 1499.5,
      totalPrice: 2999,
      status: "confirmed",
      bookedAt: NOW.toISOString(),
      cancelledAt: null,
      event: {
        id: event.id,
        code: event.code,
        name: event.name,
        venue: event.venue,
        category: event.category,
        dateTime: event.dateTime,
      },
    });
    expect(await seats()).toBe(98);
  });

  it("stores the booking against the user, event and booking time", async () => {
    const { book, alice, event, db } = await setup();

    await book(alice.token, { tickets: 3 });

    const row = db.prepare("SELECT user_id, event_id, tickets, total_cents, status, booked_at FROM bookings").get();
    expect(row).toEqual({
      user_id: alice.id,
      event_id: event.id,
      tickets: 3,
      total_cents: 449850,
      status: "confirmed",
      booked_at: NOW.toISOString(),
    });
  });

  it("allows booking every remaining seat", async () => {
    const { book, alice, seats } = await setup({ seatsAvailable: 5 });

    const res = await book(alice.token, { tickets: 5 });

    expect(res.status).toBe(201);
    expect(await seats()).toBe(0);
  });

  it.each([
    ["zero tickets", { tickets: 0 }],
    ["negative tickets", { tickets: -2 }],
    ["fractional tickets", { tickets: 1.5 }],
    ["tickets as a string", { tickets: "2" }],
    ["no ticket count", {}],
  ])("rejects %s and leaves seats unchanged", async (_label, body) => {
    const { book, alice, seats } = await setup();

    const res = await book(alice.token, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(await seats()).toBe(100);
  });

  it("rejects more tickets than seats available and leaves seats unchanged", async () => {
    const { book, alice, seats } = await setup({ seatsAvailable: 3 });

    const res = await book(alice.token, { tickets: 4 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("NOT_ENOUGH_SEATS");
    expect(res.body.error.message).toContain("3");
    expect(await seats()).toBe(3);
  });

  it("rejects booking a sold-out event", async () => {
    const { book, alice, bob } = await setup({ seatsAvailable: 1 });
    await book(alice.token, { tickets: 1 });

    const res = await book(bob.token, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("NOT_ENOUGH_SEATS");
  });

  it("rejects booking an event whose start time has passed", async () => {
    const { book, alice, setNow, seats } = await setup({ dateTime: "2030-01-05T10:00:00.000Z" });
    setNow(new Date("2030-01-05T10:00:00.000Z"));

    const res = await book(alice.token, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EVENT_STARTED");
    expect(await seats()).toBe(100);
  });

  it("never oversells when two bookings race for the last seats", async () => {
    const { book, alice, bob, seats } = await setup({ seatsAvailable: 100 });

    const results = await Promise.all([book(alice.token, { tickets: 60 }), book(bob.token, { tickets: 60 })]);

    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await seats()).toBe(40);
  });

  it("returns 404 for an unknown event and 401 without a token", async () => {
    const { app, book, alice } = await setup();

    expect((await book(alice.token, { tickets: 1 }, 9999)).status).toBe(404);
    expect((await request(app).post("/api/events/1/book").send({ tickets: 1 })).status).toBe(401);
  });
});

describe("GET /api/bookings/me", () => {
  it("lists only the logged-in user's bookings, newest first", async () => {
    const { book, alice, bob, myBookings, setNow } = await setup();
    await book(alice.token, { tickets: 1 });
    setNow(new Date(NOW.getTime() + 60_000));
    await book(alice.token, { tickets: 4 });
    await book(bob.token, { tickets: 2 });

    const res = await myBookings(alice.token);

    expect(res.status).toBe(200);
    expect(res.body.map((b: { tickets: number }) => b.tickets)).toEqual([4, 1]);
  });

  it("keeps the price paid even if the event price changes later", async () => {
    const { app, admin, book, alice, event, myBookings } = await setup();
    await book(alice.token, { tickets: 2 });
    await request(app).put(`/api/events/${event.id}`).set(bearer(admin)).send({ ticketPrice: 5000 });

    const res = await myBookings(alice.token);

    expect(res.body[0].ticketPrice).toBe(1499.5);
    expect(res.body[0].totalPrice).toBe(2999);
  });

  it("drops bookings for an event the admin deleted", async () => {
    const { app, admin, book, alice, event, myBookings } = await setup();
    await book(alice.token, { tickets: 2 });

    await request(app).delete(`/api/events/${event.id}`).set(bearer(admin));

    expect((await myBookings(alice.token)).body).toEqual([]);
  });

  it("requires authentication", async () => {
    const { app } = await setup();

    expect((await request(app).get("/api/bookings/me")).status).toBe(401);
  });
});

describe("POST /api/bookings/:id/cancel", () => {
  it("cancels the booking and returns its tickets to the event", async () => {
    const { book, cancel, alice, seats, setNow } = await setup();
    const booking = (await book(alice.token, { tickets: 5 })).body;
    const cancelTime = new Date(NOW.getTime() + 3_600_000);
    setNow(cancelTime);

    const res = await cancel(alice.token, booking.id);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: booking.id, status: "cancelled", cancelledAt: cancelTime.toISOString() });
    expect(await seats()).toBe(100);
  });

  it("only lets the user who made the booking cancel it", async () => {
    const { book, cancel, alice, bob, admin, seats } = await setup();
    const booking = (await book(alice.token, { tickets: 2 })).body;

    const byBob = await cancel(bob.token, booking.id);
    const byAdmin = await cancel(admin, booking.id);

    expect(byBob.status).toBe(403);
    expect(byAdmin.status).toBe(403);
    expect(await seats()).toBe(98);
  });

  it("cannot cancel the same booking twice", async () => {
    const { book, cancel, alice, seats } = await setup();
    const booking = (await book(alice.token, { tickets: 2 })).body;
    await cancel(alice.token, booking.id);

    const res = await cancel(alice.token, booking.id);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("ALREADY_CANCELLED");
    expect(await seats()).toBe(100);
  });

  it("cannot cancel once the event has started", async () => {
    const { book, cancel, alice, seats, setNow } = await setup({ dateTime: "2030-01-05T10:00:00.000Z" });
    const booking = (await book(alice.token, { tickets: 2 })).body;
    setNow(new Date("2030-01-05T10:00:00.000Z"));

    const res = await cancel(alice.token, booking.id);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EVENT_STARTED");
    expect(await seats()).toBe(98);
  });

  it("returns 404 for an unknown booking", async () => {
    const { cancel, alice } = await setup();

    expect((await cancel(alice.token, 9999)).status).toBe(404);
  });
});
