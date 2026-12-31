# SIMEX AI — 24-Week Roadmap & Sprint 1 Plan

> **Status:** Draft v1.0 (Pending Founder Review)  
> **Cadence:** 12 Two-Week Sprints (24 Weeks total)  
> **Execution Reality:** Founder leads product, Web, Backend, and core Mobile; engage targeted specialist support for Unity/AR bridge, 3D GLB/KTX2 production, SME instructional review, and pre-launch security review.

---

## 1. 24-Week Master Roadmap (12 Sprints)

| Sprint | Weeks | Focus | Primary Milestone / Exit Gate |
| :--- | :---: | :--- | :--- |
| **1** | 1–2 | **Foundations & Architecture** | Finalized specs & Figma foundation, pnpm/Turborepo monorepo scaffold, Docker local Postgres(`pgvector`)+Redis, NestJS/Next/Expo skeletons, CI lint/typecheck/test |
| **2** | 3–4 | **Identity, Contexts & Languages** | Auth (OTP/Email + JWT refresh), `LearnerProfiles`, `LearningContexts` switcher (`School`/`College`/`Professional` schema-ready; Wave 1 onboarding tailored for Class 8–10 CBSE & 1st-Yr Eng), `en`/`hi` i18n, DPDP minor consent flow |
| **3** | 5–6 | **Catalog, Discovery & Home** | `Subjects`, `Courses`, `Chapters`, `Search`, Context-adaptive Home feed (Wave 1 CBSE Class 8–10 Science/Math + 1st-Yr Eng seed catalog), Mobile 5-tab navigation shell, Web discovery UI |
| **4** | 7–8 | **Experience Player & 3D Delivery** | Lesson Player, Web R3F GLB viewer, benchmarked Mobile ordinary 3D viewer, S3/CDN versioned asset pipeline, persistent learning state (`LearningProgress`) |
| **5** | 9–10 | **AI Orchestrator & Grounded RAG** | Provider-independent LLM Gateway, `pgvector` indexing pipeline, server tools (`get_lesson_context`, `get_selected_object`, `get_experiment_state`), streaming SSE AI chat |
| **6** | 11–12 | **Voice, Image Doubt, Quizzes & Mastery** | Voice tutor (EN/HI), image upload safety + vision Q&A, quiz engine (`Assessments`), concept feedback & `MasteryRecords` |
| **7** | 13–14 | **Standalone Unity Markerless AR PoC** | Independent Unity + AR Foundation PoC tested on **real Android (ARCore) and iOS (ARKit)** devices: plane scan, tap-to-place, scale/rotate, mesh select |
| **8** | 15–16 | **Native AR Bridge & 3D Fallback** | `ar/native-bridge` embedded into Expo Dev Build, typed RN↔Unity events, contextual AI overlay on AR view, verified graceful 3D fallback on unsupported devices |
| **9** | 17–18 | **Deterministic Virtual Lab Engine** | Reusable simulation runtime + 4–6 core Wave 1 labs (Circuits, Optics, Gravity, Titration, Logic/Gears) with AI explanation integration |
| **10** | 19–20 | **SIMEX AI Studio CMS** | Internal CMS (`apps/studio`): curriculum CRUD, 3D mesh-to-`componentId` binder, EN/HI side-by-side translation, SME review gates, versioned publish + RAG trigger |
| **11** | 21–22 | **Monetization, Offline & Optimization** | Server-side entitlements (`Free`/`Plus`/`Pro`), Play/Apple/Web receipt verification, offline checksummed downloads, LOD/Draco/KTX2 perf tuning |
| **12** | 23–24 | **Hardening, Security Review & Pilot** | End-to-end Playwright + device QA, independent security/privacy audit, 20–30 polished pilot experiences live, controlled B2C beta launch |

---

## 2. Detailed Sprint 1 Execution Plan (Weeks 1–2)

> **Sprint 1 Goal:** Establish a clean, reproducible SIMEX AI monorepo and design foundation, lock Wave 1 (`Class 8–10 CBSE/NCERT Science & Math` + `1st-Year Engineering Physics/Basics`) schemas, resolve Windows/Android/iOS toolchain risks, and pass automated CI gates **before** Sprint 2 feature development begins.

### Wave 1 Scope Alignment for Sprint 1
- **Data & Schema Readiness:** `LearningContexts` supports `SCHOOL`, `COLLEGE`, and `PROFESSIONAL` from Day 1, while Sprint 1–3 seed blueprints target `CBSE_CLASS_08`, `CBSE_CLASS_09`, `CBSE_CLASS_10` (Physics, Chemistry, Biology, Math) and `ENG_YEAR_01` (Engineering Physics & Basic Engineering).
- **Zero Legacy Branding:** All repository metadata, npm scopes (`@simex/*`), UI tokens, and Figma pages use **SIMEX AI** exclusively.

### Recommended 10-Day Sprint 1 Sequencing

