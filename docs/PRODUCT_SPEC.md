# SIMEX AI — Product Specification

> **Status:** Draft v1.0 (Planning Phase — Pending Founder Review)  
> **Brand Name:** SIMEX AI *(Official Final Product & Brand Name)*  
> **Tagline:** *Learn anything. Experience everything.*  
> **Primary Launch Market:** India first (English & Hindi), architected for global scale  
> **Target Platforms:** Android, iOS, Web (Learner App) + Web (Internal Studio CMS)  
> **Initial Business Model:** B2C (Individual Learners); B2B Institutional Licensing post-B2C validation

---

## 1. Vision & Strategic Positioning

SIMEX AI is a unified, AI-powered immersive learning platform serving **School students**, **College students**, and **Working Professionals** inside a **single application and single user account**. Instead of fragmenting learners across separate apps or generic video marketplaces, SIMEX AI adapts its curriculum, tone, visual fidelity, simulations, and AI mentorship to the learner's active **Learning Context**.

### Core Value Proposition
1. **Adaptive Cross-Stage Identity:** One user account seamlessly switches between `School`, `College`, and `Professional` learning contexts without losing unified progress history or needing duplicate logins.
2. **Right Modality for Every Concept:** Every learning objective uses the most effective medium—AI dialogue, structured interactive lesson, Web/Mobile 3D exploration, markerless Augmented Reality, or deterministic virtual simulation—rather than forcing AR where 2D/3D or simulation teaches better.
3. **Context-Grounded AI Tutor:** Unlike generic chatbots, the SIMEX AI Tutor inspects the learner's active lesson, selected 3D mesh/component, real-time simulation parameters/outputs, academic level, and chosen language (`en` / `hi`), grounding explanations in subject-expert-reviewed material.
4. **Deterministic Scientific Integrity:** Virtual experiments run verified domain-specific calculations. AI interprets and explains observed outcomes to the learner, and never fabricates or overrides scientific outputs.
5. **India-First Accessibility & Low-End Resilience:** Designed for mid-to-low-tier Android devices, variable mobile connectivity (offline downloads for selected modules), bilingual UI/content (English and Hindi/Devanagari at launch), and graceful interactive 3D fallbacks whenever markerless AR hardware or permissions are unavailable.

---

## 2. Core Product Modules

| Module | Purpose | Surfaces |
| :--- | :--- | :--- |
| **SIMEX AI Learn** | Structured curricula, courses, chapters, lessons, quizzes, mastery tracking, and concept-level feedback | Mobile & Web |
| **SIMEX AI Explore** | Interactive 3D component inspection, layer visibility, exploded/animated views, and markerless AR spatial placement | Mobile (3D + AR) & Web (3D) |
| **SIMEX AI Lab** | Deterministic, interactive virtual experiments across Physics, Chemistry, Biology, and Engineering/Skills | Mobile & Web |
| **SIMEX AI Tutor** | Context-aware AI assistant supporting text chat, voice Q&A, image-based doubt solving, and grounded citations | Mobile & Web |
| **SIMEX AI Studio** | Separate internal web CMS for curriculum authors, 3D annotators, simulation publishers, translators, SME reviewers, and admins | Dedicated Internal Web App |

---

## 3. Core Learning Loop

Every SIMEX AI module reinforces a five-stage mastery loop:

```
Discover ──▶ Understand ──▶ Experience ──▶ Practise ──▶ Master
```

1. **Discover:** Surface relevant topics via Home recommendations, Search, Explore, or AI prompts aligned to the active Learning Context.
2. **Understand:** Bite-sized bilingual lessons introducing concepts, visual diagrams, and learning objectives.
3. **Experience:** Manipulate the 3D model, inspect it at real-world scale via markerless AR, or tune variables inside a deterministic simulation while asking the contextual AI Tutor questions.
4. **Practise:** Guided experiment tasks, interactive checkpoints, and adaptive practice questions generated within verified curriculum bounds.
5. **Master:** Graded concept assessments, weak-area diagnostics, mastery scores, achievements, and next-step recommendations.

---

## 4. Target Segments & Wave 1 Rollout Strategy

> **Platform vs. Content Rule:** SIMEX AI supports `School`, `College`, and `Professional` learning contexts at the architecture, database schema, and UX level from Day 1. However, **content creation launches in disciplined waves** so the pilot delivers 20–30 exceptional experiences rather than spreading thin across all syllabi.

### 4.1 Wave 1 Primary Launch Audience — School Students (Classes 8–10)
- **Curriculum & Subjects:** CBSE / NCERT initially — **Science (Physics, Chemistry, Biology)** and **Mathematics**.
- **Onboarding:** Select `School` context → Class (`8`, `9`, or `10`), Board (`CBSE/NCERT`), Language (`English` or `Hindi`), Daily Goal.
- **Core Journey:** Browse subject/chapter → read interactive lesson → rotate/inspect 3D or markerless AR object (e.g., Human Heart) → tap component and ask AI *"What does the left ventricle do?"* → view animation or run deterministic virtual experiment → take concept quiz → receive concept-level remediation.
- **Safety & Privacy:** Minor-appropriate tone, strict content safety filters, verifiable age/guardian consent flows aligned with Indian DPDP Act 2023.

