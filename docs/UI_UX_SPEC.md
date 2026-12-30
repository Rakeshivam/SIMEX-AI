# SIMEX AI — UI/UX & Design System Specification

> **Status:** Draft v1.0 (Planning Phase)  
> **Brand:** SIMEX AI (*"Learn anything. Experience everything."*)  
> **Aesthetic Direction:** Premium, intelligent, curious, trustworthy, minimal, and immersive. Avoid generic chatbot clones and cluttered video-course marketplaces; elevate spatial clarity, calm visual hierarchy, and effortless transition from reading → 3D/AR → simulation → AI mentoring.

---

## 1. Visual Foundations & Design Tokens

### 1.1 Color Palette (Light & Dark Modes)

| Token | Light Mode Hex | Dark Mode Hex *(3D/Lab Focused)* | Usage |
| :--- | :--- | :--- | :--- |
| `color.brand.primary` | `#4169E1` | `#5B80F0` | Primary CTAs, active nav states, focus rings, key badges |
| `color.brand.primaryDark` | `#2948B8` | `#3B5ED6` | Hover/pressed states, high-emphasis headers |
| `color.brand.accent` | `#8B5CF6` | `#A78BFA` | AI Tutor identity, smart highlights, AR scan cues |
| `color.semantic.success` | `#16A36A` | `#22C55E` | Mastery completion, validated simulation states, tracking lock |
| `color.semantic.warning` | `#D97706` | `#F59E0B` | Tracking degradation, quota nearing limit, draft alerts |
| `color.semantic.error` | `#DC2626` | `#EF4444` | Permission denied, validation error, payment failure |
| `color.bg.canvas` | `#F7F8FC` | `#0E111A` | App background canvas |
| `color.bg.surface` | `#FFFFFF` | `#161B28` | Cards, bottom sheets, Experience Player chrome |
| `color.bg.surfaceElevated` | `#F1F3F9` | `#1F2638` | Input fields, recessed containers, 3D canvas backdrop |
| `color.text.primary` | `#171A26` | `#F4F6FB` | Headings, body copy, primary labels |
| `color.text.secondary` | `#697386` | `#9CA6BA` | Captions, metadata, secondary descriptions |
| `color.border.subtle` | `#E5E8F0` | `#273046` | Dividers, card strokes, table gridlines |

### 1.2 Typography & Multilingual Script Rules
- **Latin Display & UI:** `Manrope` (Headings) + `Inter` (Body, controls, tabular numbers `font-variant-numeric: tabular-nums` for Virtual Lab telemetry).
- **Devanagari (Hindi):** `Noto Sans Devanagari` with tuned line-height (`1.45`–`1.6`) so upper vowel marks (*matras*) and conjuncts never clip inside buttons or floating 3D component pins.
- **Script Extensibility:** Tokenized font-family stack (`--font-sans-ui`, `--font-sans-indic`, `--font-mono`) so Tamil, Telugu, Bengali, Marathi, and global locales slot cleanly into `@simex/ui`.

### 1.3 Accessibility & Ergonomics
- **Contrast:** Minimum `4.5:1` for body text and `3:1` for large text/icons/UI borders (WCAG 2.1 AA).
- **Touch Targets:** Minimum `48x48dp` on Android, `44x44pt` on iOS, `40x40px` on desktop Web.
- **3D Accessibility Parity:** Every interactive 3D/AR experience renders a synchronized, screen-reader-navigable **Component Outline List** alongside the WebGL/Unity canvas so visually impaired or motor-limited learners can select parts, read descriptions, and invoke `Explain` without relying on 3D raycast precision.
- **Reduced Motion:** Respect OS `prefers-reduced-motion`; convert auto-orbit and spring transitions into crisp instant or gentle fade states.

---

## 2. Figma Workspace Structure (12 Pages)

1. **`Cover`** — SIMEX AI branding, status badge, links, changelog.
2. **`Foundations`** — Color tokens (light/dark), typography scale (EN + HI Devanagari samples), spacing (`4px/8px` grid), elevation, radii, iconography.
3. **`Components`** — Buttons, inputs, context badges (`School` / `College` / `Pro`), 3D/AR floating HUD controls, simulation sliders/readouts, AI citation chips, empty/error cards.
4. **`Mobile Onboarding`** — Splash, Welcome, Auth, Context Selector (`School` [Primary Wave 1], `College` [Secondary Pilot], `Professional` [Architecture-ready / Wave 2+ Early-Access state]), Education Profile (`Class 8–10 CBSE/NCERT` vs `1st-Year Engineering`), Goals, Language (`en`/`hi`), Permissions, AR Compatibility Check.
5. **`Mobile Learning`** — 5-tab navigation (`Home`, `Explore`, `AI Tutor`, `Labs`, `Profile`), Search, Subject, Course Details, Chapter List, Lesson Overview, Lesson Player, Progress, Achievements, Downloads, Subscription, Privacy & Settings.
6. **`Immersive Experience`** — Experience Player (3D Viewer + controls + layer tree + dock), Markerless AR Intro, Surface Detection, Object Placement, AR Exploration, 3D Fallback transition.
7. **`AI Tutor`** — Contextual AI drawer, full-screen AI Chat, Voice Tutor waveform UI, Image Question capture/crop/annotation, grounded citation viewer.
8. **`Assessment`** — Quiz Player (MCQ, component-pick, numeric lab entry), Assessment Result, concept-level mastery breakdown.
9. **`Web App`** — Responsive desktop/tablet Learner Web layouts (persistent sidebar, split-pane Experience Player + AI Tutor + Virtual Lab).
10. **`SIMEX AI Studio`** — Authoring dashboard, Curriculum tree editor, 3D node-to-`componentId` inspector, Simulation schema previewer, Bilingual EN/HI side-by-side editor, SME Review checklist & Publish modal.
11. **`Prototype`** — Connected interactive flows: (a) Primary Wave 1 Flow: School (Class 10 CBSE, EN/HI) → 3D/AR Human Heart or Ray Optics → Contextual SIMEX AI Tutor → Quiz; (b) Secondary Pilot Flow: College (1st-Year Engineering Physics) → Deterministic DC Circuit / Vernier Lab → AI Explanation → Assessment.
12. **`Handoff`** — Redlines, token JSON mapping to `@simex/ui`, AR HUD safe-zone specifications, motion specs.

