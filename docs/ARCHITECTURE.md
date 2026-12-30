# SIMEX AI — System Architecture

> **Status:** Draft v1.0 (Planning Phase)  
> **Architecture Pattern:** Monorepo (`pnpm` + Turborepo) with a **NestJS Modular Monolith** backend, **Next.js** Web & Studio apps, **React Native + Expo Development Build** mobile app, and on-device **Unity + AR Foundation** runtime integrated via a dedicated native bridge.

---

## 1. High-Level Architecture Diagram

```mermaid
flowchart TB
    subgraph Clients["Client Applications"]
        Web["apps/web\nNext.js + R3F (Web 3D)"]
        Studio["apps/studio\nNext.js CMS (Authors/Reviewers)"]
        Mobile["apps/mobile\nReact Native + Expo Dev Build"]
        NativeBridge["ar/native-bridge\nAndroid/iOS Native Module"]
        UnityAR["ar/unity-runtime\nUnity + AR Foundation\n(ARCore / ARKit)"]
        Mobile <--> NativeBridge <--> UnityAR
    end

    subgraph Edge["Edge & Media Delivery"]
        CDN["CDN + S3-Compatible Object Storage\nGLB/Draco/KTX2, Thumbnails, Audio, Offline Bundles"]
    end

    subgraph Backend["apps/api — NestJS Modular Monolith (/v1)"]
        Gateway["REST Controllers + SSE/WS Streaming\nZod Validation, RBAC, Rate Limits, Idempotency"]
        CoreMods["Domain Modules\nAuth, Profiles, Contexts, Curriculum, Experiences,\nSimulations, Assessments, Progress, Recommendations, Billing, Studio"]
        AIOrch["AI Orchestration Module\nLLM Gateway, RAG Service, Tool Executor, Safety & Quotas"]
        Workers["BullMQ Workers\nRAG Indexing, Asset Validation, Analytics Rollups, Reports"]
    end

    subgraph Data["Data & State Stores"]
        PG["PostgreSQL + Prisma\nRelational Core + pgvector"]
        Redis["Redis\nRate Limits, Quotas, Cache, BullMQ"]
    end

    subgraph External["External Services (Approved & Abstracted)"]
        LLM["Provider-Independent LLM / Voice Providers"]
        Billing["Google Play / Apple IAP / Web Payment Gateway"]
        Obs["Sentry + OpenTelemetry / Infra Monitoring"]
    end

    Web --> CDN
    Mobile --> CDN
    UnityAR -. local cached GLB .-> Mobile
    Web --> Gateway
    Studio --> Gateway
    Mobile --> Gateway
    Gateway --> CoreMods
    Gateway --> AIOrch
    CoreMods --> PG
    CoreMods --> Redis
    AIOrch --> PG
    AIOrch --> Redis
    AIOrch --> LLM
    CoreMods --> Billing
    Workers --> PG
    Workers --> Redis
    Workers --> CDN
    Gateway --> Obs
```

---

## 2. Monorepo Structure

```text
simex-ai/
├── apps/
│   ├── web/                # Learner Web App (Next.js App Router, TypeScript, R3F)
│   ├── mobile/             # Learner Mobile App (React Native + Expo Dev Build)
│   ├── studio/             # Internal Content Authoring & Review CMS (Next.js)
│   └── api/                # Backend API & Workers (NestJS Modular Monolith)
├── packages/
│   ├── ui/                 # Shared design tokens, primitives, theme system
│   ├── types/              # Shared domain TypeScript interfaces & enums
│   ├── api-client/         # Typed REST & SSE client SDK
│   ├── content-schema/     # Canonical experience manifest, simulation & asset JSON schemas
│   ├── validation/         # Shared Zod schemas (request DTOs, forms, CMS validation)
│   └── analytics/          # Privacy-conscious event schema & tracker wrappers
├── ar/
│   ├── unity-runtime/      # Unity + AR Foundation project (ARCore / ARKit)
│   └── native-bridge/      # Expo Config Plugin + Kotlin/Swift UaaL bridge modules
├── infrastructure/         # Dockerfiles, docker-compose (local dev), CI templates, IaC
└── docs/                   # Product, Architecture, Schema, API, UX, AR, AI, Content, Roadmap
```

