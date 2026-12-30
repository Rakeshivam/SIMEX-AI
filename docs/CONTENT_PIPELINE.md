# SIMEX AI — Content Pipeline & Studio CMS Plan

> **Status:** Draft v1.0 (Planning Phase)  
> **Goal:** Build a repeatable, scalable, subject-expert-verified content factory (`SIMEX AI Studio`) and reusable asset architecture (`@simex/content-schema`)—not a one-off pile of fragile files.

---

## 1. 9-Stage Content Production Pipeline

```mermaid
flowchart LR
    S1["1. Research"] --> S2["2. Instructional Design\n& Modality Fit"]
    S2 --> S3["3. Learning Objectives\n& Skill Tags"]
    S3 --> S4["4. 3D Asset Production\n(Blender -> GLB)"]
    S3 --> S5["5. Deterministic Sim\nModule"]
    S4 --> S6["6. AI Knowledge &\nBilingual Prep"]
    S5 --> S6
    S6 --> S7["7. Subject Expert\nReview (SME)"]
    S7 --> S8["8. Low-End Device &\nA11y QA"]
    S8 --> S9["9. Versioned Publish\n& RAG Index"]
```

### Stage-by-Stage Standards
1. **Research:** Map concepts to target syllabi (NCERT/CBSE/ICSE/State, university streams, or industry SOPs). Author original explanations—never copy copyrighted textbook prose or unlicensed diagrams.
2. **Instructional Design & Modality Selection:** Choose the minimal, highest-impact format per objective:
   - Abstract theory / steps → Interactive Lesson + AI-Guided Q&A
   - Spatial structure / anatomy / equipment → Interactive 3D + Optional Markerless AR
   - Cause-and-effect variables / formulas → Deterministic Virtual Lab
3. **Learning Objectives & Skills:** Define measurable Bloom-level objectives (`LearningObjectives`) linked to `Skills` for mastery analytics.
4. **3D Asset Creation / Licensing & Optimization:**
   - Author in **Blender** or source properly licensed assets (`Assets.licenseType`, `attributionText` tracked in Studio).
   - Export clean `.glb` (`glTF 2.0`) with deterministic node names matching `componentId`s in `experience.manifest.json`.
   - **Device Budgets (Wave 1 Targets):**
     - `LOW` / Mobile Fallback Tier: `<= 25k–35k` triangles, `512px–1024px` KTX2 textures, `< 2.5 MB` target
     - `MEDIUM` / Default Mobile & Web: `<= 60k–80k` triangles, `1024px` KTX2 + Draco, `< 5 MB` target
     - `HIGH` / Desktop Web: `<= 150k` triangles, `2048px` KTX2 + Draco, `< 10 MB` target
   - Scale & pivot check: `1 Blender unit = 1 meter`, bottom-center origin `(0, 0, 0)` for clean AR plane placement.
5. **Deterministic Simulation Development:** Pure TypeScript solver in `packages/simulations` (or module registry) with typed Zod input bounds, deterministic mathematical solver, unit tests against textbook reference cases, and declarative visualization bindings.
6. **AI Knowledge Preparation:** Author canonical bilingual (`en` + `hi`) component annotations, common learner misconceptions, glossary entries, and curated explanation notes. AI may assist with initial translation or draft phrasing (`aiAssisted: true`), but **never skips human SME verification**.
7. **Subject Expert (SME) Review:** Mandatory gate inside `SIMEX AI Studio` (`ContentReviews` record required for Pedagogical accuracy, Subject Expert sign-off, and Translation quality).
8. **Device & Accessibility Testing:** Verify FPS (`>= 30 FPS` on target mid/low Android), offline bundle checksum download, AR placement/tracking (if AR-enabled), screen-reader component tree navigation, and Hindi Devanagari typography fit.
9. **Versioned Publishing:** Lock immutable `AssetVersion` + `Simulation` version, promote `Lesson`/`Experience` to `PUBLISHED`, and enqueue BullMQ job to refresh `AIRetrievalChunks` in `pgvector`.

---

## 2. SIMEX AI Studio (`apps/studio`) Feature Scope

`SIMEX AI Studio` is an internal Next.js web application connected directly to `/v1/studio/*` with strict RBAC (`AUTHOR`, `REVIEWER`, `ADMIN`):

| Workspace Area | Capabilities |
| :--- | :--- |
| **Taxonomy & Curriculum** | Manage `Subjects`, `Curricula`, `Courses`, `Chapters`, `Lessons`, and multi-stage `CurriculumMappings` |
| **Experience & 3D Inspector** | Upload `.glb` files (pre-signed S3), run automated mesh/size/node validation, click 3D parts directly in R3F viewport to bind `componentId`, configure layers, animations, camera presets, and AR scale |
| **Simulation Registry** | Link versioned deterministic simulation engines, inspect input/output Zod schemas, test boundary values live |
| **Bilingual Localization** | Side-by-side `English` ↔ `Hindi (Devanagari)` authoring for lessons, annotations, quizzes, and glossaries with missing-translation blockers |
| **AI Context & RAG Preview** | Inspect exact chunks that will enter `AIRetrievalChunks` upon publish and test RAG grounding before releasing to learners |
| **Review & Publishing Gate** | Diff viewer, structured SME checklist (`PEDAGOGICAL`, `SUBJECT_EXPERT`, `TRANSLATION`, `DEVICE_QA`), version rollback, and audit log |