### 4.2 Wave 1 Secondary Pilot — College Students (1st-Year Engineering)
- **Scope:** Smaller secondary pilot focusing on **First-Year Engineering Physics** and **Basic Engineering Concepts** (electricity, circuits, mechanics, optics, engineering components, and deterministic simulations).
- **Onboarding:** Select `College` context → Stream (`B.Tech / Engineering — Year 1`), Core Modules, Language.
- **Core Journey:** Open technical module → inspect precision engineering/physics 3D assembly → launch deterministic simulation (e.g., DC/RLC Circuit or Ray Optics) → tune variables → observe validated numeric outputs & plots → request deep conceptual/mathematical explanation from AI Tutor → complete diagnostic report.

### 4.3 Future Content Wave (Wave 2+) — Professionals
- **Architecture Status:** Fully supported in `LearningContexts`, `Curricula`, `Skills`, `Assessments`, and `SIMEX AI Studio` from Day 1.
- **Content Rollout:** Industry/role-based equipment procedures and workplace safety scenarios will launch in **Wave 2+** after Wave 1 School & College pilot validation. Until Wave 2 publishes, selecting `Professional` shows an early-access/waitlist state without dead ends.

---

## 5. Information Architecture & Screen Inventory

### 5.1 Mobile Primary Navigation (5-Tab Shell)
1. **Home** — Personalized greeting, search bar, daily learning goal progress, *Continue Learning* card, quick AI Tutor entry, subject shortcuts, featured immersive experiences, context-adaptive recommendations, recent activity.
2. **Explore** — Subject & modality catalog (3D / AR / Mixed), trending models, compatibility-filtered AR showcases.
3. **AI Tutor** — Dedicated AI chat, voice tutor mode, image question capture, recent contextual threads tied to lessons/models.
4. **Labs** — Filterable directory of deterministic virtual experiments by discipline (Physics, Chemistry, Biology, Engineering).
5. **Profile** — Active Learning Context switcher (`School` / `College` / `Professional`), education profile, progress & mastery, achievements, offline downloads, subscription management, privacy & settings.

### 5.2 Complete Required Learner Screen Inventory (34 Screens)

| Category | Screens |
| :--- | :--- |
| **Onboarding & Auth** | 1. Splash, 2. Welcome, 3. Authentication, 4. Learner Context Selection, 5. Education Profile, 6. Learning Goals, 7. Language Selection |
| **System & Permissions** | 8. Permission Flows (Camera/Mic/Storage/Notifications), 9. AR Device Compatibility Check |
| **Core Discovery** | 10. Home, 11. Explore, 12. Search, 13. Subject Directory |
| **Curriculum & Lessons** | 14. Course Details, 15. Chapter List, 16. Lesson Overview, 17. Lesson Player |
| **3D & Markerless AR** | 18. Interactive 3D Viewer, 19. Markerless AR Introduction, 20. Surface Detection, 21. Object Placement, 22. AR Exploration |
| **AI Tutor** | 23. AI Chat, 24. Voice Tutor, 25. Image Question |
| **Virtual Labs & Assessment** | 26. Virtual Lab Runner, 27. Quiz Player, 28. Assessment Result |
| **Retention & Account** | 29. Progress Analytics, 30. Achievements, 31. Downloads (Offline), 32. Subscription & Billing, 33. Profile, 34. Privacy & Settings |

---

## 6. Experience Player Functional Requirements

The **Experience Player** is the signature unified workspace across Web and Mobile (with AR handoff on Mobile):
- **Header:** Lesson/experience title, active context badge, offline/save toggle, exit with automatic state persistence.
- **Main Canvas:** Interactive 3D viewport (Three.js/R3F on Web; lightweight 3D on Mobile; Unity AR Foundation when entering Markerless AR).
- **Controls:** Rotate, zoom, pan, reset camera, layer visibility toggles, animation play/pause/scrub, component selection with floating pins + accessible semantic list.
- **Action Dock:** `Explain` (AI contextual query on selected part), `Experiment` (jump into linked simulation), `Quiz` (practice/verify understanding).
- **Contextual AI Side/Bottom Panel:** Collapsible panel pre-loaded with the active lesson, selected `componentId`, and current simulation state.
- **State Continuity:** Resuming a lesson restores last active step, camera/layer preset, simulation inputs, and AI conversation thread.

---

## 7. Pilot Content Strategy (Wave 1: 20–30 Polished Experiences)

