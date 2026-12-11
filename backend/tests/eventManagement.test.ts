import request from "supertest";
import { bearer, createTestContext, eventPayload } from "./helpers";

async function setup() {
  const ctx = createTestContext();
  const admin = await ctx.loginAsAdmin();
  const { token: user } = await ctx.registerUser();
  const created = await request(ctx.app).post("/api/events").set(bearer(admin)).send(eventPayload());
  return { ...ctx, admin, user, event: created.body };
}

describe("GET /api/events/:id", () => {
  it("returns a single event", async () => {
    const { app, user, event } = await setup();

    const res = await request(app).get(`/api/events/${event.id}`).set(bearer(user));

    expect(res.status).toBe(200);
    expect(res.body).toEqual(event);
  });

  it("returns 404 for an unknown event", async () => {
    const { app, user } = await setup();

    const res = await request(app).get("/api/events/9999").set(bearer(user));

    expect(res.status).toBe(404);
  });
});

describe("PUT /api/events/:id", () => {
  it("lets an admin update some of an event's details", async () => {
    const { app, admin, event } = await setup();

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set(bearer(admin))
      .send({ name: "Rock Night: Encore", ticketPrice: 1999 });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ...event, name: "Rock Night: Encore", ticketPrice: 1999 });
  });

  it("allows an event to keep its own code", async () => {
    const { app, admin, event } = await setup();

    const res = await request(app).put(`/api/events/${event.id}`).set(bearer(admin)).send({ code: event.code });

    expect(res.status).toBe(200);
  });

  it("rejects changing the code to one used by another event", async () => {
    const { app, admin, event } = await setup();
    await request(app)
      .post("/api/events")
      .set(bearer(admin))
      .send(eventPayload({ code: "JAZZ-1" }));

    const res = await request(app).put(`/api/events/${event.id}`).set(bearer(admin)).send({ code: "jazz-1" });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("DUPLICATE_EVENT_CODE");
  });

  it("rejects an empty update and invalid values", async () => {
    const { app, admin, event } = await setup();

    const empty = await request(app).put(`/api/events/${event.id}`).set(bearer(admin)).send({});
    const invalid = await request(app).put(`/api/events/${event.id}`).set(bearer(admin)).send({ ticketPrice: -5 });

    expect(empty.status).toBe(400);
    expect(invalid.status).toBe(400);
  });

  it("returns 404 for an unknown event and 403 for non-admins", async () => {
    const { app, admin, user, event } = await setup();

    const missing = await request(app).put("/api/events/9999").set(bearer(admin)).send({ name: "x" });
    const forbidden = await request(app).put(`/api/events/${event.id}`).set(bearer(user)).send({ name: "x" });

    expect(missing.status).toBe(404);
    expect(forbidden.status).toBe(403);
  });
});

describe("DELETE /api/events/:id", () => {
  it("lets an admin delete an event", async () => {
    const { app, admin, event } = await setup();

    const res = await request(app).delete(`/api/events/${event.id}`).set(bearer(admin));
    const after = await request(app).get(`/api/events/${event.id}`).set(bearer(admin));

    expect(res.status).toBe(204);
    expect(after.status).toBe(404);
  });

  it("returns 404 for an unknown event and 403 for non-admins", async () => {
    const { app, admin, user, event } = await setup();

    expect((await request(app).delete("/api/events/9999").set(bearer(admin))).status).toBe(404);
    expect((await request(app).delete(`/api/events/${event.id}`).set(bearer(user))).status).toBe(403);
  });
});

describe("POST /api/events/:id/add-seats", () => {
  it("adds seats to the event's availability", async () => {
    const { app, admin, event } = await setup();

    const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(bearer(admin)).send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(150);
  });

  it.each([[0], [-10], [2.5], ["ten"]])("rejects an invalid seat count of %s", async (seats) => {
    const { app, admin, event } = await setup();

    const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(bearer(admin)).send({ seats });
    const after = await request(app).get(`/api/events/${event.id}`).set(bearer(admin));

    expect(res.status).toBe(400);
    expect(after.body.seatsAvailable).toBe(100);
  });

  it("is admin only and returns 404 for unknown events", async () => {
    const { app, admin, user, event } = await setup();

    const forbidden = await request(app).post(`/api/events/${event.id}/add-seats`).set(bearer(user)).send({ seats: 5 });
    const missing = await request(app).post("/api/events/9999/add-seats").set(bearer(admin)).send({ seats: 5 });

    expect(forbidden.status).toBe(403);
    expect(missing.status).toBe(404);
  });
});
