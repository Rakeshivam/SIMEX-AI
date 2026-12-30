export const LEARNING_CONTEXT_TYPES = ["SCHOOL", "COLLEGE", "PROFESSIONAL"] as const;
export type LearningContextType = (typeof LEARNING_CONTEXT_TYPES)[number];

export const USER_ROLES = ["LEARNER", "GUARDIAN", "AUTHOR", "REVIEWER", "ADMIN"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ["ACTIVE", "SUSPENDED", "DELETED_PENDING"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const SUBSCRIPTION_TIERS = ["FREE", "PLUS", "PRO"] as const;
export type SubscriptionTier = (typeof SUBSCRIPTION_TIERS)[number];

export const LANGUAGE_CODES = ["en", "hi"] as const;
export type LanguageCode = (typeof LANGUAGE_CODES)[number];

export const LEARNING_MODALITIES = [
  "TEXT_INTERACTIVE",
  "THREE_D",
  "MARKERLESS_AR",
  "SIMULATION",
  "AI_GUIDED",
] as const;
export type LearningModality = (typeof LEARNING_MODALITIES)[number];

export const QUALITY_TIERS = ["LOW", "MEDIUM", "HIGH", "AR_OPTIMIZED"] as const;
export type QualityTier = (typeof QUALITY_TIERS)[number];

export const DIFFICULTY_LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED"] as const;
export type DifficultyLevel = (typeof DIFFICULTY_LEVELS)[number];

export const CONTENT_STATUSES = ["DRAFT", "IN_REVIEW", "APPROVED", "PUBLISHED", "ARCHIVED"] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const SIMULATION_DOMAINS = ["PHYSICS", "CHEMISTRY", "BIOLOGY", "ENGINEERING", "CS"] as const;
export type SimulationDomain = (typeof SIMULATION_DOMAINS)[number];

export const CONSENT_TYPES = [
  "TERMS",
  "PRIVACY",
  "MINOR_GUARDIAN",
  "ANALYTICS",
  "VOICE_PROCESSING",
] as const;
export type ConsentType = (typeof CONSENT_TYPES)[number];

export const OTP_PURPOSES = ["LOGIN", "REGISTER", "GUARDIAN_VERIFY"] as const;
export type OtpPurpose = (typeof OTP_PURPOSES)[number];

/**
 * Wave 1 pilot curriculum codes prioritized before broad catalog expansion.
 * Architecture supports additional Wave 2+ curricula seamlessly.
 */
export const WAVE_1_CURRICULA = {
  SCHOOL_CLASS_8: "CBSE_CLASS_08",
  SCHOOL_CLASS_9: "CBSE_CLASS_09",
  SCHOOL_CLASS_10: "CBSE_CLASS_10",
  COLLEGE_ENG_YEAR_1: "ENG_YEAR_01",
} as const;

export interface I18nText {
  en: string;
  hi?: string;
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    requestId: string;
    retryable: boolean;
  };
}

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface DependencyHealth {
  status: "up" | "down" | "degraded";
  latencyMs?: number;
  message?: string;
}

export interface HealthCheckResponse {
  status: "ok" | "degraded" | "error";
  service: "simex-api";
  version: string;
  timestamp: string;
  checks: {
    postgres: DependencyHealth;
    redis: DependencyHealth;
  };
}

export type WaveStatus = "WAVE_1_PRIMARY" | "WAVE_1_SECONDARY" | "WAVE_2_UPCOMING";

export interface LearningContextSummary {
  id: string;
  contextType: LearningContextType;
  label: string;
  boardOrUniversity: string | null;
  gradeOrSemester: string | null;
  streamOrRole: string | null;
  preferredLanguage: LanguageCode;
  isDefault: boolean;
  waveStatus: WaveStatus;
}

export interface ConsentRecordSummary {
  consentType: ConsentType;
  version: string;
  granted: boolean;
  grantedAt: string;
  revokedAt: string | null;
}

export interface UserProfileSummary {
  id: string;
  userId: string;
  email: string | null;
  phoneE164: string | null;
  role: UserRole;
  displayName: string;
  preferredLanguage: LanguageCode;
  dailyGoalMinutes: number;
  streakCount: number;
  dateOfBirthYear: number | null;
  isMinor: boolean;
  requiresGuardianConsent: boolean;
  activeContext: LearningContextSummary | null;
  contexts: LearningContextSummary[];
  consents: ConsentRecordSummary[];
  tier: SubscriptionTier;
}

export interface AuthTokenPair {
  tokenType: "Bearer";
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}

export interface AuthSessionResponse {
  user: {
    id: string;
    email: string | null;
    phoneE164: string | null;
    role: UserRole;
    status: UserStatus;
    isMinor: boolean;
    requiresGuardianConsent: boolean;
  };
  profile: UserProfileSummary;
  tokens: AuthTokenPair;
}

export interface OtpRequestResponse {
  accepted: true;
  purpose: OtpPurpose;
  channel: "EMAIL" | "SMS";
  expiresInSeconds: number;
  /** Strictly populated only in non-production environments to support local testing without SMS providers. */
  devOtpPreview?: string;
}

export function resolveWaveStatus(contextType: LearningContextType): WaveStatus {
  if (contextType === "SCHOOL") return "WAVE_1_PRIMARY";
  if (contextType === "COLLEGE") return "WAVE_1_SECONDARY";
  return "WAVE_2_UPCOMING";
}
