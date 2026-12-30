# SIMEX AI — Database Schema Specification

> **Status:** Draft v1.0 (Planning Phase)  
> **Engine:** PostgreSQL 16+ with `pgvector` extension  
> **ORM:** Prisma ORM (`apps/api/prisma/schema.prisma`) with raw SQL migrations for `pgvector` columns, HNSW indexes, and partial indexes.

---

## 1. Core Modeling Principles

1. **Multi-Context Single Account:** A single `Users` record owns one or more `LearnerProfiles` / `LearningContexts` (`SCHOOL`, `COLLEGE`, `PROFESSIONAL`), enabling seamless switching without duplicate accounts.
2. **Decoupled Content Graph:** `Curricula` / `Courses` / `Chapters` / `Lessons` are cleanly separated from reusable `Experiences`, `Assets`, `AssetVersions`, and `Simulations`. One 3D model or simulation can power School, College, and Professional lessons via mappings.
3. **Immutable Asset & Simulation Versioning:** Published lessons pin specific `AssetVersion` and `Simulation` versions so live updates in `SIMEX AI Studio` never silently break active learner sessions or offline caches.
4. **Vector-Native Grounded RAG:** `AIRetrievalChunks` lives inside PostgreSQL (`pgvector`) alongside relational metadata (`subjectId`, `contextType`, `language`, `experienceId`, `status`), enabling single-transaction consistency and metadata-filtered semantic search without operating a separate vector database early on.
5. **Auditability, Integrity & Privacy:** Strict foreign keys, targeted composite indexes, explicit `UserConsents` records, and separation of PII (`Users`) from analytical `LearningEvents`.

---

## 2. Entity Relationship Overview

```mermaid
erDiagram
    Users ||--o{ LearnerProfiles : owns
    Users ||--o{ UserConsents : grants
    Users ||--o{ Subscriptions : holds
    Users ||--o{ Purchases : makes
    Users ||--o{ Notifications : receives
    LearnerProfiles ||--o{ LearningContexts : configures
    LearnerProfiles ||--o{ Enrollments : enrolls
    LearnerProfiles ||--o{ LearningProgress : tracks
    LearnerProfiles ||--o{ SimulationSessions : runs
    LearnerProfiles ||--o{ AssessmentAttempts : submits
    LearnerProfiles ||--o{ MasteryRecords : achieves
    LearnerProfiles ||--o{ AIConversations : starts

    Subjects ||--o{ Courses : groups
    Curricula ||--o{ CurriculumMappings : defines
    Courses ||--o{ Chapters : contains
    Chapters ||--o{ Lessons : contains
    Lessons ||--o{ LearningObjectives : targets
    LearningObjectives }o--o{ Skills : maps_to

    Lessons }o--o| Experiences : uses
    Lessons }o--o| Simulations : embeds
    Experiences ||--o{ ExperienceAssets : links
    Assets ||--o{ AssetVersions : versions
    AssetVersions ||--o{ ExperienceAssets : provides
    Experiences ||--o{ AIRetrievalChunks : indexes
    Lessons ||--o{ AIRetrievalChunks : indexes

    Assessments ||--o{ Questions : contains
    Assessments ||--o{ AssessmentAttempts : evaluates
    AIConversations ||--o{ AIMessages : contains
    Plans ||--o{ Subscriptions : defines
```

---

## 3. Domain Tables Specification

### 3.1 Identity, Profiles, Contexts & Privacy

