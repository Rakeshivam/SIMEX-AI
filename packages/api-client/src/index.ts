import type {
  ApiErrorEnvelope,
  AuthSessionResponse,
  ConsentRecordSummary,
  HealthCheckResponse,
  LearningContextSummary,
  OtpRequestResponse,
  UserProfileSummary,
} from "@simex/types";
import type {
  ConsentSubmissionInput,
  CreateLearningContextInput,
  LoginRequestInput,
  OtpRequestInput,
  OtpVerifyInput,
  RegisterRequestInput,
  UpdateLearningContextInput,
  UpdateProfileInput,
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
}