SIMEX AI will **not** ship hundreds of low-quality models. Wave 1 targets **20–30 deeply verified experiences** optimized for **asset reuse** across **CBSE/NCERT Class 8–10 (Primary)** and **1st-Year Engineering Physics & Basic Engineering (Secondary)**:

| Domain | Wave 1 Pilot Experiences | Primary Context | Reusable Formats |
| :--- | :--- | :--- | :--- |
| **Biology (Class 8–10)** | Human Heart & Cardiac Cycle, Animal vs. Plant Cell, Microorganisms / Cell Organelles, Human Respiratory System, DNA Double Helix *(bridge intro)* | School (Classes 8–10) | 3D + Markerless AR + Animations + AI |
| **Physics (Class 8–10 & 1st-Yr Eng)** | Electricity & DC Circuits (Ohm's Law / Series-Parallel), Magnetic Effects & Electric Motor Cutaway, Ray Optics (Lenses, Mirrors & Prisms), Gravitation & Projectile/Orbital Motion, AC/RLC & Transformer Principles | School (Classes 8–10) + College (1st-Yr Eng Physics) | Deterministic Lab + 3D + AR + AI |
| **Chemistry (Class 8–10)** | Atomic Structure & Bohr/Orbital Models, 3D Molecular Geometry & Chemical Bonding, Acids/Bases & pH Titration Lab, Carbon Compounds (Allotropes/Hydrocarbons) | School (Classes 8–10) | 3D + Deterministic Lab + AI |
| **Mathematics (Class 8–10)** | 3D Mensuration & Surface Area/Volume Solids, Coordinate Geometry (2D/3D Planes), Algebraic Identities & Quadratics Visual Explorer, Trigonometry Heights & Distances | School (Classes 8–10) | Interactive 3D + Visual Lab + AI |
| **Basic Engineering (1st-Yr College)** | Gear Trains, Torque & Mechanical Advantage; Truss/Beam Stress Basics; Logic Gates & Binary Electronics; Screw Gauge / Vernier Calliper Virtual Measurement | College (1st-Yr Eng) + School enrichment | 3D + Deterministic Lab + AR + AI |

*Note: Professional learning modules (equipment SOPs & safety simulations) remain structurally supported and will enter content production in Wave 2+.*

---

## 8. Monetization Hypotheses & Billing Rules

> **Assumption Warning:** The pricing tiers below are **unvalidated B2C hypotheses** to test during beta/pilot and must not be treated as finalized unit economics until AI token and CDN asset delivery costs per active learner are measured.

| Tier | Proposed Price (Hypothesis) | Access Scope |
| :--- | :--- | :--- |
| **Free** | `₹0` | Selected Wave 1 lessons/3D models, limited daily AI Tutor queries, 3D fallback, basic progress |
| **Plus** | `₹149 / month` | Expanded course/experience library, higher AI Tutor quota, voice/image questions, offline downloads |
| **Pro** | `₹299 / month` | Full library across contexts, advanced simulations, unlimited/priority AI within fair-use guardrails, detailed mastery reports |

**Billing & Compliance Principles:**
- Annual plans and B2B institutional licensing will follow B2C validation.
- **Zero client trust:** All subscription checks and usage quotas are validated server-side.
- Respect platform store policies (Google Play Billing on Android, Apple IAP / StoreKit 2 on iOS, and compliant Web checkout).

---

## 9. Competitive Positioning & Verification Guardrail

Adjacent and existing market benchmarks include **TutAR / Infusory**, **PhonicVR**, **Scholarlab**, **ScrollAR4U**, **Labster**, **Merge EDU**, and **Nearpod**.

- **Do NOT claim** that SIMEX AI is the "first AR education platform" or that it has "no competitors."
- **Differentiation Thesis:** Unified cross-stage account (`School → College → Professional`), tight linkage between active 3D component/simulation state and context-aware bilingual AI, deterministic simulations instead of scripted animations alone, and concept mastery analytics.
- **Verification Gate:** All competitor pricing, feature comparisons, and market claims must be independently researched and documented with primary sources before any investor deck or public marketing release.

---

## 10. Non-Functional Requirements & Guardrails

- **Performance:** Target `< 3s` initial interactive load on 4G for Web 3D pilot models; smooth `30+ FPS` on mid/low-end Android devices via LODs, Draco mesh compression, and KTX2 textures.
- **Privacy & Child Safety:** Minimal PII collection, encrypted transit/storage, zero raw camera frame uploads for AR, explicit guardian/minor consent workflow (`UserConsents`), no third-party ad trackers.
- **Accessibility:** WCAG AA contrast, `44x44pt` / `48x48dp` minimum touch targets, Devanagari typography legibility, screen-reader-accessible component tree mirroring 3D scene nodes.
- **Reliability:** Graceful offline fallback for downloaded bundles; non-blocking 3D fallback whenever AR tracking fails or hardware is unsupported.
