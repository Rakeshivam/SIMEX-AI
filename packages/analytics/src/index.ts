import { LEARNING_CONTEXT_TYPES } from "@simex/types";
import { z } from "zod";

export const ANALYTICS_EVENT_TYPES = [
  "LESSON_STARTED",
  "LESSON_COMPLETED",
  "EXPERIENCE_3D_LOADED",
  "COMPONENT_SELECTED",
  "AR_CAPABILITY_CHECKED",
  "AR_PLANE_DETECTED",
  "AR_OBJECT_PLACED",
  "AR_FALLBACK_TRIGGERED",
  "SIM_SESSION_STARTED",
  "SIM_RUN",
  "AI_QUERY_SENT",
  "QUIZ_SUBMITTED",
  "CONTEXT_SWITCHED",
  "LANGUAGE_SWITCHED",
] as const;

export type AnalyticsEventType = (typeof ANALYTICS_EVENT_TYPES)[number];

const FORBIDDEN_PII_KEYS = new Set([
  "email",
  "phone",
  "phonee164",
  "password",
  "address",
  "cameraframe",
  "gps",
  "ip",
]);

function hasForbiddenPiiKey(obj: Record<string, unknown>): boolean {
  for (const [k, v] of Object.entries(obj)) {
    if (FORBIDDEN_PII_KEYS.has(k.toLowerCase())) return true;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      if (hasForbiddenPiiKey(v as Record<string, unknown>)) return true;
    }
  }
  return false;
}

export const safeEventPayloadSchema = z
  .record(z.union([z.string().max(120), z.number(), z.boolean(), z.null()]))
  .refine((payload) => !hasForbiddenPiiKey(payload), {
    message: "Analytics event payloads must never contain PII or raw camera frame data.",
  });

export const analyticsEventSchema = z.object({
  eventType: z.enum(ANALYTICS_EVENT_TYPES),
  contextType: z.enum(LEARNING_CONTEXT_TYPES),
  clientPlatform: z.enum(["web", "studio", "android", "ios"]),
  entityType: z.enum(["COURSE", "LESSON", "EXPERIENCE", "SIMULATION", "ASSESSMENT", "AI_THREAD", "CONTEXT"]).optional(),
  entityId: z.string().min(1).max(64).optional(),
  payload: safeEventPayloadSchema.default({}),
  occurredAt: z.string().datetime(),
});

export const analyticsBatchSchema = z.object({
  events: z.array(analyticsEventSchema).min(1).max(50),
});

export type AnalyticsEvent = z.infer<typeof analyticsEventSchema>;
export type AnalyticsBatch = z.infer<typeof analyticsBatchSchema>;
