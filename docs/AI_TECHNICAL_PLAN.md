# SIMEX AI — AI Architecture & Guardrails Plan

> **Status:** Draft v1.0 (Planning Phase)  
> **Orchestration Layer:** NestJS AI Module (`apps/api/src/modules/ai`)  
> **Core Principle:** Context-aware, curriculum-grounded, bilingual (`en` + `hi`), provider-independent, age-safe, and strictly subordinate to deterministic science in Virtual Labs.

---

## 1. System Architecture

```mermaid
flowchart LR
    Client["Web / Mobile Client"] -->|SSE / WS| API["NestJS AI Orchestrator"]
    API --> AuthQuota["Auth + Entitlement + Redis Quota Guard"]
    AuthQuota --> SafetyIn["Input Safety & PII Redaction"]
    SafetyIn --> Context["Server Context Builder\n(Lesson, Object, SimState, Level, Lang)"]
    Context --> RAG["pgvector Hybrid Retrieval\n(APPROVED content only)"]
    Context --> Tools["Restricted Server Tool Executor"]
    Tools --> SimDB["Read-Only SimulationSession / Content DB"]
    RAG --> Gateway["Provider-Independent LLM Gateway"]
    Gateway --> Models["Primary / Fast / Reasoning / Vision / Voice Providers"]
    Models --> SafetyOut["Output & Grounding Verifier"]
    SafetyOut -->|Stream tokens + citations| Client
    SafetyOut --> Ledger["AIMessages Token & Cost Ledger"]
```

---

## 2. Provider-Independent LLM Gateway

Never couple NestJS business logic directly to a single vendor SDK. Define a clean internal interface (`LlmGatewayPort`):
- `streamChat(request: NormalizedChatRequest): AsyncIterable<LlmStreamEvent>`
- `generateStructured<T>(request, zodSchema): Promise<T>`
- `embedTexts(texts: string[]): Promise<number[][]>`
- `analyzeImage(request: NormalizedVisionRequest): AsyncIterable<LlmStreamEvent>`
- `transcribeAudio(...)` / `synthesizeSpeech(...)`

### Model Routing Tiers (Cost & Latency Control)
- **Fast / Tier-1 Model:** Quick factual follow-ups, component definitions, Hindi/English conversational nudges.
- **Reasoning / Tier-2 Model:** Multi-step derivations, college-level numerical explanations, concept diagnostics, Studio draft assistance.
- **Vision Model:** Image-based doubt solving (handwritten math, textbook diagrams) with strict topic filtering.

> **Cost & Privacy Requirement:** Providers must be configured with zero-data-retention / no-training API agreements before launch, and every message logs `modelId`, `promptTokens`, `completionTokens`, and `latencyMs` in `AIMessages` to track **AI cost per active learner**.

---

## 3. Contextual Awareness & Server-Side Tool Calling

The AI Tutor never relies on the client pasting hidden system context. Instead, the client sends `{ conversationId, messageText, selectedComponentId?, activeStepId? }` and the server constructs the authoritative context via restricted internal tools:

| Server Tool | Backing Source | Rules & Boundaries |
| :--- | :--- | :--- |
| `get_lesson_context` | `Lessons`, `LearningObjectives`, `LearningContexts` | Returns active lesson summary, learning objectives, learner grade/degree/role, and language (`en`/`hi`). Enforces user enrollment/tier access. |
| `get_selected_object` | `Experiences` (`componentAnnotationsI18n`) | Looks up canonical bilingual metadata, function, and common misconceptions for `selectedComponentId` (works identically whether clicked in Web 3D, Mobile 3D, or Unity AR). |
| `get_experiment_state` | `SimulationSessions` | Returns **read-only** validated inputs, deterministic `computedOutputs`, and active observation prompt. **AI cannot mutate or execute arbitrary simulation formulas.** |
| `get_related_content` | `AIRetrievalChunks` (`pgvector`) | Queries approved chunks filtered by `subjectId`, `contextType`, `language`, and `isActive = true`. |
| `create_practice_questions` | Structured JSON generator (`@simex/validation`) | Generates 1–3 formative practice checks tailored to the learner's current misconception; **explicitly labeled `AI-Generated Practice`** and never alters official graded `Assessments` mastery without validated answers. |

