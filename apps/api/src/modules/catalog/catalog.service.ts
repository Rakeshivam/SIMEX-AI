import { ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import type {
  CourseDetailResponse,
  CourseSummary,
  CursorPage,
  EnrollmentResponse,
  LanguageCode,
  LearningContextSummary,
  LearningContextType,
  LearningModality,
  ProgressStatus,
  SubjectSummary,
  UnifiedSearchResponse,
} from "@simex/types";
import type { ListCoursesQuery, ListSubjectsQuery, UnifiedSearchQuery } from "@simex/validation";
import { uuidSchema } from "@simex/validation";
import { PrismaService } from "../../infrastructure/prisma.service";
import { ProfilesService } from "../profiles/profiles.service";
import {
  i18nMatches,
  mapChapterDetail,
  mapCourseSummary,
  mapLessonCatalogItem,
  mapSubjectSummary,
  pickI18n,
} from "./catalog.mapper";

export interface ResolvedCatalogLearnerScope {
  learnerProfileId: string | null;
  language: LanguageCode;
  contextType: LearningContextType | null;
  activeContext: LearningContextSummary | null;
  enrolledCourseIds: Set<string>;
}

@Injectable()
export class CatalogService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ProfilesService) private readonly profilesService: ProfilesService
  ) {}

  async resolveScope(
    userId: string | undefined,
    requestedLang?: LanguageCode,
    requestedContextType?: LearningContextType,
    contextIdHeader?: string
  ): Promise<ResolvedCatalogLearnerScope> {
    if (!userId) {
      return {
        learnerProfileId: null,
        language: requestedLang ?? "en",
        contextType: requestedContextType ?? null,
        activeContext: null,
        enrolledCourseIds: new Set<string>(),
      };
    }

    const profile = await this.profilesService.getProfileSummaryByUserId(userId);
    let selectedContext = profile.activeContext;

    if (contextIdHeader) {
      const matched = profile.contexts.find((c) => c.id === contextIdHeader);
      if (!matched) {
        throw new ForbiddenException({
          code: "CONTEXT_FORBIDDEN",
          message: "X-Learning-Context-Id does not belong to the authenticated learner.",
        });
      }
      selectedContext = matched;
    }

    const enrollments = await this.prisma.enrollment.findMany({
      where: { learnerProfileId: profile.id },
      select: { courseId: true },
    });

    return {
      learnerProfileId: profile.id,
      language: requestedLang ?? profile.preferredLanguage,
      contextType: requestedContextType ?? selectedContext?.contextType ?? null,
      activeContext: selectedContext,
      enrolledCourseIds: new Set(enrollments.map((e) => e.courseId)),
    };
  }

  async listSubjects(
    query: ListSubjectsQuery,
    userId?: string,
    contextIdHeader?: string
  ): Promise<SubjectSummary[]> {
    const scope = await this.resolveScope(userId, query.lang, query.contextType, contextIdHeader);

    const rows = await this.prisma.subject.findMany({
      where: {
        isActive: true,
        ...(scope.contextType ? { supportedContexts: { has: scope.contextType } } : {}),
      },
      orderBy: { sortOrder: "asc" },
      include: {
        courses: {
          where: {
            status: "PUBLISHED",
            ...(scope.contextType ? { contextType: scope.contextType } : {}),
          },
          select: { id: true },
        },
      },
    });

    return rows.map((row) => mapSubjectSummary(row, scope.language));
  }

  async listCourses(
    query: ListCoursesQuery,
    userId?: string,
    contextIdHeader?: string
  ): Promise<CursorPage<CourseSummary>> {
    const scope = await this.resolveScope(userId, query.lang, query.contextType, contextIdHeader);

    const rows = await this.prisma.course.findMany({
      where: {
        status: "PUBLISHED",
        ...(scope.contextType ? { contextType: scope.contextType } : {}),
        ...(query.subjectSlug ? { subject: { slug: query.subjectSlug } } : {}),
      },
      orderBy: [{ contextType: "asc" }, { slug: "asc" }],
      include: {
        subject: { select: { slug: true, titleI18n: true, colorHex: true } },
        chapters: {
          where: { status: "PUBLISHED" },
          orderBy: { sortOrder: "asc" },
          include: {
            lessons: {
              where: { status: "PUBLISHED" },
              orderBy: { sortOrder: "asc" },
              select: { primaryModality: true, estimatedMinutes: true, titleI18n: true },
            },
          },
        },
      },
    });

    const needle = query.q?.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (query.modality) {
        const hasModality = row.chapters.some((ch) =>
          ch.lessons.some((ls) => ls.primaryModality === query.modality)
        );
        if (!hasModality) return false;
      }
      if (needle) {
        const courseHit =
          row.slug.toLowerCase().includes(needle) ||
          i18nMatches(row.titleI18n, needle) ||
          i18nMatches(row.summaryI18n, needle) ||
          i18nMatches(row.subject.titleI18n, needle) ||
          row.chapters.some((ch) => ch.lessons.some((ls) => i18nMatches(ls.titleI18n, needle)));
        if (!courseHit) return false;
      }
      return true;
    });

    const startIdx = query.cursor ? Math.max(0, filtered.findIndex((c) => c.id === query.cursor) + 1) : 0;
    const slice = filtered.slice(startIdx, startIdx + query.limit);
    const hasMore = startIdx + slice.length < filtered.length;
    const nextCursor = hasMore ? (slice[slice.length - 1]?.id ?? null) : null;

    return {
      items: slice.map((row) => mapCourseSummary(row, scope.language, scope.enrolledCourseIds)),
      nextCursor,
      hasMore,
    };
  }

  async getCourseDetail(
    idOrSlug: string,
    opts: { lang?: LanguageCode; userId?: string; contextIdHeader?: string } = {}
  ): Promise<CourseDetailResponse> {
    const scope = await this.resolveScope(opts.userId, opts.lang, undefined, opts.contextIdHeader);
    const isUuid = uuidSchema.safeParse(idOrSlug).success;

    const course = await this.prisma.course.findFirst({
      where: {
        status: "PUBLISHED",
        ...(isUuid ? { id: idOrSlug } : { slug: idOrSlug }),
      },
      include: {
        subject: { select: { slug: true, titleI18n: true, colorHex: true } },
        mappings: { include: { curriculum: { select: { code: true } } } },
        chapters: {
          where: { status: "PUBLISHED" },
          orderBy: { sortOrder: "asc" },
          include: {
            lessons: {
              where: { status: "PUBLISHED" },
              orderBy: { sortOrder: "asc" },
            },
          },
        },
      },
    });

    if (!course) {
      throw new NotFoundException({
        code: "COURSE_NOT_FOUND",
        message: "Published course not found.",
      });
    }

    const progressMap = new Map<string, { status: ProgressStatus; percentComplete: number }>();
    if (scope.learnerProfileId) {
      const lessonIds = course.chapters.flatMap((c) => c.lessons.map((l) => l.id));
      if (lessonIds.length > 0) {
        const progressRows = await this.prisma.learningProgress.findMany({
          where: {
            learnerProfileId: scope.learnerProfileId,
            lessonId: { in: lessonIds },
          },
        });
        for (const p of progressRows) {
          progressMap.set(p.lessonId, { status: p.status, percentComplete: p.percentComplete });
        }
      }
    }

    const summary = mapCourseSummary(course, scope.language, scope.enrolledCourseIds);
    return {
      ...summary,
      curriculumCodes: course.mappings.map((m) => m.curriculum.code),
      chapters: course.chapters.map((ch) => mapChapterDetail(ch, scope.language, progressMap)),
    };
  }

  async enrollInCourse(
    userId: string,
    courseId: string,
    contextIdHeader?: string
  ): Promise<EnrollmentResponse> {
    const scope = await this.resolveScope(userId, undefined, undefined, contextIdHeader);
    if (!scope.learnerProfileId) {
      throw new NotFoundException({ code: "PROFILE_NOT_FOUND", message: "Learner profile missing." });
    }

    const course = await this.prisma.course.findFirst({
      where: { id: courseId, status: "PUBLISHED" },
      select: { id: true },
    });
    if (!course) {
      throw new NotFoundException({
        code: "COURSE_NOT_FOUND",
        message: "Cannot enroll: published course not found.",
      });
    }

    const existing = await this.prisma.enrollment.findUnique({
      where: {
        learnerProfileId_courseId: {
          learnerProfileId: scope.learnerProfileId,
          courseId: course.id,
        },
      },
    });

    if (existing) {
      const updated = await this.prisma.enrollment.update({
        where: { id: existing.id },
        data: { lastAccessedAt: new Date() },
      });
      return {
        id: updated.id,
        courseId: updated.courseId,
        contextId: updated.contextId,
        enrolledAt: updated.enrolledAt.toISOString(),
        alreadyEnrolled: true,
      };
    }

    const created = await this.prisma.enrollment.create({
      data: {
        learnerProfileId: scope.learnerProfileId,
        courseId: course.id,
        contextId: scope.activeContext?.id ?? null,
      },
    });

    return {
      id: created.id,
      courseId: created.courseId,
      contextId: created.contextId,
      enrolledAt: created.enrolledAt.toISOString(),
      alreadyEnrolled: false,
    };
  }

  async unifiedSearch(
    query: UnifiedSearchQuery,
    userId?: string,
    contextIdHeader?: string
  ): Promise<UnifiedSearchResponse> {
    const scope = await this.resolveScope(userId, query.lang, query.contextType, contextIdHeader);
    const needle = query.q.trim().toLowerCase();

    const [subjects, coursesPage, lessonRows] = await Promise.all([
      this.listSubjects({ contextType: scope.contextType ?? undefined, lang: scope.language }, userId, contextIdHeader),
      this.listCourses(
        {
          q: query.q,
          contextType: scope.contextType ?? undefined,
          modality: query.modality,
          lang: scope.language,
          limit: query.limit,
        },
        userId,
        contextIdHeader
      ),
      this.prisma.lesson.findMany({
        where: {
          status: "PUBLISHED",
          ...(query.modality ? { primaryModality: query.modality as LearningModality } : {}),
          chapter: {
            status: "PUBLISHED",
            course: {
              status: "PUBLISHED",
              ...(scope.contextType ? { contextType: scope.contextType } : {}),
            },
          },
        },
        include: {
          chapter: {
            select: {
              course: {
                select: {
                  id: true,
                  slug: true,
                  titleI18n: true,
                  contextType: true,
                  subject: { select: { slug: true } },
                },
              },
            },
          },
        },
      }),
    ]);

    const matchingSubjects = subjects
      .filter(
        (s) =>
          s.slug.toLowerCase().includes(needle) ||
          i18nMatches(s.titleI18n, needle) ||
          s.description.toLowerCase().includes(needle)
      )
      .slice(0, query.limit);

    const matchingLessons = lessonRows
      .filter(
        (ls) =>
          ls.slug.toLowerCase().includes(needle) ||
          i18nMatches(ls.titleI18n, needle) ||
          i18nMatches(ls.summaryI18n, needle)
      )
      .slice(0, query.limit)
      .map((ls) => ({
        ...mapLessonCatalogItem(ls, scope.language),
        courseId: ls.chapter.course.id,
        courseSlug: ls.chapter.course.slug,
        courseTitle: pickI18n(ls.chapter.course.titleI18n, scope.language),
        subjectSlug: ls.chapter.course.subject.slug,
        contextType: ls.chapter.course.contextType,
      }));

    return {
      query: query.q,
      contextType: scope.contextType,
      subjects: matchingSubjects,
      courses: coursesPage.items,
      lessons: matchingLessons,
    };
  }
}
