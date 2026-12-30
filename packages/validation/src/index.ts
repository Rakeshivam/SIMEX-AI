import {
  CONSENT_TYPES,
  CONTENT_STATUSES,
  DIFFICULTY_LEVELS,
  LANGUAGE_CODES,
  LEARNING_CONTEXT_TYPES,
  LEARNING_MODALITIES,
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

/** Bilingual string container allowing progressive Hindi translation without empty blanks. */
export const i18nTextSchema = z.object({
  en: z.string().trim().min(1, "English copy is required"),
  hi: z.string().trim().min(1, "Hindi copy cannot be whitespace-only").optional(),
});

export const cursorPaginationQuerySchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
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

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type CreateLearningContextInput = z.infer<typeof createLearningContextSchema>;
export type ConsentSubmissionInput = z.infer<typeof consentSubmissionSchema>;
export type CursorPaginationQuery = z.infer<typeof cursorPaginationQuerySchema>;
