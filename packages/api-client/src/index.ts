import type {
  AiChatResponse,
  AiConversationDetailResponse,
  AiConversationSummary,
  AiPracticeResponse,
  AiQuotaStatus,
  AiStreamEvent,
  ApiErrorEnvelope,
  ArSessionView,
  AssessmentDetailResponse,
  AssessmentSummary,
  AssetDownloadUrlResponse,
  AuthSessionResponse,
  BillingEntitlementResponse,
  ConsentRecordSummary,
  CourseDetailResponse,
  CourseSummary,
  CursorPage,
  EnrollmentResponse,
  ExperienceDetailResponse,
  ExperienceSummaryView,
  HealthCheckResponse,
  HomeRecommendationsResponse,
  ImageDoubtResponse,
  LanguageCode,
  LearningContextSummary,
  LessonDetailResponse,
  LessonProgressResponse,
  OfflineDownloadManifestResponse,
  OtpRequestResponse,
  PlanSummaryView,
  ProgressOverviewResponse,
  SimulationSessionView,
  SimulationSummaryView,
  StudioDashboardSummary,
  StudioExperienceRow,
  StudioLessonRow,
  StudioPublishResult,
  StudioReviewRecord,
  SubjectSummary,
  SubmitAssessmentResult,
  UnifiedSearchResponse,
  UserProfileSummary,
  VoiceTutorResponse,
} from "@simex/types";
import type {
  AiPracticeRequestInput,
  CompleteArSessionInput,
  ConsentSubmissionInput,
  CreateAiConversationInput,
  CreateArSessionInput,
  CreateLearningContextInput,
  ImageDoubtRequestInput,
  ListAssessmentsQuery,
  ListCoursesQuery,
  ListExperiencesQuery,
  ListSimulationsQuery,
  ListSubjectsQuery,
  LoginRequestInput,
  OtpRequestInput,
  OtpVerifyInput,
  RegisterRequestInput,
  RunSimulationSessionInput,
  SaveLessonProgressInput,
  SendAiMessageInput,
  StudioBindComponentsInput,
  StudioPublishInput,
  StudioReviewDecisionInput,
  StudioUpdateLessonTranslationInput,
  SubmitAssessmentAttemptInput,
  UnifiedSearchQuery,
  UpdateLearningContextInput,
  UpdateProfileInput,
  VerifyPurchaseInput,
  VoiceTutorRequestInput,
} from "@simex/validation";
import { apiErrorEnvelopeSchema } from "@simex/validation";

export class SimexApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId: string;
  readonly retryable: boolean;
  readonly details?: Record<string, unknown>;

  constructor(status: number, envelope: ApiErrorEnvelope["error"]) {
    super(envelope.message);
    this.name = "SimexApiError";
    this.status = status;
    this.code = envelope.code;
    this.requestId = envelope.requestId;
    this.retryable = envelope.retryable;
    this.details = envelope.details;
  }
}

export interface SimexApiClientConfig {
  baseUrl: string;
  getAccessToken?: () => string | undefined;
  getActiveContextId?: () => string | undefined;
  fetchImpl?: typeof fetch;
}

export class SimexApiClient {
  private readonly baseUrl: string;
  private readonly getAccessToken?: () => string | undefined;
  private readonly getActiveContextId?: () => string | undefined;
  private readonly customFetch?: typeof fetch;