| Table | Key Columns | Purpose & Constraints |
| :--- | :--- | :--- |
| **`Users`** | `id` (UUID PK), `email` (unique, nullable for phone-first), `phoneE164` (unique, nullable), `passwordHash` (nullable if OAuth/OTP), `role` (`LEARNER`, `GUARDIAN`, `AUTHOR`, `REVIEWER`, `ADMIN`), `status` (`ACTIVE`, `SUSPENDED`, `DELETED_PENDING`), `dateOfBirthYear` (int, minimal age check), `createdAt`, `updatedAt`, `deletedAt` | Core account identity. At least one of `email` or `phoneE164` required via DB check constraint. |
| **`LearnerProfiles`** | `id` (UUID PK), `userId` (FK → `Users`), `displayName`, `preferredLanguage` (`en`, `hi`, ...), `activeContextId` (FK → `LearningContexts`, nullable), `dailyGoalMinutes` (int default 15), `streakCount` (int), `createdAt`, `updatedAt` | Learner personalization & active context pointer. |
| **`LearningContexts`** | `id` (UUID PK), `learnerProfileId` (FK → `LearnerProfiles`), `contextType` (`SCHOOL`, `COLLEGE`, `PROFESSIONAL`), `label`, `boardOrUniversity`, `gradeOrSemester`, `streamOrRole`, `preferredLanguage`, `metadataJson` (JSONB), `isDefault` (bool), `createdAt`, `updatedAt` | Stores stage-specific profile attributes. Unique constraint on `(learnerProfileId, contextType, label)`. |
| **`UserConsents`** | `id` (UUID PK), `userId` (FK → `Users`), `consentType` (`TERMS`, `PRIVACY`, `MINOR_GUARDIAN`, `ANALYTICS`, `VOICE_PROCESSING`), `version` (text), `granted` (bool), `guardianContact` (nullable encrypted/hashed ref), `grantedAt`, `revokedAt`, `ipHash` | Auditable consent ledger supporting India DPDP minor-consent compliance. Indexed on `(userId, consentType)`. |

### 3.2 Curriculum, Courses & Pedagogy

| Table | Key Columns | Purpose & Constraints |
| :--- | :--- | :--- |
| **`Subjects`** | `id` (UUID PK), `slug` (unique), `titleI18n` (JSONB `{en, hi}`), `descriptionI18n` (JSONB), `iconKey`, `colorHex`, `supportedContexts` (`LearningContextType[]`), `sortOrder`, `isActive` | Top-level subject taxonomy (Physics, Biology, Circuits, etc.). |
| **`Curricula`** | `id` (UUID PK), `code` (unique e.g. `CBSE_CLASS_10`, `BTECH_ECE_SEM3`), `nameI18n` (JSONB), `contextType`, `regionCode` (`IN`, `GLOBAL`), `authority`, `isActive` | Standardized academic or skill frameworks. |
| **`Courses`** | `id` (UUID PK), `subjectId` (FK → `Subjects`), `slug` (unique), `titleI18n` (JSONB), `summaryI18n` (JSONB), `contextType`, `difficulty` (`BEGINNER`, `INTERMEDIATE`, `ADVANCED`), `requiredTier` (`FREE`, `PLUS`, `PRO`), `status` (`DRAFT`..`PUBLISHED`), `version` (int), `publishedAt` | Structured learning course. Indexed on `(contextType, subjectId, status)`. |
| **`Chapters`** | `id` (UUID PK), `courseId` (FK → `Courses`), `slug`, `titleI18n` (JSONB), `sortOrder`, `estimatedMinutes`, `status` | Ordered course sections. Unique `(courseId, sortOrder)` or `(courseId, slug)`. |
| **`Lessons`** | `id` (UUID PK), `chapterId` (FK → `Chapters`), `slug`, `titleI18n` (JSONB), `primaryModality` (`TEXT_INTERACTIVE`, `THREE_D`, `MARKERLESS_AR`, `SIMULATION`, `AI_GUIDED`), `contentBlocksI18n` (JSONB), `experienceId` (FK → `Experiences`, nullable), `experienceVersion` (int, nullable), `simulationId` (FK → `Simulations`, nullable), `simulationVersion` (int, nullable), `requiredTier`, `status`, `sortOrder`, `version` | Core instructional unit tying pedagogy blocks to optional reusable 3D/AR experiences and simulations. |
| **`LearningObjectives`** | `id` (UUID PK), `lessonId` (FK → `Lessons`), `code`, `statementI18n` (JSONB), `bloomLevel` (`REMEMBER`, `UNDERSTAND`, `APPLY`, `ANALYZE`) | Measurable outcome tied to assessments and AI grounding. |
| **`Skills`** | `id` (UUID PK), `slug` (unique), `subjectId` (FK → `Subjects`), `nameI18n` (JSONB), `contextType` | Granular skill/competency nodes for mastery tracking. |
| **`CurriculumMappings`** | `id` (UUID PK), `curriculumId` (FK → `Curricula`), `courseId` (FK, nullable), `lessonId` (FK, nullable), `objectiveId` (FK, nullable), `externalStandardCode`, `notes` | Maps reusable courses/lessons/objectives to boards/universities/competency standards without duplicating lessons. |
| *Join:* `ObjectiveSkills` | `objectiveId` (FK), `skillId` (FK), `weight` (float) — Composite PK `(objectiveId, skillId)` | Links lesson objectives to mastery skills. |

