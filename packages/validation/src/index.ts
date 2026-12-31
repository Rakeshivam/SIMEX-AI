import {
  CONSENT_TYPES,
  CONTENT_STATUSES,
  DIFFICULTY_LEVELS,
  LANGUAGE_CODES,
  LEARNING_CONTEXT_TYPES,
  LEARNING_MODALITIES,
  OTP_PURPOSES,
  QUALITY_TIERS,
  SIMULATION_DOMAINS,
  SUBSCRIPTION_TIERS,
} from "@simex/types";
import { z } from "zod";

export const uuidSchema = z.string().uuid();

export const learningContextTypeSchema = z.enum(LEARNING_CONTEXT_TYPES);
export const languageCodeSchema = z.enum(LANGUAGE_CODES);
export const subscriptionTierSchema = z.enum(SUBSCRIPTION_TIERS);
export const learningModalitySchema = z.enum(LEARNING_MODALITIES);
export const qualityTierSchema = z.enum(QUALITY_TIERS);
export const difficultyLevelSchema = z.enum(DIFFICULTY_LEVELS);
export const contentStatusSchema = z.enum(CONTENT_STATUSES);
export const simulationDomainSchema = z.enum(SIMULATION_DOMAINS);
export const consentTypeSchema = z.enum(CONSENT_TYPES);
export const otpPurposeSchema = z.enum(OTP_PURPOSES);

export const emailSchema = z.string().trim().toLowerCase().email("Valid email address required");
export const phoneE164Schema = z
  .string()
  .trim()
  .regex(/^\+[1-9]\d{7,14}$/, "Valid E.164 phone number required (e.g. +919876543210)");

export const identifierSchema = z
  .string()
  .trim()
  .refine(
    (val) => emailSchema.safeParse(val).success || phoneE164Schema.safeParse(val).success,
    "Identifier must be a valid email or E.164 phone number"
  );

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password too long");

export const otpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "OTP must be a 6-digit code");

export const dateOfBirthYearSchema = z
  .number()
  .int()
  .min(1920, "Invalid birth year")
  .max(new Date().getFullYear() - 5, "Learner birth year out of range");

/** Bilingual string container allowing progressive Hindi translation without empty blanks. */
export const i18nTextSchema = z.object({
  en: z.string().trim().min(1, "English copy is required"),
  hi: z.string().trim().min(1, "Hindi copy cannot be whitespace-only").optional(),
});

export const cursorPaginationQuerySchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const registerRequestSchema = z
  .object({
    email: emailSchema.optional(),
    phoneE164: phoneE164Schema.optional(),
    password: passwordSchema,
    displayName: z.string().trim().min(2).max(80),
    preferredLanguage: languageCodeSchema.default("en"),
    dateOfBirthYear: dateOfBirthYearSchema.optional(),
    acceptTermsVersion: z.string().trim().min(1).max(32).default("2026.1"),
    acceptPrivacyVersion: z.string().trim().min(1).max(32).default("2026.1"),
    guardianContact: z.string().trim().min(5).max(120).optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.email && !data.phoneE164) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "At least one of email or phoneE164 is required",
        path: ["email"],
      });
    }
  });

export const loginRequestSchema = z.object({
  identifier: identifierSchema,
  password: z.string().min(1, "Password is required").max(128),
});

export const otpRequestSchema = z.object({
  identifier: identifierSchema,
  purpose: otpPurposeSchema.default("LOGIN"),
});

export const otpVerifySchema = z.object({
  identifier: identifierSchema,
  purpose: otpPurposeSchema.default("LOGIN"),
  code: otpCodeSchema,
  displayName: z.string().trim().min(2).max(80).optional(),
  preferredLanguage: languageCodeSchema.optional(),
  dateOfBirthYear: dateOfBirthYearSchema.optional(),
});

export const refreshTokenRequestSchema = z.object({
  refreshToken: z.string().min(20, "Valid refresh token required"),
});

export const logoutRequestSchema = z.object({
  refreshToken: z.string().min(20).optional(),
});

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(2).max(80).optional(),
  preferredLanguage: languageCodeSchema.optional(),
  dailyGoalMinutes: z.number().int().min(5).max(180).optional(),
});

