import request from "supertest";
import { createTestContext } from "./helpers";

const validUser = { name: "Asha Rao", email: "asha@example.com", password: "secret123" };

describe("POST /api/auth/register", () => {
  it("creates a user and returns a token without exposing the password", async () => {
    const { app } = createTestContext();

    const res = await request(app).post("/api/auth/register").send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ name: "Asha Rao", email: "asha@example.com", role: "user" });
    expect(res.body.user).not.toHaveProperty("password");
    expect(res.body.user).not.toHaveProperty("passwordHash");
  });

  it("stores the password hashed, never in plain text", async () => {
    const { app, db } = createTestContext();

    await request(app).post("/api/auth/register").send(validUser);

    const row = db.prepare("SELECT password_hash FROM users WHERE email = ?").get(validUser.email) as {
      password_hash: string;
    };
    expect(row.password_hash).not.toBe(validUser.password);
    expect(row.password_hash).toMatch(/^\$2[aby]\$/);
  });

  it("normalises the email so the same address cannot register twice in different case", async () => {
    const { app } = createTestContext();
    await request(app).post("/api/auth/register").send(validUser);

    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...validUser, email: "ASHA@Example.com" });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EMAIL_TAKEN");
  });

  it("never lets a client register itself as an admin", async () => {
    const { app } = createTestContext();

    const res = await request(app).post("/api/auth/register").send({ ...validUser, role: "admin" });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("user");
  });

  it.each([
    ["missing name", { ...validUser, name: "" }],
    ["invalid email", { ...validUser, email: "not-an-email" }],
    ["short password", { ...validUser, password: "short" }],
  ])("rejects %s with a validation error", async (_label, body) => {
    const { app } = createTestContext();

    const res = await request(app).post("/api/auth/register").send(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.message).toEqual(expect.any(String));
  });
});

describe("POST /api/auth/login", () => {
  it("returns a token for valid credentials", async () => {
    const { app } = createTestContext();
    await request(app).post("/api/auth/register").send(validUser);

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: validUser.email, password: validUser.password });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.email).toBe(validUser.email);
  });

  it("rejects a wrong password with a generic message", async () => {
    const { app } = createTestContext();
    await request(app).post("/api/auth/register").send(validUser);

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: validUser.email, password: "wrong-password" });

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe("Invalid email or password");
  });

  it("rejects an unknown email with the same generic message", async () => {
    const { app } = createTestContext();

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password: "whatever123" });

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe("Invalid email or password");
  });
});
