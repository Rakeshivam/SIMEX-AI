import { describe, expect, it } from "vitest";
import { validateAndStripImageBase64 } from "../src/modules/ai/ai-media-safety.util";
import { AssessmentsService } from "../src/modules/assessments/assessments.service";
import { WAVE_1_ASSESSMENTS_SEED } from "../src/modules/assessments/wave1-assessments-seed";
import type { PrismaService } from "../src/infrastructure/prisma.service";
import type { CatalogService } from "../src/modules/catalog/catalog.service";

describe("Sprint 6 Assessments, Mastery & Image Safety Pipeline", () => {
  it("validates PNG/JPEG magic bytes, strips JPEG EXIF APP1 segments, and rejects disguised files", () => {
    // Fake text disguised as image
    expect(() =>
      validateAndStripImageBase64(Buffer.from("not an image script").toString("base64"))
    ).toThrow(/Unsupported image format/);

    // Minimal PNG magic header
    const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
    const pngRes = validateAndStripImageBase64(`data:image/png;base64,${pngBuf.toString("base64")}`);
    expect(pngRes.mimeType).toBe("image/png");
    expect(pngRes.exifStripped).toBe(true);

    // JPEG with APP1 (EXIF) segment -> ensure APP1 marker (0xFF 0xE1) is stripped out
    const jpegWithExif = Buffer.concat([
      Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x06, 0x45, 0x78, 0x69, 0x66]),
      Buffer.from([0xff, 0xda, 0x00, 0x02, 0xff, 0xd9]),
    ]);
    const jpegRes = validateAndStripImageBase64(jpegWithExif.toString("base64"));
    expect(jpegRes.mimeType).toBe("image/jpeg");
    expect(jpegRes.byteSize).toBeLessThan(jpegWithExif.length);
  });

  it("hides correctIndex before submission, grades server-side, updates MasteryRecords & marks lesson complete", async () => {
    const seedHeart = WAVE_1_ASSESSMENTS_SEED[0]!;
    const assessmentId = "99999999-9999-4999-8999-999999999999";
    const questions = seedHeart.questions.map((q, idx) => ({
      id: `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa${idx + 1}`,
      assessmentId,
      questionKey: q.questionKey,
      conceptKey: q.conceptKey,
      questionType: q.questionType,
      promptI18n: q.promptI18n,
      optionsI18n: q.optionsI18n,
      correctIndex: q.correctIndex,
      explanationI18n: q.explanationI18n,
      difficulty: q.difficulty,
      sortOrder: idx + 1,
    }));

    const masteryRows = new Map<string, Record<string, unknown>>();
    const attemptRows: Array<Record<string, unknown>> = [];
    let progressCompleted = false;

    const prismaMock = {
      assessment: {
        findFirst: async () => ({
          id: assessmentId,
          slug: seedHeart.slug,
          lessonSlug: seedHeart.lessonSlug,
          experienceSlug: seedHeart.experienceSlug,
          subjectSlug: seedHeart.subjectSlug,
          contextType: seedHeart.contextType,
          assessmentType: seedHeart.assessmentType,
          titleI18n: seedHeart.titleI18n,
          descriptionI18n: seedHeart.descriptionI18n,
          passingPercent: seedHeart.passingPercent,
          estimatedMinutes: seedHeart.estimatedMinutes,
          questions,
        }),
      },
      masteryRecord: {
        findUnique: async ({ where }: { where: { learnerProfileId_conceptKey: { conceptKey: string } } }) =>
          masteryRows.get(where.learnerProfileId_conceptKey.conceptKey) ?? null,
        upsert: async ({
          where,
          update,
          create,
        }: {
          where: { learnerProfileId_conceptKey: { conceptKey: string } };
          update: Record<string, unknown>;
          create: Record<string, unknown>;
        }) => {
          const existing = masteryRows.get(where.learnerProfileId_conceptKey.conceptKey);
          const next = existing
            ? { ...existing, ...update, lastPracticedAt: new Date() }
            : { id: `m-${where.learnerProfileId_conceptKey.conceptKey}`, ...create, lastPracticedAt: new Date() };
          masteryRows.set(where.learnerProfileId_conceptKey.conceptKey, next);
          return next;
        },
        findMany: async () => Array.from(masteryRows.values()),
      },
      assessmentAttempt: {
        create: async ({ data }: { data: Record<string, unknown> }) => {
          const row = { id: "att-1", submittedAt: new Date(), ...data };
          attemptRows.push(row);
          return row;
        },
        findMany: async () =>
          attemptRows.map((a) => ({
            ...a,
            assessment: { slug: seedHeart.slug, titleI18n: seedHeart.titleI18n },
          })),
      },
      lesson: {
        findFirst: async () => ({ id: "ls-heart-uuid" }),
      },
      learningProgress: {
        upsert: async () => {
          progressCompleted = true;
          return {};
        },
      },
    } as unknown as PrismaService;

    const catalogMock = {
      resolveScope: async () => ({
        learnerProfileId: "prof-1",
        contextType: "SCHOOL" as const,
        language: "hi" as const,
      }),
    } as unknown as CatalogService;

    const service = new AssessmentsService(prismaMock, catalogMock);

    // Ensure grading keys are NEVER leaked on GET detail
    const detail = await service.getAssessmentDetail(seedHeart.slug, { lang: "hi" });
    expect("correctIndex" in detail.questions[0]!).toBe(false);
    expect(detail.questions[0]?.prompt).toContain("हृदय");

    // Submit 2 right + 1 wrong (67% >= 60% -> PASSED)
    const result = await service.submitAttempt("user-1", assessmentId, {
      language: "hi",
      answers: [
        { questionId: questions[0]!.id, selectedIndex: questions[0]!.correctIndex },
        { questionId: questions[1]!.id, selectedIndex: (questions[1]!.correctIndex + 1) % 4 }, // wrong
        { questionId: questions[2]!.id, selectedIndex: questions[2]!.correctIndex },
      ],
    });
    expect(result.scorePercent).toBe(67);
    expect(result.passed).toBe(true);
    expect(result.lessonCompleted).toBe(true);
    expect(progressCompleted).toBe(true);

    const overview = await service.getMyMasteryOverview("user-1", "hi");
    expect(overview.assessmentsCompleted).toBe(1);
    expect(overview.weakConcepts.map((c) => c.conceptKey)).toEqual(["bicuspid_valve"]);
    expect(overview.achievements.find((b) => b.id === "first-quiz")?.unlocked).toBe(true);
  });
});
