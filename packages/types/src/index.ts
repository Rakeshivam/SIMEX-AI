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

export type ProgressStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";

export interface SubjectSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  titleI18n: I18nText;
  iconKey: string;
  colorHex: string;
  supportedContexts: LearningContextType[];
  courseCount: number;
}

export interface LessonCatalogItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  titleI18n: I18nText;
  primaryModality: LearningModality;
  estimatedMinutes: number;
  supports3d: boolean;
  supportsAr: boolean;
  supportsSimulation: boolean;
  experienceSlug: string | null;
  simulationSlug: string | null;
  requiredTier: SubscriptionTier;
  progressStatus: ProgressStatus;
  percentComplete: number;
}

export interface ChapterDetail {
  id: string;
  slug: string;
  title: string;
  titleI18n: I18nText;
  sortOrder: number;
  estimatedMinutes: number;
  lessons: LessonCatalogItem[];
}

export interface CourseSummary {
  id: string;
  slug: string;
  subjectId: string;
  subjectSlug: string;
  subjectTitle: string;
  subjectColorHex: string;
  contextType: LearningContextType;
  waveStatus: WaveStatus;
  difficulty: DifficultyLevel;
  requiredTier: SubscriptionTier;
  title: string;
  summary: string;
  titleI18n: I18nText;
  thumbnailKey: string | null;
  chapterCount: number;
  lessonCount: number;
  totalMinutes: number;
  isEnrolled: boolean;
  modalities: LearningModality[];
}

export interface CourseDetailResponse extends CourseSummary {
  curriculumCodes: string[];
  chapters: ChapterDetail[];
}

export interface EnrollmentResponse {
  id: string;
  courseId: string;
  contextId: string | null;
  enrolledAt: string;
  alreadyEnrolled: boolean;
}

export interface UnifiedSearchResponse {
  query: string;
  contextType: LearningContextType | null;
  subjects: SubjectSummary[];
  courses: CourseSummary[];
  lessons: Array<
    LessonCatalogItem & {
      courseId: string;
      courseSlug: string;
      courseTitle: string;
      subjectSlug: string;
      contextType: LearningContextType;
    }
  >;
}

export interface ContinueLearningItem {
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  lessonId: string;
  lessonTitle: string;
  primaryModality: LearningModality;
  percentComplete: number;
}

export interface HomeRecommendationsResponse {
  activeContext: LearningContextSummary | null;
  language: LanguageCode;
  waveNotice: string | null;
  dailyGoal: {
    targetMinutes: number;
    completedMinutesToday: number;
    streakCount: number;
  };
  continueLearning: ContinueLearningItem | null;
  subjectShortcuts: SubjectSummary[];
  recommendedCourses: CourseSummary[];
  immersiveHighlights: Array<
    LessonCatalogItem & {
      courseSlug: string;
      courseTitle: string;
      subjectColorHex: string;
    }
  >;
  recentActivity: Array<{
    type: "ENROLLMENT" | "PROGRESS";
    title: string;
    subtitle: string;
    occurredAt: string;
  }>;
}

export interface ExperienceAssetVariantView {
  assetVersionId: string;
  assetId: string;
  qualityTier: QualityTier;
  cdnUrl: string;
  compression: "NONE" | "DRACO" | "KTX2" | "DRACO_KTX2";
  triangleCount: number;
  byteSize: number;
  sha256: string;
}

export interface ExperienceComponentView {
  componentId: string;
  meshName: string;
  layerId: string;
  title: string;
  summary: string;
  cameraTarget: [number, number, number];
  pinOffset: [number, number, number];
}

export interface ExperienceLayerView {
  layerId: string;
  label: string;
  nodeNames: string[];
  defaultVisible: boolean;
}

export interface ExperienceAnimationView {
  clipId: string;
  label: string;
  durationSec: number;
  defaultLoop: boolean;
}

export interface ExperienceSummaryView {
  id: string;
  slug: string;
  title: string;
  description: string;
  primarySubject: string;
  recommendedContexts: LearningContextType[];
  supportsWeb3d: boolean;
  supportsMobile3d: boolean;
  supportsMarkerlessAr: boolean;
  currentVersion: number;
  defaultTierAsset: ExperienceAssetVariantView | null;
}