### 3.3 Reusable 3D, AR & Simulation Engine

| Table | Key Columns | Purpose & Constraints |
| :--- | :--- | :--- |
| **`Experiences`** | `id` (UUID PK), `slug` (unique), `titleI18n` (JSONB), `descriptionI18n` (JSONB), `supportsWeb3d` (bool), `supportsMobile3d` (bool), `supportsMarkerlessAr` (bool), `defaultCameraPreset` (JSONB), `arPlacementConfig` (JSONB: scale, groundOffset, surfaceType), `componentAnnotationsI18n` (JSONB array matching `componentId`s), `status`, `currentVersion` (int) | Reusable 3D/AR experience definition decoupled from courses. |
| **`Assets`** | `id` (UUID PK), `slug` (unique), `assetType` (`MODEL_GLB`, `TEXTURE`, `AUDIO`, `DIAGRAM`, `BUNDLE`), `licenseType`, `attributionText`, `ownerOrg`, `createdBy` (FK → `Users`), `createdAt` | Canonical media/3D asset registry and IP license tracking. |
| **`AssetVersions`** | `id` (UUID PK), `assetId` (FK → `Assets`), `version` (int), `qualityTier` (`LOW`, `MEDIUM`, `HIGH`, `AR_OPTIMIZED`), `storageKey` (text), `cdnUrl` (text), `mimeType`, `compression` (`NONE`, `DRACO`, `KTX2`, `DRACO_KTX2`), `triangleCount` (int), `byteSize` (bigint), `sha256` (char 64), `isLatest` (bool), `createdAt` | Immutable versioned asset binaries for LOD selection and offline integrity verification. Unique `(assetId, version, qualityTier)`. |
| **`ExperienceAssets`** | `id` (UUID PK), `experienceId` (FK → `Experiences`), `assetVersionId` (FK → `AssetVersions`), `role` (`PRIMARY_MODEL`, `FALLBACK_MODEL`, `ENVIRONMENT`, `THUMBNAIL`, `AUDIO_GUIDE`), `manifestConfig` (JSONB) | Connects reusable experiences to pinned asset versions. |
| **`Simulations`** | `id` (UUID PK), `slug` (unique), `domain` (`PHYSICS`, `CHEMISTRY`, `BIOLOGY`, `ENGINEERING`, `CS`), `engineKey` (text — maps to deterministic solver module), `version` (int), `titleI18n` (JSONB), `inputSchema` (JSONB), `outputSchema` (JSONB), `defaultParams` (JSONB), `visualizationConfig` (JSONB), `status` | Deterministic virtual lab definition. Unique `(slug, version)`. |
| **`SimulationSessions`** | `id` (UUID PK), `learnerProfileId` (FK → `LearnerProfiles`), `simulationId` (FK → `Simulations`), `lessonId` (FK → `Lessons`, nullable), `inputParams` (JSONB), `computedOutputs` (JSONB), `observationsJson` (JSONB), `status` (`ACTIVE`, `COMPLETED`), `startedAt`, `updatedAt`, `completedAt` | Preserves learner experiment state and provides verified read-only state to AI Tutor tools. |

### 3.4 Progress, Assessments & Mastery

