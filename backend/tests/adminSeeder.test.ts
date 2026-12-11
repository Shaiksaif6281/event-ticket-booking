import request from "supertest";
import { createApp } from "../src/app";
import { createDatabase } from "../src/db/database";
import { ensureAdmin } from "../src/services/adminSeeder";

describe("ensureAdmin", () => {
  const admin = { name: "Root", email: "Root@Example.com", password: "root-pass-123" };

  it("creates an admin account that can log in and carries the admin role", async () => {
    const db = createDatabase(":memory:");
    const app = createApp({ db, jwtSecret: "s" });

    ensureAdmin(db, admin);

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "root@example.com", password: admin.password });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe("admin");
  });

  it("does nothing when the account already exists (safe to run on every start)", () => {
    const db = createDatabase(":memory:");

    ensureAdmin(db, admin);
    ensureAdmin(db, admin);

    const { count } = db.prepare("SELECT COUNT(*) AS count FROM users").get() as { count: number };
    expect(count).toBe(1);
  });
});
