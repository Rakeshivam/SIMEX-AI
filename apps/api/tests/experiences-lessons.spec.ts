import { describe, expect, it, vi } from "vitest";
import { ExperiencesService } from "../src/modules/experiences/experiences.service";
import { WAVE_1_EXPERIENCES_SEED } from "../src/modules/experiences/wave1-experiences-seed";
import { LessonsService } from "../src/modules/lessons/lessons.service";

describe("Sprint 4 ExperiencesService & LessonsService", () => {
  it("seeds 5 Wave 1 3D/AR experiences with Hindi/English annotations & checksummed asset variants", () => {
    expect(WAVE_1_EXPERIENCES_SEED.map((e) => e.slug)).toEqual([
      "human-heart-cutaway",
      "eukaryotic-cell-compare",
      "electric-motor-cutaway",
      "mensuration-solids-3d",
      "gear-train-assembly",
    ]);
    for (const exp of WAVE_1_EXPERIENCES_SEED) {
      expect(exp.components.length).toBeGreaterThanOrEqual(2);
      expect(exp.assetVariants.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("picks adaptive quality tier variant and builds Hindi component tree", async () => {
    const heart = WAVE_1_EXPERIENCES_SEED[0]!;
    const mockPrisma = {
      experience: {
        findFirst: vi.fn().mockResolvedValue({
          id: "exp-heart",
          slug: heart.slug,
          titleI18n: heart.titleI18n,
          descriptionI18n: heart.descriptionI18n,
          primarySubject: heart.primarySubject,
          recommendedContexts: heart.recommendedContexts,
          supportsWeb3d: true,
          supportsMobile3d: true,
          supportsMarkerlessAr: true,
          defaultCameraPreset: heart.defaultCameraPreset,
          arPlacementConfig: heart.arPlacementConfig,
          layersJson: heart.layers,
          animationsJson: heart.animations,
          componentAnnotationsI18n: heart.components,
          currentVersion: 1,
          assets: [
            {
              assetVersion: {
                id: "av-low",
                assetId: "a1",
                qualityTier: "LOW",
                cdnUrl: "https://cdn.example/heart-low.glb",
                compression: "DRACO_KTX2",
                triangleCount: 24500,
                byteSize: 1850000,
                sha256: "a".repeat(64),
              },
            },
            {
              assetVersion: {
                id: "av-med",
                assetId: "a1",
                qualityTier: "MEDIUM",
                cdnUrl: "https://cdn.example/heart-med.glb",
                compression: "DRACO_KTX2",
                triangleCount: 38400,
                byteSize: 2516582,
                sha256: "b".repeat(64),
              },
            },
          ],
        }),
      },
    };
    const mockCatalog = {
      resolveScope: vi.fn().mockResolvedValue({ language: "hi", contextType: "SCHOOL" }),
    };

    const service = new ExperiencesService(
      mockPrisma as never,
      mockCatalog as never,
      { get: () => undefined } as never
    );

    const detail = await service.getExperienceDetail("human-heart-cutaway", {
      qualityTier: "LOW",
      lang: "hi",
    });

    expect(detail.defaultTierAsset?.qualityTier).toBe("LOW");
    expect(detail.components[0]?.title).toBe("बायाँ निलय");
    expect(detail.layers[0]?.label).toBe("कक्ष");
  });

  it("persists Experience Player camera/layer/selected component state and marks 100% completed", async () => {
    const upsertSpy = vi.fn().mockResolvedValue({
      id: "prog-1",
      lessonId: "ls-1",
      status: "COMPLETED",
      percentComplete: 100,
      timeSpentSeconds: 95,
      lastPositionState: {
        selectedComponentId: "left_ventricle",
        visibleLayerIds: ["chambers"],
        animationPlaying: false,
      },
      completedAt: new Date("2026-12-30T11:00:00Z"),
      updatedAt: new Date("2026-12-30T11:00:00Z"),
    });

    const mockPrisma = {
      lesson: {
        findFirst: vi.fn().mockResolvedValue({
          id: "ls-1",
          chapter: { courseId: "course-1" },
        }),
      },
      learningProgress: {
        findUnique: vi.fn().mockResolvedValue({
          id: "prog-1",
          percentComplete: 40,
          timeSpentSeconds: 50,
          lastPositionState: { activeStep: 1 },
          completedAt: null,
        }),
        upsert: upsertSpy,
      },
      enrollment: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    };
    const mockCatalog = {
      resolveScope: vi.fn().mockResolvedValue({ learnerProfileId: "prof-1", language: "en" }),
    };
    const mockExperiences = { getExperienceDetail: vi.fn() };

    const service = new LessonsService(
      mockPrisma as never,
      mockCatalog as never,
      mockExperiences as never
    );

    const saved = await service.saveLessonProgress("user-1", "ls-1", {
      percentComplete: 100,
      timeSpentDeltaSeconds: 45,
      lastPositionState: {
        selectedComponentId: "left_ventricle",
        visibleLayerIds: ["chambers"],
        animationPlaying: false,
      },
    });

    expect(saved.status).toBe("COMPLETED");
    expect(saved.timeSpentSeconds).toBe(95);
    expect(upsertSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          status: "COMPLETED",
          percentComplete: 100,
          timeSpentSeconds: 95,
          lastPositionState: expect.objectContaining({
            activeStep: 1,
            selectedComponentId: "left_ventricle",
          }),
        }),
      })
    );
  });
});
