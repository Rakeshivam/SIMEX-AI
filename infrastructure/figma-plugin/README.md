# SIMEX AI — Local Figma Desktop Plugin (Zero MCP Rate Limit)

Is folder mein ek **100% free, zero-network local Figma Desktop plugin** (`manifest.json` + `code.js`) hai jo aapke existing Figma file (`UUrfq7gNQf6RZtsED3zMmk` — **SIMEX AI — Product & Design Ecosystem**) ke baaki saare remaining screens aur visual assets directly inject karta hai bina kisi Figma MCP rate-limit ke.

## Step-by-Step Kaise Run Karein

1. Apne Windows PC par **Figma Desktop App** open karein *(note: local development plugins browser web app ke bajaye Figma Desktop app mein import hote hain)* aur **Rakesh Kushwaha (`rakeshkk589@gmail.com`)** account se signed in rahein.
2. Apni file open karein:
   https://www.figma.com/design/UUrfq7gNQf6RZtsED3zMmk
3. Figma Desktop top menu mein jayein:
   `Plugins` → `Development` → `Import plugin from manifest...`
4. File picker mein is file ko select karein:
   `e:\Projects\SIMEX AI\infrastructure\figma-plugin\manifest.json`
5. Ab file open rakhte hue run karein:
   `Plugins` → `Development` → `SIMEX AI — Complete Ecosystem Expander`

## Yeh Plugin Kya-Kya Add Karega (Idempotent — Duplicate Nahi Banayega)

- **Page 1 (`01. Brand, Foundations & Visual Assets`):**
  - 11 remaining **3D Science Model Previews** (`Human Brain`, `Eye`, `Skeleton`, `Respiratory System`, `Earth Layers`, `Volcano`, `Magnetic Field`, `Simple Machines`, `Geometric Solids`, `Engineering Truss`, `VSEPR Molecules`) — completing all **19** models.
  - All **9 Scientific Illustrations** (Physics, Chemistry, Biology, Math, Engineering, Astronomy, Scientific Method, Lab Equipment, Concept Diagram).
  - 7 remaining **Immersive AR/3D Previews**, 2 additional **Learning Characters** (*Meera* & *Prof. Vikram*), aur 7 remaining **Abstract Spatial Backgrounds**.
- **Page 2 (`02. Components & Mobile App (Android + iOS)`):**
  - Core screens (`M02`, `M06`, `M09`, `M10`, `M12`, `M14`, `M15`, `M29`) cleaned to **100% Pure English** (zero accidental mixed Hindi + blank-glyph Devanagari issues), upgraded with soft shadows (`SOFT_SHADOW` / `GLOW_SHADOW`), photorealistic 3D/AR renders (`SIMEX_RASTER_B64`), 3D layer toggle pills (`M10`), and full 5-tab `UI/MobileBottomNav` prototype links.
  - **4 Dedicated 100% Pure Hindi Mirror Screens (`M06-HI`, `M10-HI`, `M12-HI`, `M14-HI`)** added in Row 8 (`y = 6900`), linked bidirectionally with `EN / हिन्दी` toggles (`Switch to हिन्दी` ↔ `Switch EN` / `English`).
- **Page 3 (`03. Web, Studio, Prototypes & Handoff`):**
  - Remaining Web Learner screens **`W06`–`W13`** and Studio CMS screens **`S04`–`S09`**.
  - Pure English cleanup on `W01`, `W03`, `W09`, `W10`, photorealistic renders on `W01`/`W03`/`S02`, Ohm's Law circuit + V-I linear graph on `W04`, and clickable Web + Studio sidebar navigation.

> **Starter Plan Note:** `addMode("Dark")` Figma Starter plan ke andar UI aur plugins dono par restricted rehta hai (`Limited to 1 modes only`), isliye Light aur Dark tokens 2 separate collections (`02. Semantic Light`, `03. Semantic Dark`) mein rehte hain. Baaki saare frames, SVG assets, aur prototypes 100% chalenge!
