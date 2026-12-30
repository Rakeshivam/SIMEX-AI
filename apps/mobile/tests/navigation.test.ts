import { formatContextBadgeLabel } from "@simex/ui";
import { describe, expect, it } from "vitest";
import appConfig from "../app.json";
import { DEFAULT_WAVE_1_CONTEXT, MOBILE_PRIMARY_TABS } from "../src/navigation/tabConfig";

describe("@simex/mobile Sprint 1 shell", () => {
  it("configures Expo Development Build (expo-dev-client) and on-device AR camera permission copy", () => {
    expect(appConfig.expo.name).toBe("SIMEX AI");
    expect(appConfig.expo.plugins).toContain("expo-dev-client");
    expect(appConfig.expo.ios.infoPlist.NSCameraUsageDescription).toContain("never uploaded");
  });

  it("defines the 5 mandatory mobile primary navigation tabs in exact order", () => {
    expect(MOBILE_PRIMARY_TABS.map((t) => t.labelEn)).toEqual([
      "Home",
      "Explore",
      "AI Tutor",
      "Labs",
      "Profile",
    ]);
    expect(DEFAULT_WAVE_1_CONTEXT).toBe("SCHOOL");
    expect(formatContextBadgeLabel(DEFAULT_WAVE_1_CONTEXT, "en")).toContain("Classes 8-10");
  });
});
