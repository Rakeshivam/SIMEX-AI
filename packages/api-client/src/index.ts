import type { ApiErrorEnvelope, HealthCheckResponse } from "@simex/types";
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
  private readonly fetchImpl: typeof fetch;

  constructor(config: SimexApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, "");
    this.getAccessToken = config.getAccessToken;
    this.getActiveContextId = config.getActiveContextId;
    this.fetchImpl = config.fetchImpl ?? fetch;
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
    const res = await this.fetchImpl(`${this.baseUrl}${normalizedPath}`, {
      ...init,
      headers,
    });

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

    return (await res.json()) as T;
  }

  getHealth(): Promise<HealthCheckResponse> {
    return this.request<HealthCheckResponse>("/health");
  }
}