| Table | Key Columns | Purpose & Constraints |
| :--- | :--- | :--- |
| **`Enrollments`** | `id` (UUID PK), `learnerProfileId` (FK), `courseId` (FK), `contextId` (FK → `LearningContexts`), `enrolledAt`, `lastAccessedAt` | Tracks course enrollment per learner profile. Unique `(learnerProfileId, courseId)`. |
| **`LearningProgress`** | `id` (UUID PK), `learnerProfileId` (FK), `lessonId` (FK), `status` (`NOT_STARTED`, `IN_PROGRESS`, `COMPLETED`), `percentComplete` (float), `lastPositionState` (JSONB — step, camera, layers, simSessionId), `timeSpentSeconds` (int), `completedAt`, `updatedAt` | Preserves exact Experience Player state when leaving/returning. Unique `(learnerProfileId, lessonId)`. |
| **`LearningEvents`** | `id` (UUID PK), `learnerProfileId` (FK), `contextType`, `eventType` (enum/text e.g. `AR_PLANE_DETECTED`, `COMPONENT_SELECTED`, `SIM_RUN`, `FALLBACK_TRIGGERED`), `entityType`, `entityId`, `payloadJson` (JSONB — zero PII), `clientPlatform`, `createdAt` | Privacy-conscious analytics & learning telemetry. Partition-ready by `createdAt`; indexed on `(learnerProfileId, createdAt)` and `(eventType, createdAt)`. |
| **`Assessments`** | `id` (UUID PK), `lessonId` (FK, nullable), `courseId` (FK, nullable), `titleI18n` (JSONB), `assessmentType` (`PRACTICE_QUIZ`, `CHAPTER_TEST`, `COMPETENCY_CHECK`), `passingScorePercent` (int), `timeLimitSeconds` (int, nullable), `status`, `version` | Assessment container tied to lessons or courses. |
| **`Questions`** | `id` (UUID PK), `assessmentId` (FK), `skillId` (FK → `Skills`, nullable), `objectiveId` (FK, nullable), `questionType` (`MCQ`, `MULTI_SELECT`, `NUMERIC_TOLERANCE`, `STEP_ORDER`, `COMPONENT_IDENTIFY`), `promptI18n` (JSONB), `optionsI18n` (JSONB), `answerKeyJson` (JSONB — never sent to client before grading), `explanationI18n` (JSONB), `difficulty`, `sortOrder` | Supports standard quizzes plus 3D component identification and numeric lab checks. |
| **`AssessmentAttempts`** | `id` (UUID PK), `learnerProfileId` (FK), `assessmentId` (FK), `answersJson` (JSONB), `scorePercent` (float), `passed` (bool), `conceptFeedbackJson` (JSONB), `idempotencyKey` (unique), `startedAt`, `submittedAt` | Graded submission history with concept-level diagnostic feedback. |
| **`MasteryRecords`** | `id` (UUID PK), `learnerProfileId` (FK), `skillId` (FK → `Skills`), `masteryScore` (float `0.0..1.0`), `confidenceLevel` (float), `evidenceCount` (int), `lastEvaluatedAt` | Continuously updated mastery model per skill. Unique `(learnerProfileId, skillId)`. |

### 3.5 AI Tutor & RAG

| Table | Key Columns | Purpose & Constraints |
| :--- | :--- | :--- |
| **`AIConversations`** | `id` (UUID PK), `learnerProfileId` (FK), `contextId` (FK → `LearningContexts`), `lessonId` (FK, nullable), `experienceId` (FK, nullable), `simulationSessionId` (FK, nullable), `language` (`en`, `hi`, ...), `title`, `createdAt`, `updatedAt` | Contextual AI conversation thread anchored to learning state. Indexed on `(learnerProfileId, updatedAt DESC)`. |
| **`AIMessages`** | `id` (UUID PK), `conversationId` (FK → `AIConversations`), `role` (`USER`, `ASSISTANT`, `TOOL`), `modality` (`TEXT`, `VOICE_TRANSCRIPT`, `IMAGE_QUERY`), `content` (text), `imageStorageKey` (nullable), `selectedComponentId` (nullable), `toolCallsJson` (JSONB), `citationsJson` (JSONB), `modelId` (text), `promptTokens` (int), `completionTokens` (int), `safetyFlagsJson` (JSONB), `latencyMs` (int), `createdAt` | Complete message audit, tool trace, references, and per-message AI cost accounting. |
| **`AIRetrievalChunks`** | `id` (UUID PK), `sourceType` (`LESSON`, `EXPERIENCE_COMPONENT`, `SIMULATION_GUIDE`, `GLOSSARY`), `sourceId` (UUID), `subjectId` (FK → `Subjects`), `contextType` (nullable), `language` (`en`, `hi`), `approvedVersion` (int), `chunkText` (text), `metadataJson` (JSONB), `embedding` (`vector(1536)` — configurable), `isActive` (bool), `createdAt` | Grounded RAG index populated **only** from approved content. HNSW index on `embedding` (`vector_cosine_ops`) + B-tree indexes on `(language, subjectId, isActive)`. |