  constructor(config: SimexApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, "");
    this.getAccessToken = config.getAccessToken;
    this.getActiveContextId = config.getActiveContextId;
    this.customFetch = config.fetchImpl;
  }

  async request<T>(
    path: string,
    init: RequestInit & { idempotencyKey?: string } = {}
  ): Promise<T> {
    const headers = new Headers(init.headers);
    if (!headers.has("Content-Type") && init.body) {
      headers.set("Content-Type", "application/json");
    }

    const token = this.getAccessToken?.();
    if (token) headers.set("Authorization", `Bearer ${token}`);

    const contextId = this.getActiveContextId?.();
    if (contextId) headers.set("X-Learning-Context-Id", contextId);

    if (init.idempotencyKey) headers.set("Idempotency-Key", init.idempotencyKey);

    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const url = `${this.baseUrl}${normalizedPath}`;
    const reqInit: RequestInit = {
      ...init,
      headers,
    };
    const res = this.customFetch
      ? await this.customFetch(url, reqInit)
      : await globalThis.fetch(url, reqInit);

    if (!res.ok) {
      const rawBody: unknown = await res.json().catch(() => null);
      const parsed = apiErrorEnvelopeSchema.safeParse(rawBody);
      if (parsed.success) {
        throw new SimexApiError(res.status, parsed.data.error);
      }
      throw new SimexApiError(res.status, {
        code: "HTTP_ERROR",
        message: res.statusText || "Unexpected server response",
        requestId: "unknown",
        retryable: res.status >= 500,
      });
    }

    if (res.status === 204) {
      return undefined as T;
    }

    return (await res.json()) as T;
  }

  getHealth(): Promise<HealthCheckResponse> {
    return this.request<HealthCheckResponse>("/health");
  }

  register(input: RegisterRequestInput): Promise<AuthSessionResponse> {
    return this.request<AuthSessionResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  login(input: LoginRequestInput): Promise<AuthSessionResponse> {
    return this.request<AuthSessionResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  requestOtp(input: OtpRequestInput): Promise<OtpRequestResponse> {
    return this.request<OtpRequestResponse>("/auth/otp/request", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  verifyOtp(input: OtpVerifyInput): Promise<AuthSessionResponse> {
    return this.request<AuthSessionResponse>("/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  refreshSession(refreshToken: string): Promise<AuthSessionResponse["tokens"]> {
    return this.request<AuthSessionResponse["tokens"]>("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    });
  }

  logout(refreshToken?: string): Promise<{ loggedOut: true }> {
    return this.request<{ loggedOut: true }>("/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    });
  }

  submitConsent(input: ConsentSubmissionInput): Promise<ConsentRecordSummary> {
    return this.request<ConsentRecordSummary>("/auth/consents", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  getProfileMe(): Promise<UserProfileSummary> {
    return this.request<UserProfileSummary>("/profiles/me");
  }

  updateProfileMe(input: UpdateProfileInput): Promise<UserProfileSummary> {
    return this.request<UserProfileSummary>("/profiles/me", {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  }

  listContexts(): Promise<LearningContextSummary[]> {
    return this.request<LearningContextSummary[]>("/contexts");
  }

  createContext(input: CreateLearningContextInput): Promise<LearningContextSummary> {
    return this.request<LearningContextSummary>("/contexts", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  updateContext(contextId: string, input: UpdateLearningContextInput): Promise<LearningContextSummary> {
    return this.request<LearningContextSummary>(`/contexts/${encodeURIComponent(contextId)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  }

  activateContext(contextId: string): Promise<UserProfileSummary> {
    return this.request<UserProfileSummary>(`/contexts/${encodeURIComponent(contextId)}/activate`, {
      method: "POST",
    });
  }

  private buildQuery(params: Record<string, string | number | undefined>): string {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && String(v).length > 0) {
        qs.set(k, String(v));
      }
    }
    const encoded = qs.toString();
    return encoded ? `?${encoded}` : "";
  }

  getSubjects(query: Partial<ListSubjectsQuery> = {}): Promise<SubjectSummary[]> {
    return this.request<SubjectSummary[]>(
      `/subjects${this.buildQuery({ contextType: query.contextType, lang: query.lang })}`
    );
  }

  getCourses(query: Partial<ListCoursesQuery> = {}): Promise<CursorPage<CourseSummary>> {
    return this.request<CursorPage<CourseSummary>>(
      `/courses${this.buildQuery({
        subjectSlug: query.subjectSlug,
        contextType: query.contextType,
        modality: query.modality,
        q: query.q,
        lang: query.lang,
        cursor: query.cursor,
        limit: query.limit,
      })}`
    );
  }

  getCourseDetail(slugOrId: string, lang?: LanguageCode): Promise<CourseDetailResponse> {
    return this.request<CourseDetailResponse>(
      `/courses/${encodeURIComponent(slugOrId)}${this.buildQuery({ lang })}`
    );
  }

  enrollInCourse(courseId: string): Promise<EnrollmentResponse> {
    return this.request<EnrollmentResponse>(`/courses/${encodeURIComponent(courseId)}/enroll`, {
      method: "POST",
    });
  }

  searchCatalog(query: UnifiedSearchQuery): Promise<UnifiedSearchResponse> {
    return this.request<UnifiedSearchResponse>(
      `/search${this.buildQuery({
        q: query.q,
        contextType: query.contextType,
        modality: query.modality,
        lang: query.lang,
        limit: query.limit,
      })}`
    );
  }

  getHomeRecommendations(lang?: LanguageCode): Promise<HomeRecommendationsResponse> {
    return this.request<HomeRecommendationsResponse>(
      `/recommendations/home${this.buildQuery({ lang })}`
    );
  }

  getExperiences(query: Partial<ListExperiencesQuery> = {}): Promise<CursorPage<ExperienceSummaryView>> {
    return this.request<CursorPage<ExperienceSummaryView>>(
      `/experiences${this.buildQuery({
        subject: query.subject,
        contextType: query.contextType,
        supportsAr: query.supportsAr === undefined ? undefined : String(query.supportsAr),
        q: query.q,
        qualityTier: query.qualityTier,
        lang: query.lang,
        cursor: query.cursor,
        limit: query.limit,
      })}`
    );
  }

  getExperienceDetail(
    slugOrId: string,
    opts?: { qualityTier?: string; lang?: LanguageCode }
  ): Promise<ExperienceDetailResponse> {
    return this.request<ExperienceDetailResponse>(
      `/experiences/${encodeURIComponent(slugOrId)}${this.buildQuery({
        qualityTier: opts?.qualityTier,
        lang: opts?.lang,
      })}`
    );
  }

  getAssetDownloadUrl(assetId: string, qualityTier?: string): Promise<AssetDownloadUrlResponse> {
    return this.request<AssetDownloadUrlResponse>(
      `/assets/${encodeURIComponent(assetId)}/download-url${this.buildQuery({ qualityTier })}`
    );
  }

  getLessonDetail(lessonIdOrSlug: string, lang?: LanguageCode): Promise<LessonDetailResponse> {
    return this.request<LessonDetailResponse>(
      `/lessons/${encodeURIComponent(lessonIdOrSlug)}${this.buildQuery({ lang })}`
    );
  }

  saveLessonProgress(lessonId: string, input: SaveLessonProgressInput): Promise<LessonProgressResponse> {
    return this.request<LessonProgressResponse>(`/lessons/${encodeURIComponent(lessonId)}/progress`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
  }

  getAiQuota(): Promise<AiQuotaStatus> {
    return this.request<AiQuotaStatus>("/ai/quota");
  }

  listAiConversations(limit = 20): Promise<AiConversationSummary[]> {
    return this.request<AiConversationSummary[]>(`/ai/conversations${this.buildQuery({ limit })}`);
  }

  createAiConversation(input: CreateAiConversationInput = {}): Promise<AiConversationDetailResponse> {
    return this.request<AiConversationDetailResponse>("/ai/conversations", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  getAiConversation(conversationId: string): Promise<AiConversationDetailResponse> {
    return this.request<AiConversationDetailResponse>(
      `/ai/conversations/${encodeURIComponent(conversationId)}`
    );
  }

  sendAiMessage(conversationId: string, input: SendAiMessageInput): Promise<AiChatResponse> {
    return this.request<AiChatResponse>(
      `/ai/conversations/${encodeURIComponent(conversationId)}/messages`,
      {
        method: "POST",
        body: JSON.stringify(input),
      }
    );
  }

  generateAiPractice(input: AiPracticeRequestInput): Promise<AiPracticeResponse> {
    return this.request<AiPracticeResponse>("/ai/practice", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async streamAiMessage(
    conversationId: string,
    input: SendAiMessageInput,
    onEvent: (event: AiStreamEvent) => void,
    signal?: AbortSignal
  ): Promise<void> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    };
    const token = this.getAccessToken?.();
    if (token) headers.Authorization = `Bearer ${token}`;
    const ctxId = this.getActiveContextId?.();
    if (ctxId) headers["x-learning-context-id"] = ctxId;

    const url = `${this.baseUrl}/ai/conversations/${encodeURIComponent(conversationId)}/stream`;
    const reqInit: RequestInit = {
      method: "POST",
      headers,
      body: JSON.stringify(input),
      signal,
    };
    const res = this.customFetch
      ? await this.customFetch(url, reqInit)
      : await globalThis.fetch(url, reqInit);

    if (!res.ok) {
      const rawBody: unknown = await res.json().catch(() => null);
      const parsed = apiErrorEnvelopeSchema.safeParse(rawBody);
      if (parsed.success) {
        throw new SimexApiError(res.status, parsed.data.error);
      }
      throw new SimexApiError(res.status, {
        code: "HTTP_ERROR",
        message: res.statusText || "Streaming request failed",
        requestId: "unknown",
        retryable: res.status >= 500,
      });
    }

    if (!res.body) {
      throw new SimexApiError(500, {
        code: "STREAM_UNSUPPORTED",
        message: "Browser/runtime did not return a readable SSE stream.",
        requestId: "unknown",
        retryable: false,
      });
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let boundaryIdx = buffer.indexOf("\n\n");
        while (boundaryIdx !== -1) {
          const block = buffer.slice(0, boundaryIdx);
          buffer = buffer.slice(boundaryIdx + 2);
          const dataLines = block
            .split(/\r?\n/)
            .filter((line) => line.startsWith("data:"))
            .map((line) => line.slice(5).trim());
          if (dataLines.length > 0) {
            const payload = dataLines.join("\n");
            if (payload && payload !== "[DONE]") {
              const evt = JSON.parse(payload) as AiStreamEvent;
              onEvent(evt);
            }
          }
          boundaryIdx = buffer.indexOf("\n\n");
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  sendVoiceTutorTurn(input: VoiceTutorRequestInput): Promise<VoiceTutorResponse> {
    return this.request<VoiceTutorResponse>("/ai/voice", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  submitImageDoubt(input: ImageDoubtRequestInput): Promise<ImageDoubtResponse> {
    return this.request<ImageDoubtResponse>("/ai/image-doubt", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  listAssessments(query: Partial<ListAssessmentsQuery> = {}): Promise<AssessmentSummary[]> {
    return this.request<AssessmentSummary[]>(
      `/assessments${this.buildQuery({
        contextType: query.contextType,
        subjectSlug: query.subjectSlug,
        lessonSlug: query.lessonSlug,
        lang: query.lang,
      })}`
    );
  }

  getAssessmentDetail(idOrSlug: string, lang?: LanguageCode): Promise<AssessmentDetailResponse> {
    return this.request<AssessmentDetailResponse>(
      `/assessments/${encodeURIComponent(idOrSlug)}${this.buildQuery({ lang })}`
    );
  }

  submitAssessmentAttempt(
    assessmentId: string,
    input: SubmitAssessmentAttemptInput
  ): Promise<SubmitAssessmentResult> {
    return this.request<SubmitAssessmentResult>(
      `/assessments/${encodeURIComponent(assessmentId)}/attempts`,
      {
        method: "POST",
        body: JSON.stringify(input),
      }
    );
  }

  getMasteryOverview(lang?: LanguageCode): Promise<ProgressOverviewResponse> {
    return this.request<ProgressOverviewResponse>(`/mastery/me${this.buildQuery({ lang })}`);
  }

  createArSession(input: CreateArSessionInput): Promise<ArSessionView> {
    return this.request<ArSessionView>("/ar-sessions", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  completeArSession(sessionId: string, input: CompleteArSessionInput): Promise<ArSessionView> {
    return this.request<ArSessionView>(`/ar-sessions/${encodeURIComponent(sessionId)}/complete`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  }

  getMyArSessions(): Promise<ArSessionView[]> {
    return this.request<ArSessionView[]>("/ar-sessions/me");
  }

  listSimulations(query: Partial<ListSimulationsQuery> = {}): Promise<SimulationSummaryView[]> {
    return this.request<SimulationSummaryView[]>(
      `/simulations${this.buildQuery({
        domain: query.domain,
        contextType: query.contextType,
        lang: query.lang,
      })}`
    );
  }

  runSimulationSession(slug: string, input: RunSimulationSessionInput): Promise<SimulationSessionView> {
    return this.request<SimulationSessionView>(
      `/simulations/${encodeURIComponent(slug)}/sessions`,
      {
        method: "POST",
        body: JSON.stringify(input),
      }
    );
  }

  getMySimulationSessions(): Promise<SimulationSessionView[]> {
    return this.request<SimulationSessionView[]>("/simulations/sessions/me");
  }

  getStudioDashboard(): Promise<StudioDashboardSummary> {
    return this.request<StudioDashboardSummary>("/studio/dashboard");
  }

  listStudioLessons(): Promise<StudioLessonRow[]> {
    return this.request<StudioLessonRow[]>("/studio/lessons");
  }

  listStudioExperiences(): Promise<StudioExperienceRow[]> {
    return this.request<StudioExperienceRow[]>("/studio/experiences");
  }

  updateStudioLessonTranslation(
    lessonId: string,
    input: StudioUpdateLessonTranslationInput
  ): Promise<StudioLessonRow> {
    return this.request<StudioLessonRow>(
      `/studio/lessons/${encodeURIComponent(lessonId)}/translation`,
      {
        method: "PATCH",
        body: JSON.stringify(input),
      }
    );
  }

  bindStudioExperienceComponents(
    experienceId: string,
    input: StudioBindComponentsInput
  ): Promise<StudioExperienceRow> {
    return this.request<StudioExperienceRow>(
      `/studio/experiences/${encodeURIComponent(experienceId)}/components`,
      {
        method: "PATCH",
        body: JSON.stringify(input),
      }
    );
  }

  submitStudioReview(input: StudioReviewDecisionInput): Promise<StudioReviewRecord> {
    return this.request<StudioReviewRecord>("/studio/reviews", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  publishStudioContent(input: StudioPublishInput): Promise<StudioPublishResult> {
    return this.request<StudioPublishResult>("/studio/publish", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  listStudioReviews(): Promise<StudioReviewRecord[]> {
    return this.request<StudioReviewRecord[]>("/studio/reviews");
  }

  getBillingPlans(lang?: LanguageCode): Promise<PlanSummaryView[]> {
    return this.request<PlanSummaryView[]>(`/billing/plans${this.buildQuery({ lang })}`);
  }

  getMyEntitlements(): Promise<BillingEntitlementResponse> {
    return this.request<BillingEntitlementResponse>("/billing/me");
  }

  verifyPurchase(input: VerifyPurchaseInput): Promise<BillingEntitlementResponse> {
    return this.request<BillingEntitlementResponse>("/billing/verify-purchase", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  cancelSubscription(): Promise<BillingEntitlementResponse> {
    return this.request<BillingEntitlementResponse>("/billing/cancel", {
      method: "POST",
    });
  }

  getOfflineDownloadManifest(experienceSlug: string): Promise<OfflineDownloadManifestResponse> {
    return this.request<OfflineDownloadManifestResponse>(
      `/downloads/manifest/${encodeURIComponent(experienceSlug)}`
    );
  }
}
