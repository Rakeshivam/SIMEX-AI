# SIMEX AI — Architecture & Product Decision Log

> Maintain one chronological ADR entry whenever a major technical, product, or cost trade-off is made or revised.

---

## ADR-001: Official Product & Brand Identity — SIMEX AI
- **Date:** 2026-12-30
- **Status:** Accepted
- **Context:** The platform requires a cohesive, memorable brand across Web, Mobile, AI Tutor, Virtual Labs, and internal authoring Studio.
- **Decision:** Standardize the official product and brand name as **SIMEX AI** across all documentation, UX designs, repository naming (`simex-ai`), module naming (`SIMEX AI Learn`, `SIMEX AI Explore`, `SIMEX AI Lab`, `SIMEX AI Tutor`, `SIMEX AI Studio`), and internal monorepo package scopes (`@simex/*`).
- **Consequences:** All architectural contracts, UI tokens, and future codebases adopt `SIMEX AI` / `@simex/*` cleanly from Sprint 1 onward.

## ADR-002: NestJS Modular Monolith over Microservices
- **Date:** 2026-12-30
- **Status:** Accepted
- **Context:** Platform requires Auth, Curriculum, 3D/AR manifests, deterministic Labs, AI Orchestration, Billing, Analytics, and Studio CMS with a founder-led engineering team.
- **Decision:** Build `apps/api` as a single **NestJS Modular Monolith** backed by PostgreSQL (`pgvector`), Redis, and BullMQ async workers.
- **Trade-offs:** Avoids distributed systems complexity, network hops, and deployment overhead during the 24-week roadmap while keeping module boundaries strict enough to extract heavy workers later if load demands.

## ADR-003: `pnpm` + `Turborepo` Monorepo
- **Date:** 2026-12-30
- **Status:** Accepted
- **Context:** Shared schemas (`@simex/validation`, `@simex/content-schema`), types, UI tokens, and API client must stay synchronized across `web`, `studio`, `mobile`, and `api`.
- **Decision:** Standardize on `pnpm` workspaces + `Turborepo`.
- **Trade-offs:** Lower learning curve and configuration footprint than full Nx plugin setups while giving fast incremental build/test caching.

## ADR-004: Unity + AR Foundation via Expo Development Builds (Not Expo Go)
- **Date:** 2026-12-30
- **Status:** Accepted (Gated by Sprint 7–8 PoC)
- **Context:** SIMEX AI requires production markerless AR (`ARCore` + `ARKit`) without marker cards. Expo Go cannot include native Unity frameworks (`unityLibrary` / `UnityFramework.framework`).
- **Decision:** Use **Expo Development Builds (`expo prebuild`)** + custom `ar/native-bridge` embedding Unity-as-a-Library (`ar/unity-runtime`). Run a standalone AR PoC on real Android and iOS devices in Sprint 7 before full RN integration in Sprint 8.
- **Trade-offs:** Slightly heavier native build pipeline (requiring Android SDK locally and macOS/EAS Build for iOS) in exchange for real ARKit/ARCore tracking fidelity and fallback reliability.

## ADR-005: Separate Ordinary 3D Rendering from Unity Runtime
- **Date:** 2026-12-30
- **Status:** Accepted (Mobile Ordinary 3D Renderer Pending Pre-Sprint 4 Benchmark)
- **Context:** Booting Unity just to inspect a non-AR 3D lesson wastes RAM, battery, and startup time on low-end phones.
- **Decision:** Web uses **Three.js + React Three Fiber**. Mobile ordinary 3D will never load Unity; we will benchmark `@react-three/fiber/native` (`expo-gl`) vs bundled Three.js WebView on a low-end Android device before Sprint 4, sharing identical `@simex/content-schema` JSON + compressed GLBs.
- **Trade-offs:** Minor extra upfront PoC benchmark ensures smooth 30+ FPS and reliable KTX2/Draco loading on budget Android phones.

## ADR-006: PostgreSQL + `pgvector` for Unified Relational & RAG Storage
- **Date:** 2026-12-30
- **Status:** Accepted
- **Context:** AI Tutor retrieval must strictly filter by `subjectId`, `contextType`, `language`, and `PUBLISHED` status.
- **Decision:** Store `AIRetrievalChunks` inside PostgreSQL using `pgvector` HNSW indexes rather than adding an external SaaS vector database.
- **Trade-offs:** Transactional consistency with Studio publishing, zero extra vendor cost/latency at Wave 1 scale, easy migration later if corpus reaches tens of millions of chunks.