| Days | Focus | Tasks |
| :--- | :--- | :--- |
| **Days 1–2** | **Review & Pre-Flight** | Founder reviews `docs/*.md` specs (`S1-A1`); complete local Windows environment fixes (verify Docker Desktop daemon, install Android SDK + `adb`, check Node `22 LTS` vs `24` & JDK `17` vs `21`). |
| **Days 3–4** | **Monorepo & Shared Contracts** | Initialize Git + `pnpm` + Turborepo (`S1-B1`); scaffold `@simex/types`, `@simex/validation`, `@simex/content-schema`, `@simex/analytics`, `@simex/ui`, `@simex/api-client` (`S1-B2`). |
| **Days 5–6** | **Local Infra & API Baseline** | Configure `infrastructure/docker-compose.yml` (`pgvector/pg16`, Redis, MinIO) (`S1-C1`); scaffold NestJS `/v1` skeleton + Prisma initial migration + `/v1/health` + `/v1/docs` (`S1-C2`). |
| **Days 7–8** | **Client Skeletons & Figma Tokens** | Scaffold `apps/web`, `apps/studio` (Next.js + Inter/Manrope + Noto Sans Devanagari) (`S1-C3`) & `apps/mobile` (`expo-dev-client`, 5-tab placeholder) (`S1-C4`); build Figma `Cover`, `Foundations`, `Components` (`S1-A2`). |
| **Days 9–10** | **CI Pipeline & Risk Spike Gate** | Set up GitHub Actions CI (`S1-D1`); test `expo prebuild` Android sanity check & finalize iOS macOS/EAS build strategy (`S1-D2`); Sprint 1 Demo & Review. |

### Workstream Task Breakdown & Acceptance Criteria

#### Workstream A — Product, Figma & Governance
- **S1-A1: Review & Sign Off Core Specifications (`docs/*.md`)**
  - *Owner:* Founder
  - *Acceptance Criteria:* All 9 specs + `DECISION_LOG.md` signed off; Wave 1 pilot list (20–30 experiences across Class 8–10 CBSE & 1st-Year Engineering) and initial LLM/embedding provider choice locked for `.env.example`.
- **S1-A2: Initialize Figma Design System (`SIMEX AI`)**
  - *Owner:* Product Designer / Founder
  - *Acceptance Criteria:* Figma file created with `Cover`, `Foundations` (light/dark palette `#4169E1`/`#8B5CF6`, `Inter`/`Manrope`/`Noto Sans Devanagari` styles), `Components` (context switcher pills, 3D HUD buttons, lab sliders, AI citation chips), and Wave 1 onboarding wireframes (`School Class 8–10`, `College 1st-Yr Eng`, `Professional Wave 2+ placeholder`).

