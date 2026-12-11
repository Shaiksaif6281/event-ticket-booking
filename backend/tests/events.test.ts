import request from "supertest";
import { bearer, createTestContext, eventPayload } from "./helpers";

describe("Event endpoints are protected", () => {
  it("rejects requests without a token", async () => {
    const { app } = createTestContext();

    const res = await request(app).get("/api/events");

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  it("rejects requests with an invalid token", async () => {
    const { app } = createTestContext();

    const res = await request(app).get("/api/events").set(bearer("not-a-real-token"));

    expect(res.status).toBe(401);
  });

  it("forbids regular users from creating events", async () => {
    const { app, registerUser } = createTestContext();
    const { token } = await registerUser();

    const res = await request(app).post("/api/events").set(bearer(token)).send(eventPayload());

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });
});

describe("POST /api/events", () => {
  it("lets an admin create an event with all required details", async () => {
    const { app, loginAsAdmin } = createTestContext();
    const token = await loginAsAdmin();

    const res = await request(app).post("/api/events").set(bearer(token)).send(eventPayload());

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(Number),
      code: "ROCK-2030",
      name: "Rock Night",
      venue: "Bengaluru Palace Grounds",
      category: "concert",
      dateTime: "2030-02-01T18:30:00.000Z",
      ticketPrice: 1499.5,
      seatsAvailable: 100,
    });
  });

  it("rejects a duplicate event code with a clear error", async () => {
    const { app, loginAsAdmin } = createTestContext();
    const token = await loginAsAdmin();
    await request(app).post("/api/events").set(bearer(token)).send(eventPayload());

    const res = await request(app)
      .post("/api/events")
      .set(bearer(token))
      .send(eventPayload({ name: "Another show" }));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("DUPLICATE_EVENT_CODE");
    expect(res.body.error.message).toContain("ROCK-2030");
  });

  it("treats event codes case-insensitively by storing them upper-case", async () => {
    const { app, loginAsAdmin } = createTestContext();
    const token = await loginAsAdmin();
    await request(app)
      .post("/api/events")
      .set(bearer(token))
      .send(eventPayload({ code: "rock-2030" }));

    const res = await request(app).post("/api/events").set(bearer(token)).send(eventPayload());

    expect(res.status).toBe(409);
  });

  it.each([
    ["an unknown category", { category: "picnic" }],
    ["a negative price", { ticketPrice: -1 }],
    ["fractional seats", { seatsAvailable: 10.5 }],
    ["negative seats", { seatsAvailable: -5 }],
    ["an invalid date", { dateTime: "next friday" }],
    ["a date in the past", { dateTime: "2029-12-31T10:00:00.000Z" }],
    ["a blank name", { name: "   " }],
    ["a missing code", { code: undefined }],
  ])("rejects %s", async (_label, override) => {
    const { app, loginAsAdmin } = createTestContext();
    const token = await loginAsAdmin();

    const res = await request(app).post("/api/events").set(bearer(token)).send(eventPayload(override));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("GET /api/events", () => {
  it("lists only upcoming events, soonest first", async () => {
    const { app, loginAsAdmin, registerUser, setNow } = createTestContext();
    const admin = await loginAsAdmin();
    const create = (overrides: Record<string, unknown>) =>
      request(app).post("/api/events").set(bearer(admin)).send(eventPayload(overrides));
    await create({ code: "LATER", name: "Later", dateTime: "2030-05-01T10:00:00.000Z" });
    await create({ code: "SOON", name: "Soon", dateTime: "2030-01-05T10:00:00.000Z" });
    await create({ code: "GONE", name: "Gone", dateTime: "2030-01-02T10:00:00.000Z" });
    setNow(new Date("2030-01-03T00:00:00.000Z"));
    const { token } = await registerUser();

    const res = await request(app).get("/api/events").set(bearer(token));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { code: string }) => e.code)).toEqual(["SOON", "LATER"]);
  });
});
