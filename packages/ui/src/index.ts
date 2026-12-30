import type { LanguageCode, LearningContextType } from "@simex/types";

export const SIMEX_COLORS_LIGHT = {
  brandPrimary: "#4169E1",
  brandPrimaryDark: "#2948B8",
  brandAccent: "#8B5CF6",
  brandSoftViolet: "#A78BFA",
  semanticSuccess: "#16A36A",
  semanticWarning: "#D97706",
  semanticError: "#DC2626",
  bgCanvas: "#F7F8FC",
  bgSurface: "#FFFFFF",
  bgSurfaceElevated: "#F1F3F9",
  textPrimary: "#171A26",
  textSecondary: "#697386",
  borderSubtle: "#E5E8F0",
} as const;

export const SIMEX_COLORS_DARK = {
  brandPrimary: "#5B80F0",
  brandPrimaryDark: "#3B5ED6",
  brandAccent: "#A78BFA",
  brandSoftViolet: "#C4B5FD",
  semanticSuccess: "#22C55E",
  semanticWarning: "#F59E0B",
  semanticError: "#EF4444",
  bgCanvas: "#0E111A",
  bgSurface: "#161B28",
  bgSurfaceElevated: "#1F2638",
  textPrimary: "#F4F6FB",
  textSecondary: "#9CA6BA",
  borderSubtle: "#273046",
} as const;

export const SIMEX_TYPOGRAPHY = {
  displayFamily: "Manrope",
  bodyFamily: "Inter",
  devanagariFamily: "Noto Sans Devanagari",
  monoFamily: "JetBrains Mono",
  scale: {
    displayLg: { size: 36, lineHeight: 44, weight: 700 },
    headingLg: { size: 24, lineHeight: 32, weight: 700 },
    headingMd: { size: 20, lineHeight: 28, weight: 600 },
    bodyLg: { size: 16, lineHeight: 24, weight: 400 },
    bodyMd: { size: 14, lineHeight: 20, weight: 400 },
    hindiBodyMd: { size: 14, lineHeight: 22, weight: 400 },
    caption: { size: 12, lineHeight: 16, weight: 500 },
  },
} as const;

export const SIMEX_SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
  "4xl": 48,
} as const;

export const SIMEX_RADII = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const SIMEX_TOUCH_TARGETS = {
  androidDp: 48,
  iosPt: 44,
  webPx: 40,
} as const;

export const SIMEX_BRAND = {
  name: "SIMEX AI",
  tagline: "Learn anything. Experience everything.",
} as const;

export function getThemeTokens(mode: "light" | "dark") {
  return {
    mode,
    colors: mode === "dark" ? SIMEX_COLORS_DARK : SIMEX_COLORS_LIGHT,
    typography: SIMEX_TYPOGRAPHY,
    spacing: SIMEX_SPACING,
    radii: SIMEX_RADII,
    touchTargets: SIMEX_TOUCH_TARGETS,
  };
}

export function formatContextBadgeLabel(contextType: LearningContextType, language: LanguageCode): string {
  const labels: Record<LearningContextType, { en: string; hi: string }> = {
    SCHOOL: { en: "School (Classes 8-10 CBSE)", hi: "स्कूल (कक्षा 8-10)" },
    COLLEGE: { en: "College (Eng Year 1)", hi: "कॉलेज (इंजीनियरिंग)" },
    PROFESSIONAL: { en: "Professional (Wave 2+)", hi: "प्रोफेशनल (आगामी)" },
  };
  return labels[contextType][language] ?? labels[contextType].en;
}
