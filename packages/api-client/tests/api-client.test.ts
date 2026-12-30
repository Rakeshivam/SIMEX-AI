import { describe, expect, it } from "vitest";
import { SimexApiClient, SimexApiError } from "../src";

describe("@simex/api-client", () => {
  it("requests /health and forwards authorization/context headers", async () => {
    let seenHeaders: Headers | undefined;
    const mockFetch: typeof fetch = async (_input, init) => {
      seenHeaders = new Headers(init?.headers);
      return new Response(
        JSON.stringify({
          status: "ok",
          service: "simex-api",
          version: "0.1.0",
          timestamp: "2026-12-30T07:00:00.000Z",
          checks: { postgres: { status: "up" }, redis: { status: "up" } },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    };

    const client = new SimexApiClient({
      baseUrl: "http://localhost:4000/v1",
      getAccessToken: () => "test-token",
      getActiveContextId: () => "ctx-123",
      fetchImpl: mockFetch,
    });

    const health = await client.getHealth();
    expect(health.status).toBe("ok");
    expect(seenHeaders?.get("Authorization")).toBe("Bearer test-token");
    expect(seenHeaders?.get("X-Learning-Context-Id")).toBe("ctx-123");
  });

  it("parses standardized API error envelopes into SimexApiError", async () => {
    const mockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          error: {
            code: "ENTITLEMENT_QUOTA_EXCEEDED",
            message: "Daily AI Tutor limit reached.",
            requestId: "req_123",
            retryable: false,
          },
        }),
        { status: 429 }
      );

    const client = new SimexApiClient({ baseUrl: "http://localhost:4000/v1", fetchImpl: mockFetch });
    await expect(client.getHealth()).rejects.toBeInstanceOf(SimexApiError);
  });
});
