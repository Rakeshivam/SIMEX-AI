# SIMEX AI — API Specification

> **Status:** Draft v1.0 (Planning Phase)  
> **Base Path:** `/v1`  
> **Transport:** REST (`application/json`) for standard APIs; Server-Sent Events (SSE) for AI Tutor token/tool streaming; WebSockets reserved for bidirectional low-latency voice tutoring.  
> **Documentation:** OpenAPI 3.1 auto-generated via `@nestjs/swagger` at `/v1/docs` (disabled or auth-gated in production).

---

## 1. Cross-Cutting API Conventions

### 1.1 Authentication & Authorization
- **Auth Mechanism:** Short-lived JWT Access Token (`15 min`) + HttpOnly/secure rotating Refresh Token (`30 days`) tracked in Redis/DB for revocation.
- **Server-Side Authority:** `userId`, `role`, and `activePlanTier` are resolved strictly from verified server state—never accepted from request headers or client bodies.
- **Context Scoping:** Most learner endpoints accept `X-Learning-Context-Id` (or resolve the learner profile's `activeContextId`) and verify ownership (`context.learnerProfile.userId === auth.userId`).

### 1.2 Standard Error Envelope
Every `4xx` / `5xx` error returns a uniform structure:

```json
{
  "error": {
    "code": "ENTITLEMENT_QUOTA_EXCEEDED",
    "message": "Daily AI Tutor limit reached for your current plan.",
    "details": {
      "limit": 15,
      "resetAt": "2026-12-31T00:00:00.000Z"
    },
    "requestId": "req_01JFWXYZ9876",
    "retryable": false
  }
}
```

### 1.3 Pagination, Validation, Rate Limits & Idempotency
- **Pagination:** Cursor-based (`?cursor=...&limit=20`, max `50`) for feeds, search, chat history, and telemetry; offset pagination (`?page=1&pageSize=20`) allowed in Studio admin tables.
- **Validation:** Shared Zod schemas from `@simex/validation` executed via NestJS validation pipes. Unknown properties stripped (`whitelist: true`).
- **Rate Limiting:** Redis-backed sliding window per IP + per `userId`:
  - Auth endpoints: strict (`5–10 req/min`) to prevent OTP/credential brute-force.
  - AI endpoints: tier-based rate + token budget limits.
  - Standard read endpoints: generous (`120 req/min`).
- **Idempotency:** Required `Idempotency-Key` header (UUID) cached in Redis (`24h`) on `POST /v1/billing/verify`, `POST /v1/assessments/:id/attempts`, `POST /v1/simulations/:id/sessions`, and `POST /v1/analytics/events/batch`.

---

## 2. API Modules & Key Endpoints (`/v1`)

### 2.1 `auth` — Authentication & Session Lifecycle
| Method | Endpoint | Access | Notes |
| :--- | :--- | :--- | :--- |
| `POST` | `/v1/auth/register` | Public | Email/password or phone OTP initiation; validates age gate |
| `POST` | `/v1/auth/login` | Public | Issues access + refresh tokens |
| `POST` | `/v1/auth/otp/request` & `/verify` | Public | India-first phone/email OTP sign-in |
| `POST` | `/v1/auth/refresh` | Public (Refresh Token) | Rotates refresh token; revokes family on reuse |
| `POST` | `/v1/auth/logout` | Authenticated | Revokes active refresh session |
| `POST` | `/v1/auth/consents` | Authenticated | Records DPDP / minor guardian consent events |

### 2.2 `profiles` & `contexts` — Unified Multi-Context Learner Identity
| Method | Endpoint | Access | Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/profiles/me` | Learner | Returns profile, active context, language, daily goal, plan tier |
| `PATCH` | `/v1/profiles/me` | Learner | Updates display name, preferred language (`en`/`hi`), daily goal |
| `GET` | `/v1/contexts` | Learner | Lists user's `SCHOOL`, `COLLEGE`, `PROFESSIONAL` contexts |
| `POST` | `/v1/contexts` | Learner | Creates a new learning context (board/class, degree/sem, or role) |
| `PATCH` | `/v1/contexts/:id` | Learner | Updates context metadata |
| `POST` | `/v1/contexts/:id/activate` | Learner | Switches active context without re-authentication |

### 2.3 `subjects` & `courses` — Discovery & Curriculum Catalog
| Method | Endpoint | Access | Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/subjects` | Learner | Filters by active `contextType` & language; returns counts |
| `GET` | `/v1/courses` | Learner | Paginated catalog filtered by `subjectId`, `contextType`, `q` (search), `modality` |
| `GET` | `/v1/courses/:id` | Learner | Full course details, chapters, lesson summaries, enrollment state |
| `POST` | `/v1/courses/:id/enroll` | Learner | Creates/updates `Enrollments` record |
| `GET` | `/v1/search` | Learner | Unified search across subjects, courses, lessons, 3D experiences, and virtual labs |

### 2.4 `lessons` — Lesson Delivery & State Continuity
| Method | Endpoint | Access | Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/lessons/:id` | Learner | Returns lesson blocks in requested language, objectives, pinned `experienceId`, `simulationId`, entitlement check |
| `PUT` | `/v1/lessons/:id/progress` | Learner | Persists `percentComplete`, `lastPositionState` (camera/layer/step), `timeSpentSeconds` |
| `GET` | `/v1/lessons/:id/offline-manifest` | Plus / Pro | Returns checksummed URLs (`AssetVersion`s, localized JSON, sim config) for offline download |

### 2.5 `experiences` & `assets` — Reusable 3D & Media Manifests
| Method | Endpoint | Access | Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/experiences` | Learner | Explore tab catalog (`supportsMarkerlessAr`, `subjectId`, `contextType`) |
| `GET` | `/v1/experiences/:id` | Learner | Canonical experience metadata, localized `componentAnnotations`, camera presets, AR config, and adaptive asset URLs for requested device tier (`LOW`/`MEDIUM`/`HIGH`) |
| `GET` | `/v1/assets/:id/download-url` | Learner | Issues short-lived signed/CDN URL if entitled |

### 2.6 `ar-sessions` — On-Device AR Telemetry & Compatibility
> **Privacy Rule:** Never upload camera frames, depth maps, or spatial anchors.

| Method | Endpoint | Access | Notes |
| :--- | :--- | :--- | :--- |
| `POST` | `/v1/ar-sessions` | Learner | Logs AR session start, device ARCore/ARKit capability status, experienceId |
| `PATCH` | `/v1/ar-sessions/:id` | Learner | Updates plane-detection latency, placement success, component clicks, tracking-loss fallback flag, duration |

### 2.7 `simulations` — Deterministic Virtual Labs
| Method | Endpoint | Access | Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/simulations` | Learner | Lists labs filtered by domain (`PHYSICS`, `CHEMISTRY`, `BIOLOGY`, `ENGINEERING`) |
| `GET` | `/v1/simulations/:id` | Learner | Returns `inputSchema`, `outputSchema`, `defaultParams`, visualization config |
| `POST` | `/v1/simulations/:id/sessions` | Learner | Starts or resumes a `SimulationSession` |
| `POST` | `/v1/simulations/sessions/:sessionId/evaluate` | Learner | Validates inputs via deterministic solver, saves & returns exact `computedOutputs` (for server-verified checkpoints; client may also mirror deterministic math for 60fps UI sliders and sync authoritative snapshots) |

### 2.8 `ai-conversations` — Contextual AI Tutor
| Method | Endpoint | Access | Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/ai/conversations` | Learner | Paginated conversation history |
| `POST` | `/v1/ai/conversations` | Learner | Creates thread bound to `contextId`, optional `lessonId`, `experienceId`, `simulationSessionId` |
| `GET` | `/v1/ai/conversations/:id/messages` | Learner | Paginated message history with citations |
| `POST` | `/v1/ai/conversations/:id/messages/stream` | Learner | **SSE Stream**: accepts text/selected `componentId`/simulation snapshot ID; runs safety + quota checks, executes server tools & pgvector RAG, streams `{type: "tool_status" | "token" | "citations" | "done"}` |
| `POST` | `/v1/ai/conversations/:id/image-question` | Plus / Pro (or limited Free) | Multipart upload (strict MIME/size limit, EXIF stripped); vision doubt resolution |
| `WS` | `/v1/ai/voice` | Plus / Pro (or limited Free) | Bidirectional voice stream (audio chunks → ASR → RAG/LLM → TTS audio/text) |

### 2.9 `assessments`, `progress` & `recommendations`
| Method | Endpoint | Access | Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/assessments/:id` | Learner | Returns sanitized questions (**strips `answerKeyJson`**) |
| `POST` | `/v1/assessments/:id/attempts` | Learner | Idempotent submission; server grades answers, updates `MasteryRecords`, returns concept-level feedback |
| `GET` | `/v1/progress/summary` | Learner | Daily goal progress, streaks, completed lessons, mastery heatmap per `Skills` |
| `GET` | `/v1/progress/achievements` | Learner | Earned and locked milestones |
| `GET` | `/v1/recommendations/home` | Learner | Context-adaptive Home feed (`continueLearning`, `dailyGoal`, `recommendedCourses`, `immersiveHighlights`, `recentActivity`) |

### 2.10 `billing` & `analytics`
| Method | Endpoint | Access | Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/v1/billing/plans` | Authenticated | Public plan catalog & localized pricing |
| `GET` | `/v1/billing/entitlements` | Learner | Authoritative server entitlements & remaining daily AI quota |
| `POST` | `/v1/billing/verify` | Learner | Idempotent server-side receipt/purchase verification (Google Play Purchase Token, Apple App Store JWS Transaction, or Web Gateway webhook/order verify) |
| `POST` | `/v1/billing/webhooks/:provider` | Signature-Verified | Asynchronous renewal, cancellation, grace-period, and refund webhooks |
| `POST` | `/v1/analytics/events/batch` | Learner | Batched privacy-safe learning events (validated against `@simex/analytics` schema) |

### 2.11 `content-studio` — Internal CMS (`AUTHOR`, `REVIEWER`, `ADMIN`)
| Method | Endpoint | Access | Notes |
| :--- | :--- | :--- | :--- |
| `POST` | `/v1/studio/assets/upload-url` | Author+ | Pre-signed S3 upload URL with max size & MIME constraints |
| `POST` | `/v1/studio/assets/:id/versions` | Author+ | Registers uploaded `AssetVersion`, queues BullMQ metadata/checksum validation |
| `POST/PATCH` | `/v1/studio/experiences`, `/lessons`, `/courses`, `/simulations` | Author+ | Draft CRUD with Zod schema validation |
| `POST` | `/v1/studio/reviews` | Reviewer+ | Submits `ContentReviews` checklist (`APPROVED` / `CHANGES_REQUESTED`) |
| `POST` | `/v1/studio/publish/:entityType/:id` | Reviewer / Admin | Verifies all required review stages passed, freezes referenced versions, transitions status to `PUBLISHED`, triggers BullMQ RAG re-indexing (`AIRetrievalChunks`) |
| `POST` | `/v1/studio/ai-drafts/assist` | Author+ | Optional AI drafting helper (strictly saves as `DRAFT`, tagged `aiAssisted: true`, cannot auto-publish) |
