import { describe, expect, it } from "vitest";
import { SIMEX_BRAND, SIMEX_COLORS_DARK, SIMEX_COLORS_LIGHT, formatContextBadgeLabel, getThemeTokens } from "../src";

describe("@simex/ui", () => {
  it("exports SIMEX AI brand identity and light/dark token sets", () => {
    expect(SIMEX_BRAND.name).toBe("SIMEX AI");
    expect(SIMEX_COLORS_LIGHT.brandPrimary).toBe("#4169E1");
    expect(SIMEX_COLORS_DARK.bgCanvas).toBe("#0E111A");
    expect(getThemeTokens("dark").colors.brandAccent).toBe("#A78BFA");
  });

  it("formats Wave 1 learning context labels cleanly in English and Hindi", () => {
    expect(formatContextBadgeLabel("SCHOOL", "en")).toContain("Class");
    expect(formatContextBadgeLabel("SCHOOL", "hi")).toBe("स्कूल (कक्षा 8-10)");
    expect(formatContextBadgeLabel("PROFESSIONAL", "en")).toContain("Wave 2+");
  });
});