#### Workstream B — Monorepo & Toolchain Setup
- **S1-B1: Initialize Git & `pnpm` + `Turborepo` Monorepo Structure**
  - *Owner:* Founder / Engineering
  - *Acceptance Criteria:* `git init`, root `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `.nvmrc`, and `tsconfig.base.json` exist; `pnpm install`, `pnpm lint`, and `pnpm typecheck` exit `0`.
- **S1-B2: Scaffold `@simex/*` Shared Packages**
  - *Owner:* Engineering
  - *Acceptance Criteria:* All 6 packages (`@simex/types`, `@simex/validation`, `@simex/content-schema`, `@simex/analytics`, `@simex/ui`, `@simex/api-client`) build cleanly; `@simex/content-schema` includes unit-tested Zod schemas for Wave 1 experience manifests (`3D`, `AR`, `Deterministic Simulation`) and multi-context curriculum tags.

#### Workstream C — Application Skeletons & Local Environment
- **S1-C1: Local Infrastructure (`infrastructure/docker-compose.yml`)**
  - *Owner:* Engineering
  - *Acceptance Criteria:* `docker compose up -d` starts `pgvector/pgvector:pg16`, `redis:7-alpine`, and `minio` cleanly with health checks passing and persistent named volumes.
- **S1-C2: NestJS Modular Monolith Skeleton (`apps/api`) + Prisma + `pgvector` Initial Migration**
  - *Owner:* Engineering
  - *Acceptance Criteria:* `apps/api` starts cleanly on `/v1/health` (returning PostgreSQL + Redis status), exposes Swagger UI at `/v1/docs` in dev, enforces global Zod validation + standard error JSON filter, and applies initial Prisma migration enabling `vector` extension + `Users`, `LearnerProfiles`, `LearningContexts`, and `UserConsents`.
- **S1-C3: Next.js Web (`apps/web`) & Studio (`apps/studio`) Skeletons**
  - *Owner:* Engineering
  - *Acceptance Criteria:* Both Next.js apps run locally with `@simex/ui` tokens, `Inter`/`Manrope`/`Noto Sans Devanagari` fonts loaded, and at least one passing unit/render test per app.
- **S1-C4: React Native + Expo Dev Build Skeleton (`apps/mobile`)**
  - *Owner:* Engineering
  - *Acceptance Criteria:* `apps/mobile` configured with `expo-dev-client` (not Expo Go), TypeScript strict mode, `@simex/ui` tokens, and an initial 5-tab navigation shell (`Home`, `Explore`, `AI Tutor`, `Labs`, `Profile`) verified via TypeScript + Jest test.

#### Workstream D — CI/CD & Risk Validation Spikes
- **S1-D1: GitHub Actions CI Pipeline**
  - *Owner:* Engineering
  - *Acceptance Criteria:* `.github/workflows/ci.yml` executes `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `prisma validate` on PRs using Postgres + Redis service containers.
- **S1-D2: Windows Workstation & AR Build Readiness Spike**
  - *Owner:* Founder + AR Specialist Consult
  - *Acceptance Criteria:*
    1. Local Windows workstation has working Docker Desktop daemon, Android Studio/SDK Platform-Tools (`adb` on PATH + `ANDROID_HOME`), and verified `expo prebuild --platform android` test run.
    2. Node `v24` vs `22 LTS` and JDK `21` vs `17` Gradle compatibility test result recorded in `DECISION_LOG.md`.
    3. iOS build strategy (EAS Build macOS cloud runners + physical iOS device access plan) confirmed before Sprint 7.

### Sprint 1 Definition of Done (DoD)
- Every task in Workstreams A–D meets its acceptance criteria.
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `apps/api` migration succeed locally and in CI.
- Zero hardcoded secrets in repo; `.env.example` covers all new local variables.
- No broad feature implementation (auth flows, course UI, AI calls, or Unity AR) starts until Sprint 1 DoD is reviewed and approved.

---

## 3. Master Technical Risk Register

| ID | Risk | Probability | Impact | Mitigation / Owner |
| :--- | :--- | :---: | :---: | :--- |
| **R-01** | Unity + React Native bridge memory leaks, lifecycle crashes, or APK bloat | High | Critical | Standalone PoC (Sprint 7) + isolated bridge test (Sprint 8) on real low/mid Android & iOS before full UI integration |
| **R-02** | Windows development host cannot natively compile iOS / ARKit builds | Certain | High | Provision EAS Build macOS cloud pipeline or dedicated Mac build host ahead of Sprint 7 |
| **R-03** | Missing Android SDK (`adb`), Unity Editor, and Python in current workstation setup | Certain | Medium | Complete local dev toolchain checklist in Sprint 1 (install Android Studio/SDK Platform Tools + Unity LTS) |
| **R-04** | Node `v24.21.0` & JDK `21` incompatibility with React Native Gradle / Expo / Unity plugins | Medium | Medium | Test `expo prebuild` early; pin `.nvmrc` to Node `22` LTS if native plugins break on v24; install JDK 17 alongside JDK 21 if AGP requires it |
| **R-05** | `expo-gl` + Three.js KTX2/Draco inconsistencies on low-end Android | Medium | Medium | Run pre-Sprint 4 benchmark comparing `@react-three/fiber/native` vs local bundled Three.js WebView |
| **R-06** | Unbounded AI token costs or CDN GLB egress eroding ₹149/₹299 tiers | High | High | Tiered model routing, Redis atomic quotas, LOD size caps (`< 5 MB`), local offline caching, per-learner cost telemetry |
| **R-07** | Regulatory non-compliance for minor school users (India DPDP Act 2023) | Medium | Critical | Build verifiable guardian consent (`UserConsents`), PII minimization, EXIF stripping, zero ad trackers from Sprint 2 |
| **R-08** | Copyrighted textbook text or unlicensed 3D models entering platform | Medium | High | Studio license metadata fields + mandatory SME originality review before publish |

---

## 4. Implementation Progress (Sprints 1–12 Status)

| Sprint | Status | Notes |
| :---: | :---: | :--- |
| **1–6** | **Complete (pushed on `dev`)** | Monorepo, infra, Auth/DPDP, multi-context switcher, Catalog/Search, R3F 3D Player + Figma shell, `pgvector` AI Tutor + `MockLlmGateway`, Voice/Image Doubt, Assessments/Mastery |
| **7–8** | **Code Complete (pushed on `dev`)** | `ar/unity-runtime/` C# PoC, `ar/native-bridge/` Expo plugin + Kotlin/Swift bridges, `ArSessions` (`0006`), Mobile AR Flow & 3D fallback — **external Unity LTS + real ARCore/ARKit hardware test pending** |
| **9–10** | **Complete (pushed on `dev`)** | Deterministic Virtual Labs (`0007`), 5 Wave 1 sims, Web SVG workspace, Mobile Ohm's Law runner; SIMEX AI Studio CMS (`0008`), RBAC, SME gate & RAG re-index |
| **11** | **Implemented (local)** | `BillingModule` (`0009`), `FREE ₹0` / `PLUS ₹149` / `PRO ₹299`, idempotent `MOCK_DEV` sandbox verification, `DownloadsController` SHA-256 offline manifest, Web `BillingOfflineView`, Mobile Profile summary |
| **12** | **Completed (local)** | Secret/brand hygiene scan clean, `MOCK_DEV` locked out in production, [`docs/LAUNCH_CHECKLIST.md`](./LAUNCH_CHECKLIST.md) written, full monorepo verification |

See [docs/LAUNCH_CHECKLIST.md](./LAUNCH_CHECKLIST.md) for external launch prerequisites (live LLM key, R2/S3 bucket, Play/Apple/Razorpay creds, independent security/DPDP audit, and Unity/real-device AR testing).