---

## 4. Grounded RAG Pipeline (`PostgreSQL + pgvector`)

### 4.1 Ingestion (Triggered Only on `PUBLISHED` Status)
1. When `SIMEX AI Studio` publishes or updates a `Lesson`, `Experience`, or `Simulation` guide, a BullMQ job extracts clean instructional text, component annotations, simulation guides, and Hindi/English glossary entries.
2. Text is split into semantic chunks (`~300–500` tokens with overlap), tagged with `{ sourceType, sourceId, subjectId, contextType, language, approvedVersion }`, embedded, and atomically swapped in `AIRetrievalChunks` (`isActive = true` for new version, `false` for old version).

### 4.2 Retrieval & Citations
- Perform pre-filtered vector cosine search (`WHERE is_active = true AND language = $lang AND (subject_id = $subjectId OR ...)`), boosting exact `experienceId` or `lessonId` matches.
- Return top `k` (`4–6`) chunks with minimum similarity threshold.
- Prompt instructs the model to **cite source titles cleanly** (e.g., `[Lesson: Cardiac Cycle]`, `[3D Model: Left Ventricle]`) and explicitly admit when a question falls outside verified material or requires external verification.

---

## 5. Deterministic Simulation Boundary (Non-Negotiable Rule)

```text
WRONG: Learner asks "What is current if V=12V, R=4Ω?" -> LLM guesses or solves Ohm's law directly.
RIGHT: Simulation Engine computes I = 3.00 A in SimulationSession -> AI calls get_experiment_state()
       -> AI explains: "Since V = 12V and R = 4Ω in your active circuit, the lab measured I = 3.0A because..."
```

- If a learner asks to "change voltage to 24V", the AI instructs the learner which slider/control to adjust in the Virtual Lab (or offers a validated UI preset trigger that still routes through the deterministic engine), **never** inventing fake output measurements.

---

## 6. Voice & Image Doubt Solving

### 6.1 Voice Tutor
- **Pipeline:** Push-to-talk or live turn detection → compressed audio (`opus`/`webm`) → ASR tuned for **Indian English and Hindi (Hinglish code-switching awareness)** → AI Orchestrator → concise spoken-style response (`<= 3 sentences` per turn unless asked for depth) → streaming TTS.
- **Resilience:** Always show synchronized live transcript so learners in noisy rooms or on slow networks can read immediately.

### 6.2 Image Question
- **Safety Pipeline:**
  1. Client compresses image (`max 1600px`, JPEG/WebP).
  2. Server validates MIME/magic bytes (`<= 4MB`), strips EXIF/GPS metadata immediately, runs image safety moderation before passing to Vision LLM.
  3. Vision prompt scopes strictly to academic diagrams, handwritten equations, or textbook questions—rejecting non-educational/unsafe content or photos containing identifiable faces/minors with a gentle privacy reminder.

---

## 7. Age-Appropriate Safety, Security & Evaluation

1. **Prompt Injection Defense:** Treat all user messages, voice transcripts, and OCR text inside images as untrusted data wrapped in strict delimiters; tool definitions never accept raw SQL, user IDs, or arbitrary URLs.
2. **Age-Adaptive Guardrails:** When `activeContext.contextType === 'SCHOOL'`, enforce strict minor-safe system policies (no mature/harmful topics, encouraging Socratic coaching rather than handing out direct homework copy-paste answers without explanation, zero unsafe chemical/physical DIY instructions).
3. **Evaluation Harness (CI & Pre-Release):** Maintain a versioned golden dataset (`en` + `hi` across School/College/Pro) testing:
   - Grounding faithfulness (no hallucinated references)
   - Simulation output fidelity (matches `SimulationSession` numbers 100%)
   - Hindi Devanagari clarity & respectful tone
   - Adversarial prompt injection & minor-safety refusals
