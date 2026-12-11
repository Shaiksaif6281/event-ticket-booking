import request from "supertest";
import { createApp } from "../src/app";
import { createDatabase } from "../src/db/database";
import { ensureAdmin } from "../src/services/adminSeeder";

/** Fixed "current time" used by every test so date-based rules are deterministic. */
export const NOW = new Date("2030-01-01T10:00:00.000Z");

export const ADMIN = { name: "Admin", email: "admin@test.com", password: "admin-pass-123" };

/**
 * Builds a fresh app with its own SQLite database. Tests use SQLite's ":memory:"
 * mode (same engine and schema as the file the real server uses) so every test
 * starts from a clean, isolated state. The clock can be moved with `setNow`.
 */
export function createTestContext() {
  const db = createDatabase(":memory:");
  let now = NOW;
  const app = createApp({ db, jwtSecret: "test-secret", now: () => now });
  ensureAdmin(db, ADMIN);

  const setNow = (date: Date) => {
    now = date;
  };

  const loginAsAdmin = async (): Promise<string> => {
    const res = await request(app).post("/api/auth/login").send({ email: ADMIN.email, password: ADMIN.password });
    return res.body.token;
  };

  let userCount = 0;
  const registerUser = async (name = `User ${++userCount}`): Promise<{ token: string; id: number }> => {
    const email = `${name.toLowerCase().replace(/\s+/g, ".")}.${userCount}@test.com`;
    const res = await request(app).post("/api/auth/register").send({ name, email, password: "password123" });
    return { token: res.body.token, id: res.body.user.id };
  };

  return { app, db, setNow, loginAsAdmin, registerUser };
}

/** A valid event payload one month after NOW; override any field per test. */
export function eventPayload(overrides: Record<string, unknown> = {}) {
  return {
    code: "ROCK-2030",
    name: "Rock Night",
    venue: "Bengaluru Palace Grounds",
    category: "concert",
    dateTime: "2030-02-01T18:30:00.000Z",
    ticketPrice: 1499.5,
    seatsAvailable: 100,
    ...overrides,
  };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
