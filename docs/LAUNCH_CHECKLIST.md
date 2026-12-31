# SIMEX AI — Wave 1 Launch Readiness Checklist (Sprint 12)

> **Status:** Codebase Sprints 1–12 completed locally; **NOT ready for public paid launch** until the external credentials, production infra, independent security/DPDP audit, and real ARCore/ARKit hardware gates below are completed and verified.

---

## 1. Automated Verification & Security Hygiene Baseline

| Check | Status | Notes |
| :--- | :---: | :--- |
| Zero committed `.env` files | Passed | `git ls-files '*.env' '**/.env'` returned empty |
| Hardcoded API key / private key scan | Passed | Scanned `apps/`, `packages/`, `ar/`, `scripts/` (`SECRET_SCAN_CLEAN`) |
| Legacy brand name scan (`LearnAR`) | Passed | Zero matches across `apps/`, `packages/`, `ar/`, `scripts/`, `docs/` (`BRAND_SCAN_CLEAN`) |
| Minor DPDP consent gate | Implemented | `MINOR_GUARDIAN` consent tracked in `UserConsents` ledger; required for under-18 birth years |
| AI safety & injection guardrail | Implemented | Prompt-injection refusal, magic-byte image validation (`<= 4MB`), JPEG EXIF/APP1/APP13 stripping |
| AI cost & quota guard | Implemented | Redis-backed atomic daily quota + zero-cost `MockLlmGateway` fallback when API keys are empty |
| Authoritative Virtual Labs | Implemented | Server computes deterministic Physics/Chemistry/Engineering outputs; clamps inputs; ignores client outputs |
| Assessment answer integrity | Implemented | `GET /v1/assessments/:idOrSlug` strips `correctIndex`; grading & mastery occur server-side |
| Studio CMS RBAC & review gate | Implemented | `LEARNER` receives `403` on `/v1/studio/*`; publish blocks unapproved drafts and re-indexes `pgvector` EN/HI chunks |
| Billing idempotency & sandbox lock | Implemented | Server-side INR plan prices (`₹0`/`₹149`/`₹299`), unique `idempotency_key`, cross-user replay blocked (`403`), `MOCK_DEV` disabled when `NODE_ENV=production` |
| Privacy-safe AR telemetry | Implemented | `/v1/ar-sessions` stores session outcome/device metadata only; zero camera frames uploaded |
| Offline asset integrity | Implemented | `/v1/downloads/manifest/:experienceSlug` returns sorted variants + deterministic SHA-256 `bundleSha256` |

---

## 2. Sprint 1–12 Implementation Snapshot

| Sprint | Module / Deliverable | Current State |
| :--- | :--- | :--- |
| **1** | Monorepo (`pnpm` + Turborepo), Docker Compose (`pgvector/pg16`, Redis, RustFS S3), CI, skeletons | Implemented (pushed on `dev`) |
| **2** | Auth (Email/Phone/OTP + JWT refresh), DPDP minor consent, multi-context switcher, EN/HI | Implemented (pushed on `dev`) |
| **3** | Catalog, subjects, courses, chapters, bilingual search, context-adaptive home feed | Implemented (pushed on `dev`) |
| **4** | `Experiences`/`Assets` (`0003`), R3F 3D Experience Player (`web`), `LearningProgress` state restore, Figma UI shell | Implemented (pushed on `dev`) |
| **5** | AI Orchestrator (`0004`), `pgvector(1536)` RAG, `MockLlmGateway`, restricted tools, SSE streaming | Implemented (pushed on `dev`) |
| **6** | Assessments & Mastery (`0005`), Voice Tutor (`/v1/ai/voice`), Image Doubt safety (`/v1/ai/image-doubt`) | Implemented (pushed on `dev`) |
| **7–8** | `ar/unity-runtime/` C# AR Foundation scripts, `ar/native-bridge/` Expo config plugin + Kotlin/Swift bridges, `ArSessions` (`0006`), Mobile AR Flow & 3D fallback | Code Complete — **Needs Unity LTS + Real Device Hardware Gate** |
| **9** | Deterministic Virtual Labs (`0007`), 5 Wave 1 simulations, Web SVG Lab Workspace, Mobile Ohm's Law runner | Implemented (pushed on `dev`) |
| **10** | SIMEX AI Studio CMS (`0008`), RBAC, EN/HI editor, 3D mesh-to-`componentId` binder, SME review gate + RAG re-index | Implemented (pushed on `dev`) |
| **11** | Billing Plans/Subscriptions/Purchases (`0009`), `MOCK_DEV` sandbox verification, idempotent ledger, SHA-256 offline manifest, Web `BillingOfflineView`, Mobile Profile entitlement summary | Implemented (local, ready for review/commit) |
| **12** | Secret/brand hygiene scan, `MOCK_DEV` production lock, `docs/LAUNCH_CHECKLIST.md`, full monorepo verification | Completed locally |