export const createLearningContextSchema = z.object({
  contextType: learningContextTypeSchema,
  label: z.string().trim().min(2).max(64),
  boardOrUniversity: z.string().trim().min(2).max(100).nullable().optional(),
  gradeOrSemester: z.string().trim().min(1).max(40).nullable().optional(),
  streamOrRole: z.string().trim().min(2).max(80).nullable().optional(),
  preferredLanguage: languageCodeSchema.default("en"),
  isDefault: z.boolean().default(false),
});

export const updateLearningContextSchema = createLearningContextSchema
  .partial()
  .refine((val) => Object.keys(val).length > 0, {
    message: "At least one context field must be provided",
  });

export const consentSubmissionSchema = z.object({
  consentType: consentTypeSchema,
  version: z.string().trim().min(1).max(32),
  granted: z.boolean(),
  guardianContact: z.string().trim().min(5).max(120).optional(),
});

export const apiErrorEnvelopeSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.record(z.unknown()).optional(),
    requestId: z.string(),
    retryable: z.boolean(),
  }),
});

export function normalizeLearnerIdentifier(raw: string): string {
  const trimmed = raw.trim();
  const compactDigits = trimmed.replace(/[\s()-]/g, "");
  if (/^[6-9]\d{9}$/.test(compactDigits)) {
    return `+91${compactDigits}`;
  }
  if (/^0[6-9]\d{9}$/.test(compactDigits)) {
    return `+91${compactDigits.slice(1)}`;
  }
  if (/^91[6-9]\d{9}$/.test(compactDigits)) {
    return `+${compactDigits}`;
  }
  if (/^\+[1-9]\d{7,14}$/.test(compactDigits)) {
    return compactDigits;
  }
  return trimmed.toLowerCase();
}

export const listSubjectsQuerySchema = z.object({
  contextType: learningContextTypeSchema.optional(),
  lang: languageCodeSchema.optional(),
});

export const listCoursesQuerySchema = z.object({
  subjectSlug: z.string().trim().min(1).optional(),
  contextType: learningContextTypeSchema.optional(),
  modality: learningModalitySchema.optional(),
  q: z.string().trim().max(100).optional(),
  lang: languageCodeSchema.optional(),
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const unifiedSearchQuerySchema = z.object({
  q: z.string().trim().min(1, "Search query is required").max(100),
  contextType: learningContextTypeSchema.optional(),
  modality: learningModalitySchema.optional(),
  lang: languageCodeSchema.optional(),
  limit: z.coerce.number().int().min(1).max(30).default(12),
});

export const listExperiencesQuerySchema = z.object({
  subject: z.string().trim().min(1).optional(),
  contextType: learningContextTypeSchema.optional(),
  supportsAr: z
    .string()
    .optional()
    .transform((v) => (v === "true" ? true : v === "false" ? false : undefined)),
  q: z.string().trim().max(100).optional(),
  qualityTier: qualityTierSchema.default("MEDIUM"),
  lang: languageCodeSchema.optional(),
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const getExperienceQuerySchema = z.object({
  qualityTier: qualityTierSchema.default("MEDIUM"),
  lang: languageCodeSchema.optional(),
});

export const getAssetDownloadQuerySchema = z.object({
  qualityTier: qualityTierSchema.default("MEDIUM"),
});

export const lessonPositionStateSchema = z.object({
  activeStep: z.number().int().min(0).max(50).optional(),
  selectedComponentId: z.string().min(1).nullable().optional(),
  visibleLayerIds: z.array(z.string().min(1)).max(24).optional(),
  cameraPosition: z.tuple([z.number(), z.number(), z.number()]).optional(),
  cameraTarget: z.tuple([z.number(), z.number(), z.number()]).optional(),
  animationPlaying: z.boolean().optional(),
});

export const saveLessonProgressSchema = z.object({
  status: z.enum(["NOT_STARTED", "IN_PROGRESS", "COMPLETED"]).optional(),
  percentComplete: z.number().min(0).max(100),
  timeSpentDeltaSeconds: z.number().int().min(0).max(7200).default(0),
  lastPositionState: lessonPositionStateSchema.optional(),
});

export const createAiConversationSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  lessonId: uuidSchema.optional(),
  experienceSlug: z.string().trim().min(1).max(100).optional(),
  selectedComponentId: z.string().trim().min(1).max(80).optional(),
  language: languageCodeSchema.optional(),
});

export const listAiConversationsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const aiExperimentStateInputSchema = z.object({
  simulationSlug: z.string().trim().min(1).max(100),
  inputs: z.record(z.string(), z.union([z.number(), z.string(), z.boolean()])),
  computedOutputs: z.record(z.string(), z.union([z.number(), z.string()])),
});

export const sendAiMessageSchema = z.object({
  content: z.string().trim().min(1, "Please enter a question.").max(1200),
  lessonId: uuidSchema.optional(),
  experienceSlug: z.string().trim().min(1).max(100).optional(),
  selectedComponentId: z.string().trim().min(1).max(80).nullable().optional(),
  experimentState: aiExperimentStateInputSchema.optional(),
  language: languageCodeSchema.optional(),
});

export const aiPracticeRequestSchema = z.object({
  experienceSlug: z.string().trim().min(1).max(100).optional(),
  selectedComponentId: z.string().trim().min(1).max(80).optional(),
  topic: z.string().trim().min(2).max(120).optional(),
  count: z.coerce.number().int().min(1).max(3).default(2),
  language: languageCodeSchema.optional(),
});

export const listAssessmentsQuerySchema = z.object({
  contextType: learningContextTypeSchema.optional(),
  subjectSlug: z.string().trim().min(1).optional(),
  lessonSlug: z.string().trim().min(1).optional(),
  lang: languageCodeSchema.optional(),
});

export const submitAssessmentAttemptSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: uuidSchema,
        selectedIndex: z.number().int().min(0).max(5),
      })
    )
    .min(1, "Please answer at least one question.")
    .max(50),
  language: languageCodeSchema.optional(),
});

