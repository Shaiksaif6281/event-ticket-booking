import request from "supertest";
import { bearer, createTestContext, eventPayload } from "./helpers";

async function seeded() {
  const ctx = createTestContext();
  const admin = await ctx.loginAsAdmin();
  const events = [
    {
      code: "ROCK",
      name: "Rock Night",
      venue: "Palace Grounds, Bengaluru",
      category: "concert",
      dateTime: "2030-02-01T18:00:00.000Z",
      ticketPrice: 1500,
    },
    {
      code: "JS-CONF",
      name: "JSConf India",
      venue: "HICC, Hyderabad",
      category: "conference",
      dateTime: "2030-03-10T04:00:00.000Z",
      ticketPrice: 4000,
    },
    {
      code: "IPL-1",
      name: "Mumbai vs Chennai",
      venue: "Wankhede, Mumbai",
      category: "sports",
      dateTime: "2030-04-05T14:00:00.000Z",
      ticketPrice: 800,
    },
    {
      code: "HAMLET",
      name: "Hamlet",
      venue: "Prithvi Theatre, Mumbai",
      category: "theatre",
      dateTime: "2030-01-20T13:30:00.000Z",
      ticketPrice: 600,
    },
    {
      code: "OLD",
      name: "Old Rock Show",
      venue: "Palace Grounds, Bengaluru",
      category: "concert",
      dateTime: "2030-01-02T18:00:00.000Z",
      ticketPrice: 900,
    },
  ];
  for (const e of events) {
    await request(ctx.app).post("/api/events").set(bearer(admin)).send(eventPayload(e));
  }
  // Move the clock forward so "OLD" is now in the past.
  ctx.setNow(new Date("2030-01-10T00:00:00.000Z"));
  const { token } = await ctx.registerUser();
  const search = async (query: Record<string, string>) => {
    const res = await request(ctx.app).get("/api/events/search").query(query).set(bearer(token));
    return {
      status: res.status,
      body: res.body,
      codes: Array.isArray(res.body) ? res.body.map((e: { code: string }) => e.code) : [],
    };
  };
  return { search };
}

describe("GET /api/events/search", () => {
  it("returns all upcoming events, soonest first, when no filters are given", async () => {
    const { search } = await seeded();

    const { status, codes } = await search({});

    expect(status).toBe(200);
    expect(codes).toEqual(["HAMLET", "ROCK", "JS-CONF", "IPL-1"]);
  });

  it("matches part of the name, case-insensitively", async () => {
    const { search } = await seeded();

    expect((await search({ name: "rock" })).codes).toEqual(["ROCK"]);
  });

  it("matches part of the venue", async () => {
    const { search } = await seeded();

    expect((await search({ venue: "mumbai" })).codes).toEqual(["HAMLET", "IPL-1"]);
  });

  it("filters by category", async () => {
    const { search } = await seeded();

    expect((await search({ category: "conference" })).codes).toEqual(["JS-CONF"]);
  });

  it("filters by date range (inclusive), and can reach past events when asked", async () => {
    const { search } = await seeded();

    expect((await search({ from: "2030-02-01", to: "2030-03-31" })).codes).toEqual(["ROCK", "JS-CONF"]);
    expect((await search({ from: "2030-01-01", to: "2030-01-05" })).codes).toEqual(["OLD"]);
  });

  it("includes events later on the 'to' day when only a date is given", async () => {
    const { search } = await seeded();

    expect((await search({ from: "2030-04-05", to: "2030-04-05" })).codes).toEqual(["IPL-1"]);
  });

  it("filters by price range (inclusive)", async () => {
    const { search } = await seeded();

    expect((await search({ minPrice: "600", maxPrice: "1500" })).codes).toEqual(["HAMLET", "ROCK", "IPL-1"]);
  });

  it("combines filters", async () => {
    const { search } = await seeded();

    expect((await search({ venue: "mumbai", category: "sports", maxPrice: "1000" })).codes).toEqual(["IPL-1"]);
  });

  it.each([
    [{ category: "picnic" }],
    [{ from: "not-a-date" }],
    [{ minPrice: "abc" }],
    [{ minPrice: "500", maxPrice: "100" }],
    [{ from: "2030-05-01", to: "2030-04-01" }],
  ])("rejects invalid filters %j", async (query) => {
    const { search } = await seeded();

    const { status, body } = await search(query);

    expect(status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });
});