### 3.6 Editorial Workflow, Monetization & Notifications

| Table | Key Columns | Purpose & Constraints |
| :--- | :--- | :--- |
| **`ContentReviews`** | `id` (UUID PK), `entityType` (`COURSE`, `LESSON`, `EXPERIENCE`, `SIMULATION`, `ASSET`), `entityId` (UUID), `targetVersion` (int), `reviewerId` (FK → `Users`), `reviewStage` (`PEDAGOGICAL`, `SUBJECT_EXPERT`, `ACCESSIBILITY_DEVICE`, `TRANSLATION`), `decision` (`APPROVED`, `CHANGES_REQUESTED`, `REJECTED`), `comments` (text), `checklistJson` (JSONB), `createdAt` | Enforces content pipeline review gates before `PUBLISHED` status transition. |
| **`Plans`** | `id` (UUID PK), `code` (unique e.g. `FREE`, `PLUS_MONTHLY`, `PRO_MONTHLY`), `tier` (`FREE`, `PLUS`, `PRO`), `nameI18n` (JSONB), `priceInrPaise` (int), `billingPeriod` (`NONE`, `MONTHLY`, `ANNUAL`), `entitlementsJson` (JSONB — AI daily limit, offline cap, labs access), `storeProductIds` (JSONB `{googlePlay, appleAppStore}`), `isActive` | Server-authoritative plan & quota definitions. |
| **`Subscriptions`** | `id` (UUID PK), `userId` (FK → `Users`), `planId` (FK → `Plans`), `provider` (`NONE`, `GOOGLE_PLAY`, `APPLE_IAP`, `WEB_GATEWAY`), `externalSubscriptionId` (nullable), `status` (`ACTIVE`, `GRACE_PERIOD`, `EXPIRED`, `CANCELLED`), `currentPeriodStart`, `currentPeriodEnd`, `autoRenew` (bool), `updatedAt` | Active subscription ledger checked by backend Entitlement Guard. Indexed on `(userId, status)`. |
| **`Purchases`** | `id` (UUID PK), `userId` (FK → `Users`), `subscriptionId` (FK, nullable), `planId` (FK), `provider`, `providerTransactionId` (unique per provider), `amountPaise` (int), `currency` (`INR`, `USD`), `status` (`PENDING`, `VERIFIED`, `FAILED`, `REFUNDED`), `rawVerificationPayload` (JSONB), `idempotencyKey` (unique), `createdAt` | Immutable server-verified payment audit trail. |
| **`Notifications`** | `id` (UUID PK), `userId` (FK → `Users`), `channel` (`IN_APP`, `PUSH`, `EMAIL`), `category` (`LEARNING_REMINDER`, `STREAK`, `REVIEW_STATUS`, `BILLING`), `titleI18n` (JSONB), `bodyI18n` (JSONB), `deepLink` (text), `readAt` (nullable), `sentAt`, `createdAt` | Cross-channel notification record. Indexed on `(userId, readAt, createdAt DESC)`. |

---

## 4. Key Indexing, Migration & Data Governance Rules

1. **Vector Dimension Locking:** Pick embedding model dimension before Sprint 5 (`1536` or `768`) and track `embeddingModel` in `AIRetrievalChunks.metadataJson` so re-embedding migrations can run zero-downtime via a staging column or table swap.
2. **Deletion & Retention (DPDP Compliance):** Account deletion anonymizes PII (`Users.email`, `Users.phoneE164`, `LearnerProfiles.displayName`), deletes raw uploaded doubt images (`imageStorageKey`), and retains financial `Purchases` only where legally mandated for tax/accounting without user-identifying metadata where possible.
3. **Strict Relational Integrity:** Never allow deleting an `AssetVersion` or `Simulation` currently referenced by a `PUBLISHED` `Lesson` or `Experience` (`ON DELETE RESTRICT`).
4. **Prisma + Raw SQL Pattern:** Manage standard tables/FKs via Prisma schema; manage `CREATE EXTENSION vector`, `vector(N)` columns, and `CREATE INDEX ... USING hnsw` inside versioned Prisma SQL migration files.