---

## 3. Pilot Content Wave 1 Catalog (20–30 Polished Experiences)

Reusable asset strategy: **one high-craft core asset or deterministic simulation powers both Class 8–10 CBSE/NCERT Science/Math (Primary) and 1st-Year Engineering Physics / Basic Engineering (Secondary)** via distinct `Lessons` and `CurriculumMappings`. Professional-context modules are deferred to **Wave 2+**.

| # | Experience / Lab | Primary Formats | Wave 1 Context Mapping |
| :--- | :--- | :--- | :--- |
| 1 | Human Heart & Cardiac Cycle | 3D + AR + Anim + AI | School (CBSE Class 10 Life Processes) |
| 2 | Plant & Animal Cell Organelles | 3D + AR + AI | School (CBSE Class 8/9 Bio) |
| 3 | Human Respiratory System & Gas Exchange | 3D + AR + Anim + AI | School (CBSE Class 10 Bio) |
| 4 | Human Brain / Neuron & Reflex Arc | 3D + Anim + AI | School (CBSE Class 10 Control & Coordination) |
| 5 | DNA Double Helix & Heredity Intro | 3D + AR + AI | School (CBSE Class 10) |
| 6 | Atomic Structure (Bohr Shells & Isotopes) | 3D + Anim + AI | School (CBSE Class 9/10 Chem) |
| 7 | Chemical Bonding & 3D Molecular Geometry | 3D + AR + AI | School (CBSE Class 10 Carbon Compounds) |
| 8 | Acids, Bases, Salts & pH Titration Lab | Deterministic Lab + AI | School (CBSE Class 10 Chem) |
| 9 | Metals, Reactivity & Electrolysis Cell | 3D + Deterministic Lab + AI | School (CBSE Class 10 Chem) |
| 10 | DC Circuits, Ohm's Law & Series/Parallel | Deterministic Lab + 3D + AI | **Reusable:** School (Class 10) + College (1st-Yr Eng) |
| 11 | Magnetic Effects, Solenoid & Electric Motor | 3D + AR + Anim + AI | **Reusable:** School (Class 10) + College (1st-Yr Eng) |
| 12 | Electromagnetic Induction & Transformer | 3D + Anim + Lab + AI | **Reusable:** School (Class 10) + College (1st-Yr Eng) |
| 13 | Ray Optics: Lenses, Mirrors & Prism Dispersion | Deterministic Lab + 3D + AI | **Reusable:** School (Class 8/10) + College (1st-Yr Eng Optics) |
| 14 | Wave Optics: Interference & Diffraction | Deterministic Lab + 3D + AI | College (1st-Yr Engineering Physics) |
| 15 | Force, Friction & Newton's Laws Lab | Deterministic Lab + AI | School (CBSE Class 8/9 Physics) |
| 16 | Gravitation, Free Fall & Projectile Motion | Deterministic Lab + 3D + AI | **Reusable:** School (Class 9) + College (1st-Yr Eng Mechanics) |
| 17 | Solar System & Kepler Orbits | 3D + AR + AI | School (Class 8) + College Mechanics tie-in |
| 18 | Sound Waves, Frequency & Resonance | Deterministic Lab + AI | School (CBSE Class 8/9) + College Waves |
| 19 | 3D Mensuration: Cone, Cylinder, Sphere & Frustum | Interactive 3D + AI | School (CBSE Class 8–10 Math) |
| 20 | Coordinate Geometry & 3D Planes | Interactive 3D + AI | School (CBSE Class 9–10 Math) + College Eng Math bridge |
| 21 | Trigonometry: Heights, Distances & Unit Circle | Interactive Visual Lab + AI | School (CBSE Class 10 Math) |
| 22 | Quadratics, Linear Graphs & Identities Explorer | Deterministic Lab + AI | School (CBSE Class 8–10 Math) |
| 23 | Gear Trains, Torque & Mechanical Advantage | 3D + AR + Deterministic Lab + AI | College (1st-Yr Basic Mech Eng) + School Force enrichment |
| 24 | Vernier Calliper & Screw Gauge Virtual Lab | Interactive 3D + Deterministic Lab + AI | College (1st-Yr Physics Lab) |
| 25 | Digital Logic Gates & Binary Electronics | Deterministic Lab + AI | College (1st-Yr Basic Electrical/ECE) |
| 26–28 | *Wave 1 Buffer Slots* (e.g., AC/RLC Resonance, Human Eye & Refraction Defects, Friction/Inclined Plane Vector Lab) | Mixed Modalities | Class 8–10 + 1st-Yr Engineering |

*Wave 2+ Expansion:* Professional equipment SOPs, industrial safety simulations, Class 11–12 / JEE / NEET tracks, and multi-semester College tracks will onboard cleanly using the same `@simex/content-schema` pipeline without refactoring core architecture.