export const voiceTutorRequestSchema = z.object({
  transcript: z.string().trim().min(1, "Voice transcript is empty.").max(600),
  experienceSlug: z.string().trim().min(1).max(100).optional(),
  selectedComponentId: z.string().trim().min(1).max(80).nullable().optional(),
  language: languageCodeSchema.optional(),
});

export const imageDoubtRequestSchema = z.object({
  imageBase64: z.string().trim().min(16, "Please upload a valid image.").max(6_000_000),
  question: z.string().trim().min(2).max(500).optional(),
  experienceSlug: z.string().trim().min(1).max(100).optional(),
  selectedComponentId: z.string().trim().min(1).max(80).nullable().optional(),
  language: languageCodeSchema.optional(),
});

export const createArSessionSchema = z.object({
  experienceSlug: z.string().trim().min(1).max(100),
  platform: z.enum(["ANDROID", "IOS", "WEB_HANDOFF"]),
  deviceTier: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
  arSupported: z.boolean(),
  fallbackTo3d: z.boolean().default(false),
  outcome: z
    .enum(["ACTIVE", "COMPLETED", "FALLBACK_3D", "PERMISSION_DENIED", "UNSUPPORTED", "ERROR"])
    .default("ACTIVE"),
  trackingFailureReasons: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
});

export const completeArSessionSchema = z.object({
  outcome: z.enum(["COMPLETED", "FALLBACK_3D", "PERMISSION_DENIED", "UNSUPPORTED", "ERROR"]),
  fallbackTo3d: z.boolean().optional(),
  planesDetected: z.number().int().min(0).max(500).default(0),
  componentsSelectedCount: z.number().int().min(0).max(200).default(0),
  durationSeconds: z.number().int().min(0).max(7200).default(0),
  trackingFailureReasons: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
});

export const listSimulationsQuerySchema = z.object({
  domain: z.enum(["PHYSICS", "CHEMISTRY", "ENGINEERING"]).optional(),
  contextType: learningContextTypeSchema.optional(),
  lang: languageCodeSchema.optional(),
});

export const runSimulationSessionSchema = z.object({
  inputs: z.record(z.string(), z.number().finite()),
});

export const studioUpdateLessonTranslationSchema = z.object({
  titleI18n: i18nTextSchema,
  summaryI18n: i18nTextSchema,
  submitForReview: z.boolean().default(false),
});