export interface ExperienceDetailResponse extends ExperienceSummaryView {
  defaultCameraPreset: {
    position: [number, number, number];
    target: [number, number, number];
    fovDeg: number;
  };
  arPlacementConfig: {
    supportedSurfaces: Array<"HORIZONTAL" | "VERTICAL">;
    physicalScaleMeters: number;
    anchorPivot: "BOTTOM_CENTER" | "CENTER";
    allowUserScale: boolean;
    minScaleFactor: number;
    maxScaleFactor: number;
  } | null;
  layers: ExperienceLayerView[];
  animations: ExperienceAnimationView[];
  components: ExperienceComponentView[];
  assetVariants: ExperienceAssetVariantView[];
}

export interface AssetDownloadUrlResponse {
  assetId: string;
  assetVersionId: string;
  qualityTier: QualityTier;
  url: string;
  sha256: string;
  byteSize: number;
  compression: "NONE" | "DRACO" | "KTX2" | "DRACO_KTX2";
  expiresInSeconds: number;
}

export interface LessonProgressState {
  activeStep?: number;
  selectedComponentId?: string | null;
  visibleLayerIds?: string[];
  cameraPosition?: [number, number, number];
  cameraTarget?: [number, number, number];
  animationPlaying?: boolean;
}

export interface LessonProgressResponse {
  id: string;
  lessonId: string;
  status: ProgressStatus;
  percentComplete: number;
  timeSpentSeconds: number;
  lastPositionState: LessonProgressState | null;
  completedAt: string | null;
  updatedAt: string;
}

export interface LessonDetailResponse {
  id: string;
  slug: string;
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  chapterTitle: string;
  subjectSlug: string;
  subjectColorHex: string;
  contextType: LearningContextType;
  title: string;
  summary: string;
  primaryModality: LearningModality;
  estimatedMinutes: number;
  supports3d: boolean;
  supportsAr: boolean;
  supportsSimulation: boolean;
  experienceSlug: string | null;
  simulationSlug: string | null;
  requiredTier: SubscriptionTier;
  curriculumCodes: string[];
  keyTakeaways: string[];
  experience: ExperienceDetailResponse | null;
  progress: LessonProgressResponse | null;
}

export type AiMessageRole = "USER" | "ASSISTANT" | "TOOL";
export type AiModelTier = "FAST" | "REASONING" | "VISION";
export type AiProviderId = "mock" | "gemini" | "openai" | "anthropic";

export interface AiCitation {
  chunkId: string;
  title: string;
  sourceType: "LESSON" | "EXPERIENCE_COMPONENT" | "SIMULATION_GUIDE" | "GLOSSARY";
  curriculumCode: string | null;
  experienceSlug: string | null;
  componentId: string | null;
  similarity: number;
}

export interface AiToolTrace {
  toolName:
    | "get_lesson_context"
    | "get_selected_object"
    | "get_experiment_state"
    | "get_related_content"
    | "create_practice_questions";
  summary: string;
}

export interface AiPracticeQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  label: "AI-Generated Practice";
}

export interface AiQuotaStatus {
  provider: AiProviderId;
  usedToday: number;
  dailyLimit: number;
  remainingToday: number;
  resetsAtIso: string;
}

export interface AiConversationSummary {
  id: string;
  title: string;
  language: LanguageCode;
  lessonId: string | null;
  experienceSlug: string | null;
  lastComponentId: string | null;
  messageCount: number;
  updatedAt: string;
}

export interface AiMessageView {
  id: string;
  conversationId: string;
  role: AiMessageRole;
  content: string;
  modelProvider: string;
  modelId: string;
  modelTier: AiModelTier;
  citations: AiCitation[];
  toolCalls: AiToolTrace[];
  promptTokens: number;
  completionTokens: number;
  latencyMs: number;
  safetyFlagged: boolean;
  createdAt: string;
}

export interface AiConversationDetailResponse extends AiConversationSummary {
  messages: AiMessageView[];
  quota: AiQuotaStatus;
}

export interface AiChatResponse {
  conversationId: string;
  userMessage: AiMessageView;
  assistantMessage: AiMessageView;
  quota: AiQuotaStatus;
}