---

## 3. Signature Screen Blueprints

### 3.1 Home Screen (Context-Adaptive)
- **Top Bar:** Greeting (*"Namaste, Aarav"* / context-aware) + **Context Switcher Pill** (`School · Class 10` ▾) + Notifications bell.
- **Search Bar:** Instant search across lessons, 3D objects, and labs.
- **Daily Goal Strip:** Circular/linear progress (`12 / 20 min today`) + streak indicator.
- **Continue Learning Hero Card:** Resumes exact paused step/camera/simulation state.
- **Quick Entry Row:** `Ask SIMEX AI` (chat/voice/camera shortcuts) + Subject icon chips.
- **Immersive Highlights & Recommendations:** Curated horizontal cards tagged with modality pills (`3D`, `AR`, `LAB`) adapted to `School`, `College`, or `Professional` mode.
- **Recent Activity:** Last quizzes, simulations, and AI threads.

### 3.2 Experience Player (Web Split-Pane & Mobile Fullscreen)
- **Top Chrome:** Back (auto-saves state), Lesson/Experience Title, Offline/Bookmark toggle, Context/Language badge.
- **Viewport (65–75% screen):** Interactive 3D canvas with unobtrusive controls:
  - Right/Bottom edge pills: `Reset View`, `Layers`, `Explode/Animate`, `Labels On/Off`, and **`View in AR`** (shown cleanly if supported; shows subtle *"3D Mode — AR unavailable on this device"* badge or info sheet if unsupported).
  - Component tap highlights mesh + opens compact floating info card with **`Ask AI about this part`** CTA.
- **Bottom / Side Action Dock:** Three primary tabs/actions:
  1. `Explain` (Contextual AI Tutor drawer pre-scoped to selected component/lesson)
  2. `Experiment` (Embedded or linked deterministic Virtual Lab)
  3. `Quiz` (Practice check & mastery feedback)

### 3.3 Markerless AR Flow (Mobile Only)
1. **Intro Sheet:** Plain-language 1-step prep (*"Point at a flat, well-lit surface like your desk or floor"*).
2. **Permission / Compatibility Gate:** Explains why camera access is needed *before* triggering OS prompt; silently routes unsupported phones to **Interactive 3D Fallback** with zero dead ends.
3. **Surface Detection HUD:** Minimal animated reticle scanning plane + gentle coaching (*"Move phone slowly side to side"*). Timeout after `15s` offers *"Having trouble? Switch to 3D Mode"*.
4. **Object Placement & Exploration:** Tap to place, pinch to scale, two-finger twist to rotate, tap components to populate React Native bottom sheet (bilingual explanation + `Ask AI` button + `Complete`).

### 3.4 Virtual Lab Runner
- **Split Layout:** Top/Left visual canvas (real-time deterministic plot/circuit/optics diagram) + Bottom/Right validated control deck (sliders with exact step bounds, numeric readouts, `Reset`, `Run / Pause`, `Record Observation`).
- **AI Integration:** *"Explain These Results"* button passes the read-only `SimulationSession` snapshot into SIMEX AI Tutor.

---

## 4. Mandatory Resilient & Edge States

Every major flow in Figma and code **must** explicitly design and implement these 7 system states:
1. **Loading:** Shimmer skeletons for metadata + determinate byte/percent progress bar for GLB downloads.
2. **Empty:** Encouraging guidance with clear next action (e.g., no downloads yet → browse offline-ready packs; no search matches → try English/Hindi synonym or ask AI).
3. **Error:** Non-technical Hindi/English explanation + `Retry` + `Switch to 3D/Offline` where applicable.
4. **Offline:** Clear offline banner; downloaded courses/3D models remain clickable; AI Tutor & uncached streams clearly labeled *"Requires internet"*.
5. **AR Unsupported:** Positive framing (*"Interactive 3D ready on your device — AR requires ARCore/ARKit hardware"*), launching 3D Viewer directly.
6. **Camera Permission Denied:** Deep-link button to OS App Settings + one-tap *"Continue in 3D Mode"*.
7. **Subscription Expired / Quota Reached:** Transparent breakdown of Free allowances remaining today + clear upgrade path without abruptly wiping ongoing lesson state.
