import { describe, expect, it, vi } from "vitest";
import { CatalogService } from "../src/modules/catalog/catalog.service";
import {
  WAVE_1_COURSES_SEED,
  WAVE_1_CURRICULA_SEED,
  WAVE_1_SUBJECTS_SEED,
} from "../src/modules/catalog/wave1-seed-data";
import { RecommendationsService } from "../src/modules/recommendations/recommendations.service";

describe("Sprint 3 Wave 1 Seed, CatalogService & RecommendationsService", () => {
  it("provides bilingual Wave 1 seed catalog prioritizing CBSE Class 8-10 and 1st-Year Engineering", () => {
    expect(WAVE_1_CURRICULA_SEED.map((c) => c.code)).toEqual([
      "CBSE_CLASS_08",
      "CBSE_CLASS_09",
      "CBSE_CLASS_10",
      "ENG_YEAR_01",
    ]);
    expect(WAVE_1_SUBJECTS_SEED.length).toBeGreaterThanOrEqual(5);
    const schoolCourses = WAVE_1_COURSES_SEED.filter((c) => c.contextType === "SCHOOL");
    const collegeCourses = WAVE_1_COURSES_SEED.filter((c) => c.contextType === "COLLEGE");
    expect(schoolCourses.length).toBeGreaterThanOrEqual(5);
    expect(collegeCourses.length).toBeGreaterThanOrEqual(1);

    // Reusable simulation asset check across School & College
    const allLessons = WAVE_1_COURSES_SEED.flatMap((c) => c.chapters.flatMap((ch) => ch.lessons));
    const ohmsSimConsumers = allLessons.filter((l) => l.simulationSlug === "dc-ohms-law-lab");
    expect(ohmsSimConsumers.length).toBe(2);
  });

  it("handles bilingual catalog filtering and idempotent course enrollment", async () => {
    const mockPrisma = {
      subject: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: "sub-bio",
            slug: "biology",
            titleI18n: { en: "Biology", hi: "जीव विज्ञान" },
            descriptionI18n: { en: "Cells & heart", hi: "कोशिका व हृदय" },
            iconKey: "HeartBiology",
            colorHex: "#E11D48",
            supportedContexts: ["SCHOOL"],
            courses: [{ id: "course-1" }],
          },
        ]),
      },
      course: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: "course-1",
            slug: "class-10-life-processes-anatomy",
            subjectId: "sub-bio",
            contextType: "SCHOOL",
            difficulty: "BEGINNER",
            requiredTier: "FREE",
            titleI18n: { en: "Life Processes & Human Anatomy 3D", hi: "जैव प्रक्रम और मानव शरीर रचना" },
            summaryI18n: { en: "Human heart in AR", hi: "मानव हृदय एआर में" },
            thumbnailKey: "heart3d",
            subject: { slug: "biology", titleI18n: { en: "Biology", hi: "जीव विज्ञान" }, colorHex: "#E11D48" },
            chapters: [
              {
                id: "ch-1",
                lessons: [
                  {
                    primaryModality: "MARKERLESS_AR",
                    estimatedMinutes: 12,
                    titleI18n: { en: "Human Heart", hi: "मानव हृदय" },
                  },
                ],
              },
            ],
          },
        ]),
        findFirst: vi.fn().mockResolvedValue({ id: "course-1" }),
      },
      enrollment: {
        findMany: vi.fn().mockResolvedValue([]),
        findUnique: vi
          .fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce({
            id: "enr-1",
            courseId: "course-1",
            contextId: "ctx-1",
            enrolledAt: new Date("2026-12-30T10:00:00Z"),
          }),
        create: vi.fn().mockResolvedValue({
          id: "enr-1",
          courseId: "course-1",
          contextId: "ctx-1",
          enrolledAt: new Date("2026-12-30T10:00:00Z"),
        }),
        update: vi.fn().mockResolvedValue({
          id: "enr-1",
          courseId: "course-1",
          contextId: "ctx-1",
          enrolledAt: new Date("2026-12-30T10:00:00Z"),
        }),
      },
    };
    const mockProfiles = {
      getProfileSummaryByUserId: vi.fn().mockResolvedValue({
        id: "prof-1",
        preferredLanguage: "hi",
        activeContext: { id: "ctx-1", contextType: "SCHOOL" },
        contexts: [{ id: "ctx-1", contextType: "SCHOOL" }],
      }),
    };

    const service = new CatalogService(mockPrisma as never, mockProfiles as never);
    const subjects = await service.listSubjects({}, "user-1");
    expect(subjects[0]?.title).toBe("जीव विज्ञान");

    const courses = await service.listCourses({ q: "हृदय", limit: 10 }, "user-1");
    expect(courses.items).toHaveLength(1);
    expect(courses.items[0]?.title).toBe("जैव प्रक्रम और मानव शरीर रचना");

    const firstEnroll = await service.enrollInCourse("user-1", "course-1");
    expect(firstEnroll.alreadyEnrolled).toBe(false);

    const repeatEnroll = await service.enrollInCourse("user-1", "course-1");
    expect(repeatEnroll.alreadyEnrolled).toBe(true);
  });

  it("adapts Home recommendations to Professional Wave 2+ early-access notice cleanly", async () => {
    const mockPrisma = {
      learningProgress: { findMany: vi.fn().mockResolvedValue([]) },
      enrollment: { findMany: vi.fn().mockResolvedValue([]) },
      lesson: { findMany: vi.fn().mockResolvedValue([]) },
    };
    const mockProfiles = {
      getProfileSummaryByUserId: vi.fn().mockResolvedValue({
        id: "prof-1",
        preferredLanguage: "en",
        dailyGoalMinutes: 20,
        streakCount: 3,
        activeContext: { id: "ctx-pro", contextType: "PROFESSIONAL", label: "Work" },
        contexts: [{ id: "ctx-pro", contextType: "PROFESSIONAL", label: "Work" }],
      }),
    };
    const mockCatalog = {
      resolveScope: vi.fn().mockResolvedValue({
        learnerProfileId: "prof-1",
        language: "en",
        contextType: "PROFESSIONAL",
        activeContext: { id: "ctx-pro", contextType: "PROFESSIONAL", label: "Work" },
        enrolledCourseIds: new Set(),
      }),
      listSubjects: vi.fn().mockResolvedValue([]),
      listCourses: vi.fn().mockResolvedValue({ items: [], nextCursor: null, hasMore: false }),
    };

    const rec = new RecommendationsService(
      mockPrisma as never,
      mockProfiles as never,
      mockCatalog as never
    );
    const home = await rec.getHomeRecommendations("user-1");
    expect(home.waveNotice).toContain("Wave 2+");
    expect(home.recommendedCourses).toEqual([]);
    expect(home.dailyGoal.targetMinutes).toBe(20);
  });
});