export interface AiPracticeResponse {
  sourceLabel: "AI-Generated Practice";
  provider: AiProviderId;
  citations: AiCitation[];
  questions: AiPracticeQuestion[];
}

export type AiStreamEvent =
  | { type: "meta"; conversationId: string; provider: AiProviderId; modelId: string }
  | { type: "tool"; trace: AiToolTrace }
  | { type: "citation"; citations: AiCitation[] }
  | { type: "token"; text: string }
  | { type: "done"; message: AiMessageView; quota: AiQuotaStatus }
  | { type: "error"; code: string; message: string };

export type AssessmentType = "LESSON_QUIZ" | "CHAPTER_CHECK" | "DIAGNOSTIC";
export type QuestionType = "MCQ" | "TRUE_FALSE";

export interface AssessmentSummary {
  id: string;
  slug: string;
  lessonSlug: string | null;
  experienceSlug: string | null;
  subjectSlug: string;
  contextType: LearningContextType;
  assessmentType: AssessmentType;
  title: string;
  description: string;
  passingPercent: number;
  estimatedMinutes: number;
  questionCount: number;
}

export interface QuestionView {
  id: string;
  questionKey: string;
  conceptKey: string;
  questionType: QuestionType;
  prompt: string;
  options: string[];
  difficulty: DifficultyLevel;
}

export interface AssessmentDetailResponse extends AssessmentSummary {
  questions: QuestionView[];
}

export interface ConceptFeedbackItem {
  conceptKey: string;
  conceptLabel: string;
  correctCount: number;
  totalCount: number;
  accuracyPercent: number;
  needsReview: boolean;
  experienceSlug: string | null;
}

