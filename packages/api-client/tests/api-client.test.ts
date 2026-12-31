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

  it("calls Sprint 2 auth, profile, and context activation endpoints cleanly", async () => {
    const calls: Array<{ url: string; method: string }> = [];
    const mockFetch: typeof fetch = async (input, init) => {
      calls.push({ url: String(input), method: init?.method ?? "GET" });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    };

    const client = new SimexApiClient({
      baseUrl: "http://localhost:4000/v1",
      getAccessToken: () => "jwt-token",
      fetchImpl: mockFetch,
    });

    await client.requestOtp({ identifier: "+919876543210", purpose: "LOGIN" });
    await client.updateProfileMe({ preferredLanguage: "hi", dailyGoalMinutes: 25 });
    await client.activateContext("ctx-school-10");
    await client.getSubjects({ contextType: "SCHOOL", lang: "hi" });
    await client.getCourses({ subjectSlug: "biology", limit: 10 });
    await client.searchCatalog({ q: "heart", lang: "en", limit: 12 });
    await client.getHomeRecommendations("hi");
    await client.getExperienceDetail("human-heart-cutaway", { qualityTier: "LOW", lang: "en" });
    await client.saveLessonProgress("lesson-1", {
      percentComplete: 50,
      timeSpentDeltaSeconds: 30,
      lastPositionState: { selectedComponentId: "left_ventricle" },
    });

    expect(calls).toEqual([
      { url: "http://localhost:4000/v1/auth/otp/request", method: "POST" },
      { url: "http://localhost:4000/v1/profiles/me", method: "PATCH" },
      { url: "http://localhost:4000/v1/contexts/ctx-school-10/activate", method: "POST" },
      { url: "http://localhost:4000/v1/subjects?contextType=SCHOOL&lang=hi", method: "GET" },
      { url: "http://localhost:4000/v1/courses?subjectSlug=biology&limit=10", method: "GET" },
      { url: "http://localhost:4000/v1/search?q=heart&lang=en&limit=12", method: "GET" },
      { url: "http://localhost:4000/v1/recommendations/home?lang=hi", method: "GET" },
      { url: "http://localhost:4000/v1/experiences/human-heart-cutaway?qualityTier=LOW&lang=en", method: "GET" },
      { url: "http://localhost:4000/v1/lessons/lesson-1/progress", method: "PUT" },
    ]);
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

  it("calls default globalThis.fetch without binding Window.fetch to SimexApiClient instance", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async function (this: unknown) {
      if (this instanceof SimexApiClient) {
        throw new TypeError("Illegal invocation");
      }
      return new Response(
        JSON.stringify({
          status: "ok",
          service: "simex-api",
          version: "0.1.0",
          timestamp: "2026-12-30T07:00:00.000Z",
          checks: { postgres: { status: "up" }, redis: { status: "up" } },
        }),
        { status: 200 }
      );
    };

    try {
      const client = new SimexApiClient({ baseUrl: "http://localhost:4000/v1" });
      const res = await client.getHealth();
      expect(res.status).toBe("ok");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("parses chunked SSE events cleanly in streamAiMessage", async () => {
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          encoder.encode('data: {"type":"meta","conversationId":"c1","provider":"mock","modelId":"simex-local-rag-v1"}\n\n')
        );
        controller.enqueue(encoder.encode('data: {"type":"token","text":"Left "}\n\n'));
        controller.enqueue(encoder.encode('data: {"type":"token","text":"ventricle"}\n\n'));
        controller.close();
      },
    });

    const mockFetch: typeof fetch = async () =>
      new Response(body, {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      });

    const client = new SimexApiClient({
      baseUrl: "http://localhost:4000/v1",
      getAccessToken: () => "jwt-token",
      fetchImpl: mockFetch,
    });

    const seen: string[] = [];
    await client.streamAiMessage("c1", { content: "Explain left ventricle" }, (evt) => {
      if (evt.type === "token") seen.push(evt.text);
      if (evt.type === "meta") seen.push(`META:${evt.provider}`);
    });

    expect(seen).toEqual(["META:mock", "Left ", "ventricle"]);
  });

  it("calls Sprint 6 voice, image-doubt, assessments, and mastery endpoints cleanly", async () => {
    const calls: Array<{ url: string; method: string }> = [];
    const mockFetch: typeof fetch = async (input, init) => {
      calls.push({ url: String(input), method: init?.method ?? "GET" });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    };

    const client = new SimexApiClient({
      baseUrl: "http://localhost:4000/v1",
      getAccessToken: () => "jwt-token",
      fetchImpl: mockFetch,
    });

    await client.sendVoiceTutorTurn({ transcript: "What is double circulation?", language: "en" });
    await client.submitImageDoubt({ imageBase64: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA" });
    await client.listAssessments({ contextType: "SCHOOL", lang: "hi" });
    await client.getAssessmentDetail("human-heart-quiz", "en");
    await client.submitAssessmentAttempt("assess-1", {
      answers: [{ questionId: "11111111-1111-4111-8111-111111111111", selectedIndex: 0 }],
    });
    await client.getMasteryOverview("hi");

    expect(calls).toEqual([
      { url: "http://localhost:4000/v1/ai/voice", method: "POST" },
      { url: "http://localhost:4000/v1/ai/image-doubt", method: "POST" },
      { url: "http://localhost:4000/v1/assessments?contextType=SCHOOL&lang=hi", method: "GET" },
      { url: "http://localhost:4000/v1/assessments/human-heart-quiz?lang=en", method: "GET" },
      { url: "http://localhost:4000/v1/assessments/assess-1/attempts", method: "POST" },
      { url: "http://localhost:4000/v1/mastery/me?lang=hi", method: "GET" },
    ]);
  });

  it("calls Sprint 7-8 AR session telemetry endpoints cleanly (metadata only)", async () => {
    const calls: Array<{ url: string; method: string }> = [];
    const mockFetch: typeof fetch = async (input, init) => {
      calls.push({ url: String(input), method: init?.method ?? "GET" });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    };
    const client = new SimexApiClient({
      baseUrl: "http://localhost:4000/v1",
      getAccessToken: () => "jwt-token",
      fetchImpl: mockFetch,
    });
    await client.createArSession({
      experienceSlug: "human-heart-cutaway",
      platform: "ANDROID",
      deviceTier: "LOW",
      arSupported: true,
      fallbackTo3d: false,
      outcome: "ACTIVE",
    });
    await client.completeArSession("ar-1", {
      outcome: "COMPLETED",
      planesDetected: 2,
      componentsSelectedCount: 3,
      durationSeconds: 65,
    });
    await client.getMyArSessions();

    expect(calls).toEqual([
      { url: "http://localhost:4000/v1/ar-sessions", method: "POST" },
      { url: "http://localhost:4000/v1/ar-sessions/ar-1/complete", method: "PATCH" },
      { url: "http://localhost:4000/v1/ar-sessions/me", method: "GET" },
    ]);
  });
});
