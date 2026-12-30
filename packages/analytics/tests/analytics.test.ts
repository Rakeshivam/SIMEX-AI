import { describe, expect, it } from "vitest";
import { analyticsBatchSchema, analyticsEventSchema } from "../src";

describe("@simex/analytics", () => {
  it("accepts non-PII AR fallback and learning events", () => {
    const batch = analyticsBatchSchema.parse({
      events: [
        {
          eventType: "AR_FALLBACK_TRIGGERED",
          contextType: "SCHOOL",
          clientPlatform: "android",
          entityType: "EXPERIENCE",
          entityId: "human-heart-cutaway",
          payload: { reason: "AR_CORE_UNSUPPORTED", fallbackTo: "THREE_D" },
          occurredAt: "2026-12-30T07:00:00.000Z",
        },
      ],
    });
    expect(batch.events).toHaveLength(1);
  });

  it("rejects events containing forbidden PII or camera frame keys", () => {
    expect(() =>
      analyticsEventSchema.parse({
        eventType: "AR_OBJECT_PLACED",
        contextType: "SCHOOL",
        clientPlatform: "android",
        payload: { email: "student@example.com" },
        occurredAt: "2026-12-30T07:00:00.000Z",
      })
    ).toThrow();
  });
});