export interface QuestionReviewItem {
  questionId: string;
  conceptKey: string;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

export interface SubmitAssessmentResult {
  attemptId: string;
  assessmentId: string;
  assessmentSlug: string;
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  passed: boolean;
  passingPercent: number;
  reviews: QuestionReviewItem[];
  conceptFeedback: ConceptFeedbackItem[];
  lessonCompleted: boolean;
}

export interface MasteryRecordView {
  conceptKey: string;
  conceptLabel: string;
  subjectSlug: string;
  contextType: LearningContextType;
  experienceSlug: string | null;
  masteryScore: number;
  attemptCount: number;
  correctCount: number;
  lastPracticedAt: string;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export interface ProgressOverviewResponse {
  overallMasteryPercent: number;
  assessmentsCompleted: number;
  averageScorePercent: number;
  strongConceptsCount: number;
  weakConcepts: MasteryRecordView[];
  masteryRecords: MasteryRecordView[];
  recentAttempts: Array<{
    attemptId: string;
    assessmentSlug: string;
    assessmentTitle: string;
    scorePercent: number;
    passed: boolean;
    submittedAt: string;
  }>;
  achievements: AchievementBadge[];
}

export interface VoiceTutorResponse {
  provider: AiProviderId;
  transcript: string;
  replyText: string;
  language: LanguageCode;
  citations: AiCitation[];
  toolCalls: AiToolTrace[];
  safetyFlagged: boolean;
  quota: AiQuotaStatus;
}

export interface ImageDoubtResponse {
  provider: AiProviderId;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  byteSize: number;
  exifStripped: boolean;
  privacyNotice: string;
  analysisText: string;
  citations: AiCitation[];
  safetyFlagged: boolean;
  quota: AiQuotaStatus;
}

export type ArPlatform = "ANDROID" | "IOS" | "WEB_HANDOFF";
export type ArTrackingState = "SCANNING" | "TRACKING" | "LIMITED" | "LOST";
export type ArSessionOutcome = "ACTIVE" | "COMPLETED" | "FALLBACK_3D" | "PERMISSION_DENIED" | "UNSUPPORTED" | "ERROR";

export interface ArCapabilityStatus {
  platform: ArPlatform;
  supported: boolean;
  reasonCode: "SUPPORTED" | "MISSING_ARCORE" | "ARKIT_UNSUPPORTED" | "WEB_NO_NATIVE_AR" | "EMULATOR_ONLY";
  recommendedFallback: "UNITY_AR" | "INTERACTIVE_3D";
}

export interface ArSessionView {
  id: string;
  experienceSlug: string;
  platform: ArPlatform;
  deviceTier: "LOW" | "MEDIUM" | "HIGH";
  arSupported: boolean;
  fallbackTo3d: boolean;
  outcome: ArSessionOutcome;
  planesDetected: number;
  componentsSelectedCount: number;
  durationSeconds: number;
  trackingFailureReasons: string[];
  startedAt: string;
  endedAt: string | null;
}

export interface SimulationSummaryView {
  id: string;
  slug: string;
  version: number;
  domain: SimulationDomain;
  subjectSlug: string;
  recommendedContexts: LearningContextType[];
  title: string;
  description: string;
  formulaDisplay: string;
  safetyNote: string;
  observationPrompt: string;
  inputs: Array<{
    key: string;
    label: string;
    unit: string;
    min: number;
    max: number;
    step: number;
    defaultValue: number;
  }>;
  outputs: Array<{
    key: string;
    label: string;
    unit: string;
  }>;
}

export interface SimulationSessionView {
  id: string;
  simulationSlug: string;
  validatedInputs: Record<string, number>;
  computedOutputs: Record<string, number | string>;
  warning: string | null;
  createdAt: string;
}

export type StudioEntityType = "LESSON" | "EXPERIENCE" | "SIMULATION";
export type ReviewDecision = "SUBMITTED" | "APPROVED" | "CHANGES_REQUESTED" | "PUBLISHED";

export interface StudioDashboardSummary {
  publishedLessons: number;
  publishedExperiences: number;
  publishedSimulations: number;
  publishedAssessments: number;
  activeRagChunks: number;
  pendingReviewItems: number;
}

export interface StudioLessonRow {
  id: string;
  slug: string;
  titleI18n: I18nText;
  summaryI18n: I18nText;
  status: ContentStatus;
  experienceSlug: string | null;
  primaryModality: LearningModality;
}

export interface StudioExperienceRow {
  id: string;
  slug: string;
  titleI18n: I18nText;
  status: ContentStatus;
  currentVersion: number;
  components: Array<{
    componentId: string;
    meshName: string;
    layerId: string;
    titleI18n: I18nText;
    summaryI18n: I18nText;
  }>;
}

export interface StudioReviewRecord {
  id: string;
  entityType: StudioEntityType;
  entityId: string;
  entitySlug: string;
  reviewerRole: UserRole;
  decision: ReviewDecision;
  comment: string | null;
  versionNumber: number;
  ragReindexed: boolean;
  createdAt: string;
}

export interface StudioPublishResult {
  entityType: StudioEntityType;
  entityId: string;
  entitySlug: string;
  status: ContentStatus;
  versionNumber: number;
  ragReindexed: boolean;
  reviewId: string;
}

export type BillingProvider = "MOCK_DEV" | "GOOGLE_PLAY" | "APPLE_IAP" | "WEB_RAZORPAY";
export type SubscriptionStatus = "ACTIVE" | "CANCELED" | "EXPIRED" | "PENDING";

export interface PlanSummaryView {
  id: string;
  code: SubscriptionTier;
  title: string;
  description: string;
  priceInrMonthly: number;
  dailyAiQuota: number;
  offlineDownloadLimit: number;
  features: string[];
}

export interface PurchaseRecordView {
  id: string;
  planCode: SubscriptionTier;
  provider: BillingProvider;
  amountInr: number;
  status: "VERIFIED" | "REJECTED" | "REFUNDED";
  idempotencyKey: string;
  createdAt: string;
}

export interface BillingEntitlementResponse {
  tier: SubscriptionTier;
  provider: BillingProvider;
  status: SubscriptionStatus;
  dailyAiQuota: number;
  offlineDownloadLimit: number;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: string | null;
  billingModeNotice: string;
  recentPurchases: PurchaseRecordView[];
}

export interface OfflineDownloadManifestResponse {
  experienceSlug: string;
  version: number;
  tier: SubscriptionTier;
  offlineDownloadLimit: number;
  bundleSha256: string;
  totalByteSize: number;
  assets: Array<{
    qualityTier: QualityTier;
    url: string;
    sha256: string;
    byteSize: number;
    compression: "NONE" | "DRACO" | "KTX2" | "DRACO_KTX2";
  }>;
}