---

## 3. External Prerequisites Required Before Public Beta / Paid Launch

> **Do not treat local mocks/sandboxes as live production integrations.** Complete each external dependency below with founder approval before real learner onboarding or charging real money.

1. **Production Secrets & Env Hardening**
   - Generate distinct 32+ char `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (`validateApiEnv` rejects placeholder defaults in `NODE_ENV=production`).
   - Disable `ENABLE_SWAGGER=false` in production (or protect behind VPN/auth).
   - Restrict `CORS_ALLOWED_ORIGINS` strictly to production `web` and `studio` origins.
2. **Database & Live Migrations**
   - Apply Prisma migrations `0001` through `0009` on managed PostgreSQL with `pgvector` extension enabled (`prisma migrate deploy`), and run idempotent `seed.ts` for Wave 1 plans/catalog/experiences/assessments/simulations.
   - Configure automated daily backups and point-in-time recovery.
3. **Live AI Provider & Data Privacy (ZDR)**
   - Provision real Gemini/OpenAI/Anthropic API key with zero-data-retention / no-training terms configured before enabling live responses for minors.
   - Monitor token spend per learner against ₹149/₹299 margin budgets; switch `AI_DEFAULT_PROVIDER` only after key + cost alerts are live.
4. **Object Storage & CDN (3D GLB/KTX2 Assets)**
   - Provision Cloudflare R2 / AWS S3 bucket + CDN (`CDN_PUBLIC_BASE_URL`), upload Draco/KTX2-compressed GLB binaries authored/licensed by Blender team, and populate real SHA-256 hashes & byte sizes.
   - Keep LOW mobile bundles `< 5 MB`.
5. **Real Payment & Store Billing Adapters**
   - **Android:** Google Play Developer API service account (`GOOGLE_PLAY_SERVICE_ACCOUNT_JSON_PATH`) + RTDN webhook + Play Billing policy compliance.
   - **iOS:** App Store Server API credentials (`APPLE_IAP_ISSUER_ID`) + StoreKit 2 signed transaction verification.
   - **Web:** Razorpay merchant onboarding (`WEB_BILLING_WEBHOOK_SECRET`) + HMAC webhook signature verification & refund handling.
   - Currently non-`MOCK_DEV` providers explicitly return `PROVIDER_NOT_CONFIGURED` / `LIVE_ADAPTER_REQUIRED` so no unverified purchase is ever approved.
6. **Unity LTS & Physical AR Hardware Gate (Sprints 7–8 Blocker)**
   - Install Unity LTS + AR Foundation + ARCore XR Plugin / ARKit XR Plugin and compile `ar/unity-runtime/` C# scripts (not yet compiled in Unity Editor on this workstation).
   - Run **EAS Build** (macOS cloud) for iOS and Android dev build containing `ar/native-bridge/`.
   - Test on real **ARCore Android**, **non-ARCore Android (verify 3D fallback)**, and **ARKit iOS** hardware (plane detection, tracking loss/relocalization, camera permission denied, memory stability).
7. **Legal, Security & Content Sign-Off**
   - Independent penetration test & security review of auth/JWT, file upload handling, RBAC, and billing webhooks.
   - Legal review of Terms, Privacy Policy (`v2026.1`), and India DPDP Act 2023 verifiable parental consent flow for under-18 learners.
   - Subject-Matter Expert (SME) sign-off on all 20–30 Wave 1 pilot CBSE/NCERT Class 8–10 and 1st-Year Engineering lessons, quizzes, and original/licensed 3D asset attributions.
8. **Observability & Error Tracking**
   - Wire Sentry DSN (`apps/api`, `apps/web`, `apps/studio`, `apps/mobile`), structured log aggregation, uptime monitoring on `/v1/health`, and Redis/Postgres memory alerts.

---

## 4. Local Host Setup Command (To Sync Pending Migrations 0007–0009)

Run on your Windows host terminal **after stopping any old API server holding port `4000`** (avoids Windows `query_engine-windows.dll.node` `EPERM` lock):

```powershell
pnpm run dev:setup
```
