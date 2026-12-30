import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import type {
  LanguageCode,
  LessonDetailResponse,
  LessonProgressResponse,
  LessonProgressState,
  ProgressStatus,
} from "@simex/types";
import { type SaveLessonProgressInput, uuidSchema } from "@simex/validation";
import { PrismaService } from "../../infrastructure/prisma.service";
import { pickI18n } from "../catalog/catalog.mapper";
import { CatalogService } from "../catalog/catalog.service";
import { ExperiencesService } from "../experiences/experiences.service";

@Injectable()
export class LessonsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(CatalogService) private readonly catalogService: CatalogService,
    @Inject(ExperiencesService) private readonly experiencesService: ExperiencesService
  ) {}

  async getLessonDetail(
    idOrSlug: string,
    opts: { lang?: LanguageCode; userId?: string; contextIdHeader?: string } = {}
  ): Promise<LessonDetailResponse> {
    const scope = await this.catalogService.resolveScope(opts.userId, opts.lang, undefined, opts.contextIdHeader);
    const isUuid = uuidSchema.safeParse(idOrSlug).success;

    const lesson = await this.prisma.lesson.findFirst({
      where: {
        status: "PUBLISHED",
        ...(isUuid ? { id: idOrSlug } : { slug: idOrSlug }),
      },
      include: {
        mappings: { include: { curriculum: { select: { code: true } } } },
        chapter: {
          include: {
            course: {
              include: {
                subject: { select: { slug: true, colorHex: true } },
              },
            },
          },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException({
        code: "LESSON_NOT_FOUND",
        message: "Published lesson not found.",
      });
    }

    const experience = lesson.experienceSlug
      ? await this.experiencesService
          .getExperienceDetail(lesson.experienceSlug, {
            lang: scope.language,
            userId: opts.userId,
            contextIdHeader: opts.contextIdHeader,
          })
          .catch(() => null)
      : null;

    let progress: LessonProgressResponse | null = null;
    if (scope.learnerProfileId) {
      const existingProgress = await this.prisma.learningProgress.findUnique({
        where: {
          learnerProfileId_lessonId: {
            learnerProfileId: scope.learnerProfileId,
            lessonId: lesson.id,
          },
        },
      });
      if (existingProgress) {
        progress = {
          id: existingProgress.id,
          lessonId: existingProgress.lessonId,
          status: existingProgress.status,
          percentComplete: existingProgress.percentComplete,
          timeSpentSeconds: existingProgress.timeSpentSeconds,
          lastPositionState: (existingProgress.lastPositionState ?? null) as LessonProgressState | null,
          completedAt: existingProgress.completedAt ? existingProgress.completedAt.toISOString() : null,
          updatedAt: existingProgress.updatedAt.toISOString(),
        };
      }
    }

    const title = pickI18n(lesson.titleI18n, scope.language);
    const summary = pickI18n(lesson.summaryI18n, scope.language);

    const keyTakeaways =
      scope.language === "hi"
        ? [
            summary,
            experience
              ? `${experience.components.length} मुख्य 3D भागों पर क्लिक करके उनकी संरचना समझें।`
              : "सक्रिय सिद्धांत के मुख्य बिंदुओं को दोहराएं।",
          ]
        : [
            summary,
            experience
              ? `Inspect ${experience.components.length} labeled 3D components and toggle anatomical/mechanical layers.`
              : "Review core scientific concepts and test your mastery.",
          ];

    return {
      id: lesson.id,
      slug: lesson.slug,
      courseId: lesson.chapter.course.id,
      courseSlug: lesson.chapter.course.slug,
      courseTitle: pickI18n(lesson.chapter.course.titleI18n, scope.language),
      chapterTitle: pickI18n(lesson.chapter.titleI18n, scope.language),
      subjectSlug: lesson.chapter.course.subject.slug,
      subjectColorHex: lesson.chapter.course.subject.colorHex,
      contextType: lesson.chapter.course.contextType,
      title,
      summary,
      primaryModality: lesson.primaryModality,
      estimatedMinutes: lesson.estimatedMinutes,
      supports3d: lesson.supports3d,
      supportsAr: lesson.supportsAr,
      supportsSimulation: lesson.supportsSimulation,
      experienceSlug: lesson.experienceSlug,
      simulationSlug: lesson.simulationSlug,
      requiredTier: lesson.requiredTier,
      curriculumCodes: lesson.mappings.map((m) => m.curriculum.code),
      keyTakeaways,
      experience,
      progress,
    };
  }

  async saveLessonProgress(
    userId: string,
    lessonId: string,
    input: SaveLessonProgressInput
  ): Promise<LessonProgressResponse> {
    const scope = await this.catalogService.resolveScope(userId);
    if (!scope.learnerProfileId) {
      throw new NotFoundException({ code: "PROFILE_NOT_FOUND", message: "Learner profile missing." });
    }

    const lesson = await this.prisma.lesson.findFirst({
      where: { id: lessonId, status: "PUBLISHED" },
      include: { chapter: { select: { courseId: true } } },
    });

    if (!lesson) {
      throw new NotFoundException({
        code: "LESSON_NOT_FOUND",
        message: "Published lesson not found.",
      });
    }

    const existing = await this.prisma.learningProgress.findUnique({
      where: {
        learnerProfileId_lessonId: {
          learnerProfileId: scope.learnerProfileId,
          lessonId: lesson.id,
        },
      },
    });

    const nextPercent = Math.max(existing?.percentComplete ?? 0, input.percentComplete);
    const derivedStatus: ProgressStatus =
      input.status ??
      (nextPercent >= 100 ? "COMPLETED" : nextPercent > 0 ? "IN_PROGRESS" : "NOT_STARTED");
    const completedAt =
      derivedStatus === "COMPLETED" ? (existing?.completedAt ?? new Date()) : existing?.completedAt ?? null;

    const mergedPositionState = {
      ...((existing?.lastPositionState as Record<string, unknown> | null) ?? {}),
      ...(input.lastPositionState ?? {}),
    };

    const saved = await this.prisma.learningProgress.upsert({
      where: {
        learnerProfileId_lessonId: {
          learnerProfileId: scope.learnerProfileId,
          lessonId: lesson.id,
        },
      },
      update: {
        status: derivedStatus,
        percentComplete: nextPercent,
        timeSpentSeconds: (existing?.timeSpentSeconds ?? 0) + input.timeSpentDeltaSeconds,
        lastPositionState: mergedPositionState as object,
        completedAt,
      },
      create: {
        learnerProfileId: scope.learnerProfileId,
        lessonId: lesson.id,
        status: derivedStatus,
        percentComplete: nextPercent,
        timeSpentSeconds: input.timeSpentDeltaSeconds,
        lastPositionState: mergedPositionState as object,
        completedAt,
      },
    });

    // Update enrollment recency if learner is already enrolled
    await this.prisma.enrollment
      .updateMany({
        where: { learnerProfileId: scope.learnerProfileId, courseId: lesson.chapter.courseId },
        data: { lastAccessedAt: new Date() },
      })
      .catch(() => undefined);

    return {
      id: saved.id,
      lessonId: saved.lessonId,
      status: saved.status,
      percentComplete: saved.percentComplete,
      timeSpentSeconds: saved.timeSpentSeconds,
      lastPositionState: (saved.lastPositionState ?? null) as LessonProgressState | null,
      completedAt: saved.completedAt ? saved.completedAt.toISOString() : null,
      updatedAt: saved.updatedAt.toISOString(),
    };
  }
}