export const studioBindComponentsSchema = z.object({
  components: z
    .array(
      z.object({
        componentId: z.string().regex(/^[a-z0-9_]+$/),
        meshName: z.string().trim().min(1),
        layerId: z.string().trim().min(1),
        titleI18n: i18nTextSchema,
        summaryI18n: i18nTextSchema,
      })
    )
    .min(1)
    .max(40),
});

export const studioReviewDecisionSchema = z.object({
  entityType: z.enum(["LESSON", "EXPERIENCE", "SIMULATION"]),
  entityId: uuidSchema,
  decision: z.enum(["APPROVED", "CHANGES_REQUESTED"]),
  comment: z.string().trim().max(500).optional(),
});

export const studioPublishSchema = z.object({
  entityType: z.enum(["LESSON", "EXPERIENCE", "SIMULATION"]),
  entityId: uuidSchema,
  comment: z.string().trim().max(500).optional(),
  overrideGate: z.boolean().default(false),
});

export const verifyPurchaseSchema = z.object({
  planCode: z.enum(["FREE", "PLUS", "PRO"]),
  provider: z.enum(["MOCK_DEV", "GOOGLE_PLAY", "APPLE_IAP", "WEB_RAZORPAY"]).default("MOCK_DEV"),
  idempotencyKey: z.string().trim().min(8).max(120),
  receiptRef: z.string().trim().max(240).optional(),
});

export type VerifyPurchaseInput = z.infer<typeof verifyPurchaseSchema>;
export type StudioUpdateLessonTranslationInput = z.infer<typeof studioUpdateLessonTranslationSchema>;
export type StudioBindComponentsInput = z.infer<typeof studioBindComponentsSchema>;
export type StudioReviewDecisionInput = z.infer<typeof studioReviewDecisionSchema>;
export type StudioPublishInput = z.infer<typeof studioPublishSchema>;
export type ListSimulationsQuery = z.infer<typeof listSimulationsQuerySchema>;
export type RunSimulationSessionInput = z.infer<typeof runSimulationSessionSchema>;
export type CreateArSessionInput = z.infer<typeof createArSessionSchema>;
export type CompleteArSessionInput = z.infer<typeof completeArSessionSchema>;
export type ListAssessmentsQuery = z.infer<typeof listAssessmentsQuerySchema>;
export type SubmitAssessmentAttemptInput = z.infer<typeof submitAssessmentAttemptSchema>;
export type VoiceTutorRequestInput = z.infer<typeof voiceTutorRequestSchema>;
export type ImageDoubtRequestInput = z.infer<typeof imageDoubtRequestSchema>;
export type CreateAiConversationInput = z.infer<typeof createAiConversationSchema>;
export type SendAiMessageInput = z.infer<typeof sendAiMessageSchema>;
export type AiPracticeRequestInput = z.infer<typeof aiPracticeRequestSchema>;
export type ListExperiencesQuery = z.infer<typeof listExperiencesQuerySchema>;
export type GetExperienceQuery = z.infer<typeof getExperienceQuerySchema>;
export type GetAssetDownloadQuery = z.infer<typeof getAssetDownloadQuerySchema>;
export type SaveLessonProgressInput = z.infer<typeof saveLessonProgressSchema>;
export type ListSubjectsQuery = z.infer<typeof listSubjectsQuerySchema>;
export type ListCoursesQuery = z.infer<typeof listCoursesQuerySchema>;
export type UnifiedSearchQuery = z.infer<typeof unifiedSearchQuerySchema>;
export type RegisterRequestInput = z.infer<typeof registerRequestSchema>;
export type LoginRequestInput = z.infer<typeof loginRequestSchema>;
export type OtpRequestInput = z.infer<typeof otpRequestSchema>;
export type OtpVerifyInput = z.infer<typeof otpVerifySchema>;
export type RefreshTokenRequestInput = z.infer<typeof refreshTokenRequestSchema>;
export type LogoutRequestInput = z.infer<typeof logoutRequestSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type CreateLearningContextInput = z.infer<typeof createLearningContextSchema>;
export type UpdateLearningContextInput = z.infer<typeof updateLearningContextSchema>;
export type ConsentSubmissionInput = z.infer<typeof consentSubmissionSchema>;
export type CursorPaginationQuery = z.infer<typeof cursorPaginationQuerySchema>;
