import express from "express";
import request from "supertest";
import { errorHandler } from "../src/middleware/errorHandler";
import { bearer, createTestContext } from "./helpers";

describe("error handling", () => {
  it("returns a JSON 404 for unknown routes", async () => {
    const { app } = createTestContext();

    const res = await request(app).get("/api/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  it("returns 400 for a malformed JSON body", async () => {
    const { app } = createTestContext();

    const res = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send('{"email": ');

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe("Malformed JSON body");
  });

  it("treats a non-numeric id as not found", async () => {
    const { app, registerUser } = createTestContext();
    const { token } = await registerUser();

    const res = await request(app).get("/api/events/abc").set(bearer(token));

    expect(res.status).toBe(404);
  });

  it("hides unexpected errors behind a generic 500", async () => {
    const app = express();
    app.get("/boom", () => {
      throw new Error("database exploded");
    });
    app.use(errorHandler);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await request(app).get("/boom");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } });
    log.mockRestore();
  });

  it("rejects a token signed with a different secret", async () => {
    const { app } = createTestContext();
    const jwt = await import("jsonwebtoken");
    const forged = jwt.sign({ role: "admin" }, "not-the-secret", { subject: "1" });

    const res = await request(app).get("/api/events").set(bearer(forged));

    expect(res.status).toBe(401);
  });
});