## ADR-007: Deterministic Virtual Lab Engine Decoupled from LLM
- **Date:** 2026-12-30
- **Status:** Accepted
- **Context:** Educational physics, chemistry, biology, and engineering simulations must produce repeatable, mathematically valid outputs.
- **Decision:** Implement domain-specific deterministic solvers in TypeScript (`Simulation` + `SimulationSession`) and restrict AI Tutor tools (`get_experiment_state`) to read-only inspection and explanation.
- **Trade-offs:** Higher engineering craft per lab than prompting an LLM, yielding vastly higher pedagogical trust, unit testability, and zero scientific hallucinations.

## ADR-008: B2C Pricing Hypotheses & Cost Telemetry Gate
- **Date:** 2026-12-30
- **Status:** Proposed (Unvalidated Hypothesis)
- **Context:** Proposed B2C tiers are Free (`₹0`), Plus (`₹149/mo`), and Pro (`₹299/mo`).
- **Decision:** Build server-side entitlement enforcement and per-message AI token + CDN bandwidth telemetry early so real gross margins are measured during pilot before locking public pricing or annual plans.

## ADR-009: Wave 1 Pilot Prioritization (Class 8–10 CBSE Primary; 1st-Year Engineering Secondary)
- **Date:** 2026-12-30
- **Status:** Accepted
- **Context:** Launching all grades, college degrees, and professional verticals simultaneously would dilute 3D/AR/simulation craft and delay market validation.
- **Decision:** Keep the schema, context switcher, and multi-stage platform architecture ready for `School`, `College`, and `Professional` from Day 1, while focusing Wave 1 content (20–30 polished, reusable experiences) on:
  1. **Primary:** School Students (Classes 8–10, CBSE/NCERT initially) — Science (Physics, Chemistry, Biology) & Mathematics.
  2. **Secondary:** College Students — First-Year Engineering Physics & Basic Engineering Concepts.
  3. **Deferred to Wave 2+:** Professional training content.
- **Trade-offs:** Maximizes asset reuse (e.g., DC Circuits, Ray Optics, Gravitation, Motors/Transformers serve both Class 8–10 and 1st-Year Engineering) and accelerates quality B2C validation before expanding content breadth.

## ADR-010: Sprint 1 Verification Findings — Self-Hosted Web Fonts & Workstation Toolchain Baseline
- **Date:** 2026-12-30
- **Status:** Accepted
- **Context:** During Sprint 1 monorepo verification (`S1-C3`, `S1-D2`), `next/font/google` failed offline/sandboxed `next build` due to network fetches to `fonts.googleapis.com`. Local workstation inspection also recorded Node `v24.21.0`, pnpm `12.26.0`, Eclipse Temurin OpenJDK `21.0.13.1 LTS`, missing `ANDROID_HOME`/`ANDROID_SDK_ROOT` & `adb`, and unavailable Docker daemon/Compose plugin inside the restricted environment.
- **Decision:**
  1. Bundle `Inter`, `Manrope`, and `Noto Sans Devanagari` via `@fontsource/*` packages in `apps/web` and `apps/studio` so production builds succeed deterministically offline and in CI with identical Figma token parity.
  2. Pin `.nvmrc` to Node `22` LTS and declare `"pnpm": ">=9.0.0"` with explicit `pnpm.onlyBuiltDependencies` / `pnpm-workspace.yaml` build approvals (`@nestjs/core`, `@prisma/client`, `@prisma/engines`, `esbuild`, `prisma`).
  3. Keep `expo-dev-client` configured in `apps/mobile/app.json`, deferring `expo prebuild --platform android` execution until Android Studio / SDK Platform Tools (`adb`, `ANDROID_HOME`) and Docker Desktop are started on the developer workstation (plus macOS/EAS Build provisioning ahead of Sprint 7 iOS AR PoC).
- **Consequences:** Zero external font runtime/build failures; reproducible offline CI and local compilation across all 6 shared packages and 4 app skeletons.
