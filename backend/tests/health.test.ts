import request from "supertest";
import { createTestContext } from "./helpers";

describe("GET /api/health", () => {
  it("reports that the API is up", async () => {
    const { app } = createTestContext();

    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});
