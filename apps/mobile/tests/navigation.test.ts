import { SIMEX_SPRINT4_COPY, formatContextBadgeLabel } from "@simex/ui";
import { describe, expect, it } from "vitest";
import appConfig from "../app.json";
import { DEFAULT_WAVE_1_CONTEXT, MOBILE_PRIMARY_TABS } from "../src/navigation/tabConfig";
import {
  buildMobile3dProgressPayload,
  createMobileApiClient,
  filterMobileCourses,
  getWave1ContextPresets,
} from "../src/state/sessionModel";

describe("@simex/mobile Sprint 2 shell & onboarding", () => {
  it("configures Expo Development Build (expo-dev-client) and on-device AR camera permission copy", () => {
    expect(appConfig.expo.name).toBe("SIMEX AI");
    expect(appConfig.expo.plugins).toContain("expo-dev-client");
    expect(appConfig.expo.plugins).toContain("../../ar/native-bridge/app.plugin.js");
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

  it("prioritizes School (Wave 1 Primary), then College (Secondary), while keeping Professional Wave 2+", () => {
    const presetsEn = getWave1ContextPresets("en");
    expect(presetsEn.map((p) => p.contextType)).toEqual(["SCHOOL", "COLLEGE", "PROFESSIONAL"]);
    expect(presetsEn[0]?.priorityTag).toBe("Primary Pilot");
    expect(presetsEn[2]?.priorityTag).toBe("Wave 2+");

    const client = createMobileApiClient();
    expect(client).toBeDefined();
  });

  it("filters Explore & Labs tabs cleanly across subjects, modalities, and Hindi titles", () => {
    const sampleCourses = [
      {
        id: "c1",
        slug: "heart",
        subjectId: "s1",
        subjectSlug: "biology",
        subjectTitle: "Biology",
        subjectColorHex: "#E11D48",
        contextType: "SCHOOL" as const,
        waveStatus: "WAVE_1_PRIMARY" as const,
        difficulty: "BEGINNER" as const,
        requiredTier: "FREE" as const,
        title: "Human Heart",
        summary: "Cardiac 3D",
        titleI18n: { en: "Human Heart", hi: "मानव हृदय" },
        thumbnailKey: null,
        chapterCount: 1,
        lessonCount: 1,
        totalMinutes: 12,
        isEnrolled: false,
        modalities: ["MARKERLESS_AR" as const],
      },
      {
        id: "c2",
        slug: "ohms",
        subjectId: "s2",
        subjectSlug: "physics",
        subjectTitle: "Physics",
        subjectColorHex: "#4169E1",
        contextType: "SCHOOL" as const,
        waveStatus: "WAVE_1_PRIMARY" as const,
        difficulty: "INTERMEDIATE" as const,
        requiredTier: "FREE" as const,
        title: "Ohm's Law Lab",
        summary: "DC circuits",
        titleI18n: { en: "Ohm's Law Lab", hi: "ओम का नियम" },
        thumbnailKey: null,
        chapterCount: 1,
        lessonCount: 1,
        totalMinutes: 14,
        isEnrolled: true,
        modalities: ["SIMULATION" as const],
      },
    ];

    expect(filterMobileCourses(sampleCourses, { labsOnly: true })).toHaveLength(1);
    expect(filterMobileCourses(sampleCourses, { searchQuery: "हृदय" })).toHaveLength(1);
    expect(filterMobileCourses(sampleCourses, { subjectSlug: "physics" })[0]?.slug).toBe("ohms");
  });

  it("builds valid Sprint 4 mobile 3D lesson progress payloads and exposes pure EN/HI labels", () => {
    const payload = buildMobile3dProgressPayload({
      selectedComponentId: "left_ventricle",
      visibleLayerIds: ["chambers", "vessels"],
      totalComponents: 4,
      exploredCount: 2,
      elapsedSeconds: 45,
    });
    expect(payload.status).toBe("IN_PROGRESS");
    expect(payload.percentComplete).toBe(43);
    expect(payload.lastPositionState?.selectedComponentId).toBe("left_ventricle");

    expect(SIMEX_SPRINT4_COPY.en.launch3dCta).toBe("Open 3D Experience");
    expect(/[A-Za-z]/.test(SIMEX_SPRINT4_COPY.hi.saveProgress)).toBe(false);
  });
});
