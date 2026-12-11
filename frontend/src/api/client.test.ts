import { ApiError, apiRequest } from "./client";

function mockFetch(status: number, body?: unknown) {
  const fn = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("apiRequest", () => {
  it("sends JSON with the bearer token and returns the parsed body", async () => {
    const fetchMock = mockFetch(201, { id: 1 });

    const result = await apiRequest("/api/events/1/book", { method: "POST", body: { tickets: 2 }, token: "abc" });

    expect(result).toEqual({ id: 1 });
    expect(fetchMock).toHaveBeenCalledWith("/api/events/1/book", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer abc" },
      body: JSON.stringify({ tickets: 2 }),
    });
  });

  it("returns undefined for 204 No Content", async () => {
    mockFetch(204);

    await expect(apiRequest("/api/events/1", { method: "DELETE", token: "abc" })).resolves.toBeUndefined();
  });

  it("throws an ApiError carrying the server's code and message", async () => {
    mockFetch(409, { error: { code: "NOT_ENOUGH_SEATS", message: "Only 3 seats are available" } });

    const error = await apiRequest("/api/events/1/book", { method: "POST", body: { tickets: 9 } }).catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, code: "NOT_ENOUGH_SEATS", message: "Only 3 seats are available" });
  });

  it("explains when the server cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    await expect(apiRequest("/api/events")).rejects.toMatchObject({
      code: "NETWORK_ERROR",
      message: "Can't reach the server. Check that the API is running and try again.",
    });
  });
});
