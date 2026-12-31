import { describe, expect, it } from "vitest";
import {
  SIMEX_BRAND,
  SIMEX_COLORS_DARK,
  SIMEX_COLORS_LIGHT,
  SIMEX_SPRINT2_COPY,
  SIMEX_SPRINT3_COPY,
  SIMEX_SPRINT4_COPY,
  SIMEX_SPRINT5_COPY,
  SIMEX_SPRINT6_COPY,
  SIMEX_SPRINT7_8_COPY,
  SIMEX_SPRINT9_COPY,
  SIMEX_SPRINT11_COPY,
  formatContextBadgeLabel,
  getThemeTokens,
  resolveWaveStatus,
} from "../src";

describe("@simex/ui", () => {
  it("exports SIMEX AI brand identity and light/dark token sets", () => {
    expect(SIMEX_BRAND.name).toBe("SIMEX AI");
    expect(SIMEX_COLORS_LIGHT.brandPrimary).toBe("#4169E1");
    expect(SIMEX_COLORS_DARK.bgCanvas).toBe("#0E111A");
    expect(getThemeTokens("dark").colors.brandAccent).toBe("#A78BFA");
  });

  it("formats Wave 1 learning context labels, wave status, and pure EN/HI copy", () => {
    expect(formatContextBadgeLabel("SCHOOL", "en")).toContain("Classes 8-10");
    expect(formatContextBadgeLabel("SCHOOL", "hi")).toBe("स्कूल (कक्षा 8-10)");
    expect(resolveWaveStatus("SCHOOL")).toBe("WAVE_1_PRIMARY");
    expect(resolveWaveStatus("COLLEGE")).toBe("WAVE_1_SECONDARY");
    expect(resolveWaveStatus("PROFESSIONAL")).toBe("WAVE_2_UPCOMING");
    expect(/[A-Za-z]/.test(SIMEX_SPRINT2_COPY.hi.accountTitle)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT3_COPY.hi.exploreTitle)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT3_COPY.hi.searchPlaceholder)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT4_COPY.hi.launch3dCta)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT4_COPY.hi.navAiTutor)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT5_COPY.hi.tutorTitle)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT5_COPY.hi.sendButton)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT5_COPY.hi.citationsTitle)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT5_COPY.hi.practiceButton)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT6_COPY.hi.navProgress)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT6_COPY.hi.submitQuiz)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT6_COPY.hi.voiceButton)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT6_COPY.hi.imageUploadButton)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT7_8_COPY.hi.viewInArButton)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT7_8_COPY.hi.arPrivacyBadge)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT7_8_COPY.hi.unsupportedTitle)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT9_COPY.hi.labsTitle)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT9_COPY.hi.saveRunButton)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT11_COPY.hi.navPlans)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT11_COPY.hi.activatePlanButton)).toBe(false);
    expect(/[A-Za-z]/.test(SIMEX_SPRINT11_COPY.hi.offlineTitle)).toBe(false);
  });
});