### Package Scope Convention
- Workspace packages use the `@simex/*` namespace (e.g., `@simex/types`, `@simex/validation`, `@simex/content-schema`, `@simex/api-client`, `@simex/ui`, `@simex/analytics`).

---

## 3. Core Architectural Decisions & Trade-Offs

### 3.1 Modular Monolith vs Microservices
- **Choice:** NestJS Modular Monolith (`apps/api`) with clear module boundaries and asynchronous BullMQ workers.
- **Why:** A founder-led engineering team loses months to distributed tracing, network serialization, and multi-repo deployments if microservices are introduced prematurely. NestJS modules enforce clean dependency boundaries today while allowing high-load modules (e.g., AI orchestration or heavy workers) to scale out as separate worker processes from the same codebase later.

### 3.2 Separating Ordinary 3D from Markerless AR Runtime
- **Choice:**
  - **Web 3D:** Three.js + React Three Fiber (`@react-three/fiber`, `@react-three/drei`) loading Draco/KTX2-optimized GLBs.
  - **Mobile Markerless AR:** Unity + AR Foundation loaded strictly on-demand via native bridge (`ar/native-bridge`).
  - **Mobile Ordinary 3D:** Never boot Unity just to orbit a 3D model.
- **Technical Trade-Off to Validate in PoC:** On React Native, ordinary 3D can run via `@react-three/fiber/native` (`expo-gl` + `three`) OR a locally bundled Three.js canvas inside `react-native-webview` (reading cached local GLB/asset URIs).
  - *Pros of `expo-gl` + R3F Native:* Native gesture responder, no WebView bridge latency, shared R3F mental model with Web.
  - *Risks of `expo-gl` on low-end Android:* Certain GLB extensions (KTX2/Basis transcoders, complex PBR shaders, or Draco WASM) have historically been trickier inside `expo-gl` than in Chromium WebGL2.
  - *Mitigation:* Benchmark both in a small pre-Sprint 4 device test on a low-end Android phone before committing to the mobile ordinary-3D renderer. Either way, **both consume the identical `@simex/content-schema` metadata and GLB files**.

### 3.3 Expo Development Builds Instead of Expo Go
- **Choice:** Expo Prebuild (Continuous Native Generation) + Expo Development Builds (`expo-dev-client`).
- **Why:** Expo Go only contains Expo's pre-compiled binary runtime and cannot bundle `UnityFramework.framework` (iOS) or `unityLibrary` (Android). Expo Development Builds keep Expo's fast JS reload DX while allowing full custom Kotlin/Swift/Unity native integration.

### 3.4 Turborepo + pnpm Workspaces
- **Choice:** `pnpm` workspaces + `Turborepo`.
- **Why:** Fast deterministic installs, strict dependency hoisting preventing phantom imports, minimal config overhead compared to heavy Nx generators, and built-in task caching across `build`, `lint`, `typecheck`, and `test`.

### 3.5 Deterministic Virtual Labs Decoupled from AI
- **Choice:** Pure TypeScript simulation engines encapsulated in a reusable runtime contract (input schema → validated deterministic solver → output state + visualization bindings + observation rules).
- **Why:** LLMs hallucinate arithmetic and violate conservation laws. Running deterministic solvers in code guarantees repeatable, textbook-accurate physics/chemistry/engineering outputs, while the AI Tutor receives read-only snapshots of `SimulationSession` to explain *why* those outputs occurred.

### 3.6 Shared Content & Metadata Contract (`@simex/content-schema`)
- **Choice:** Single canonical experience JSON manifest describing scenes, `componentId` ↔ GLB node path mappings, camera presets, layer toggles, animation clips, AR ground-plane scale/offset, and linked simulation IDs.
- **Why:** Eliminates drift between Web R3F, Mobile 3D, Mobile Unity AR, AI context lookup (`get_selected_object`), and SIMEX AI Studio authoring.

