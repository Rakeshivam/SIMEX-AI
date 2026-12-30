import type { LearningContextType } from "@simex/types";

export const MOBILE_PRIMARY_TABS = [
  { key: "Home", labelEn: "Home", labelHi: "होम", subtitle: "Wave 1 Context & Continue Learning" },
  { key: "Explore", labelEn: "Explore", labelHi: "खोजें", subtitle: "3D Models & Markerless AR" },
  { key: "AITutor", labelEn: "AI Tutor", labelHi: "AI ट्यूटर", subtitle: "Grounded Context-Aware Tutor" },
  { key: "Labs", labelEn: "Labs", labelHi: "लैब", subtitle: "Deterministic Virtual Experiments" },
  { key: "Profile", labelEn: "Profile", labelHi: "प्रोफ़ाइल", subtitle: "Contexts, Progress & Settings" },
] as const;

export type MobileTabKey = (typeof MOBILE_PRIMARY_TABS)[number]["key"];

export const DEFAULT_WAVE_1_CONTEXT: LearningContextType = "SCHOOL";