---

## 4. Data Flow & Security Boundaries

### 4.1 Zero Client-Side Trust
- Client applications **never** supply authoritative user IDs, roles, or subscription tiers. Every API call derives `userId` and `activeContextId` from verified JWT/session state and checks entitlements server-side against `Subscriptions` / `Plans`.
- AI tool calls (`get_lesson_context`, `get_selected_object`, `get_experiment_state`, `get_related_content`) execute **server-side** inside NestJS using authenticated context, preventing prompt-injected requests from accessing unpublished content or other learners' data.

### 4.2 On-Device AR Privacy Guarantee
- AR camera frames, SLAM feature points, and spatial meshes stay **strictly in device memory** inside ARCore/ARKit and Unity.
- `apps/api` receives only structured non-visual session telemetry (device capability check result, surface detection duration, selected `componentId`, fallback triggers).

### 4.3 Asset Delivery & Offline Caching
- Assets are immutable per `AssetVersion` (`sha256` hash + versioned path in S3-compatible storage behind CDN).
- Mobile downloads selected lessons/experiences into app-private storage (`expo-file-system`), verifying checksums before marking offline readiness.
- **Cost Control:** CDN egress can dwarf compute costs with 3D assets. Strict polygon/texture budgets, KTX2 compression, LOD tiers (`low` / `medium` / `high` selected by device capability), and long-lived immutable HTTP caching minimize repeat downloads.

---

## 5. Runtime Environments & Infrastructure Plan

| Environment | Purpose | Services |
| :--- | :--- | :--- |
| **Local Dev** | Single-command developer setup | Docker Compose (`postgres:16` + `pgvector`, `redis:7`, optional MinIO for local S3), local NestJS + Next.js + Expo Dev Client |
| **Staging** | Pre-release QA, EAS preview builds, Studio review testing | Managed PostgreSQL+pgvector, Managed Redis, S3 Staging Bucket + CDN, Containerized API & Web/Studio |
| **Production** | Live learner & Studio traffic | Automated backups, read/pool scaling, S3 Prod Bucket + CDN, Sentry alerting, strict secret rotation |

> **Cost & Cloud Guardrail:** Do not provision paid managed cloud infrastructure until Sprint 1/2 local architecture is verified and the founder explicitly approves cloud vendor selection and budget caps.

---

## 6. Technical Risks & Architectural Unknowns

| Risk | Severity | Impact | Mitigation |
| :--- | :--- | :--- | :--- |
| **Unity + RN Bridge Lifecycle (iOS & Android)** | Critical | Crashes, memory leaks, back-button bugs, APK bloat | Isolated Sprint 7 standalone AR PoC + Sprint 8 native bridge gate on real devices before feature coupling |
| **Windows-Only Dev Host for iOS/ARKit** | High | Cannot compile Xcode/ARKit locally on Windows | Budget for cloud macOS runners (EAS Build / GitHub Actions macOS) and/or dedicated Mac build host + physical iOS device before Sprint 7 |
| **Node v24 / JDK 21 Toolchain Friction** | Medium | Native Gradle plugins (RN/Unity) or older npm native addons may require Node 20/22 LTS & JDK 17 | Pin supported Node LTS (`22.x`) in `.nvmrc` / `engines` and verify Android Gradle/Unity JDK requirements in Sprint 1 |
| **Mobile Ordinary 3D Renderer Choice** | Medium | `expo-gl` shader/KTX2 gaps vs WebView memory overhead | Run quick low-end Android benchmark comparing R3F Native vs bundled Three.js WebView before Sprint 4 |
| **AI & CDN Unit Economics** | High | Free-tier abuse or unoptimized GLBs eroding ₹149/₹299 margins | Strict Redis token quotas, model routing (small/fast vs reasoning), LOD + Draco/KTX2 size caps (`< 5 MB` target per pilot experience) |
| **DPDP Act (Minor Consent)** | High | Legal exposure for school learners under 18 | Build `UserConsents` and guardian verification workflow from Sprint 2; zero ad-tech SDKs |
