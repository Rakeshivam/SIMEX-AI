import { Inject, Injectable } from "@nestjs/common";
import type { HomeRecommendationsResponse, LanguageCode, LearningContextType } from "@simex/types";
import { PrismaService } from "../../infrastructure/prisma.service";
import { mapLessonCatalogItem, pickI18n } from "../catalog/catalog.mapper";
import { CatalogService } from "../catalog/catalog.service";
import { ProfilesService } from "../profiles/profiles.service";

@Injectable()
export class RecommendationsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ProfilesService) private readonly profilesService: ProfilesService,
    @Inject(CatalogService) private readonly catalogService: CatalogService
  ) {}

  async getHomeRecommendations(
    userId: string,
    requestedLang?: LanguageCode,
    contextIdHeader?: string
  ): Promise<HomeRecommendationsResponse> {
    const profile = await this.profilesService.getProfileSummaryByUserId(userId);
    const scope = await this.catalogService.resolveScope(userId, requestedLang, undefined, contextIdHeader);
    const language = scope.language;
    const effectiveContextType: LearningContextType =
      scope.activeContext?.contextType ?? "SCHOOL";

    const waveNotice =
      effectiveContextType === "PROFESSIONAL"
        ? language === "hi"
          ? "प्रोफेशनल प्रशिक्षण मॉड्यूल अगले चरण में आएंगे; अभी स्कूल व इंजीनियरिंग मॉड्यूल सक्रिय हैं।"
          : "Professional modules launch in Wave 2+. Switch context above to explore live School or Engineering modules."
        : null;

    const [subjects, coursesPage, latestProgress, latestEnrollments, immersiveLessons] = await Promise.all([
      this.catalogService.listSubjects({ contextType: effectiveContextType, lang: language }, userId, contextIdHeader),
      this.catalogService.listCourses(
        { contextType: effectiveContextType, lang: language, limit: 12 },
        userId,
        contextIdHeader
      ),
      this.prisma.learningProgress.findMany({
        where: { learnerProfileId: profile.id },
        orderBy: { updatedAt: "desc" },
        take: 3,
        include: {
          lesson: {
            include: {
              chapter: {
                include: {
                  course: { select: { id: true, slug: true, titleI18n: true } },
                },
              },
            },
          },
        },
      }),
      this.prisma.enrollment.findMany({
        where: { learnerProfileId: profile.id },
        orderBy: { lastAccessedAt: "desc" },
        take: 4,
        include: {
          course: { select: { slug: true, titleI18n: true } },
        },
      }),
      this.prisma.lesson.findMany({
        where: {
          status: "PUBLISHED",
          OR: [{ supports3d: true }, { supportsAr: true }, { supportsSimulation: true }],
          chapter: {
            status: "PUBLISHED",
            course: {
              status: "PUBLISHED",
              contextType: effectiveContextType,
            },
          },
        },
        take: 4,
        orderBy: { sortOrder: "asc" },
        include: {
          chapter: {
            select: {
              course: {
                select: {
                  slug: true,
                  titleI18n: true,
                  subject: { select: { colorHex: true } },
                },
              },
            },
          },
        },
      }),
    ]);

    const progressItem = latestProgress[0];
    const enrolledFallback = latestEnrollments[0];
    let continueLearning: HomeRecommendationsResponse["continueLearning"] = null;

    if (progressItem) {
      continueLearning = {
        courseId: progressItem.lesson.chapter.course.id,
        courseSlug: progressItem.lesson.chapter.course.slug,
        courseTitle: pickI18n(progressItem.lesson.chapter.course.titleI18n, language),
        lessonId: progressItem.lesson.id,
        lessonTitle: pickI18n(progressItem.lesson.titleI18n, language),
        primaryModality: progressItem.lesson.primaryModality,
        percentComplete: progressItem.percentComplete,
      };
    } else if (enrolledFallback) {
      continueLearning = {
        courseId: enrolledFallback.courseId,
        courseSlug: enrolledFallback.course.slug,
        courseTitle: pickI18n(enrolledFallback.course.titleI18n, language),
        lessonId: enrolledFallback.courseId,
        lessonTitle: language === "hi" ? "अध्याय आरंभ करें" : "Start First Lesson",
        primaryModality: "THREE_D",
        percentComplete: 0,
      };
    }

    const totalSecondsToday = latestProgress.reduce((sum, p) => sum + p.timeSpentSeconds, 0);

    const recentActivity: HomeRecommendationsResponse["recentActivity"] = [
      ...latestProgress.map((p) => ({
        type: "PROGRESS" as const,
        title: pickI18n(p.lesson.titleI18n, language),
        subtitle: `${Math.round(p.percentComplete)}% · ${pickI18n(p.lesson.chapter.course.titleI18n, language)}`,
        occurredAt: p.updatedAt.toISOString(),
      })),
      ...latestEnrollments.map((e) => ({
        type: "ENROLLMENT" as const,
        title: pickI18n(e.course.titleI18n, language),
        subtitle: language === "hi" ? "कोर्स में पंजीकृत" : "Enrolled in course",
        occurredAt: e.lastAccessedAt.toISOString(),
      })),
    ]
      .sort((a, b) => (a.occurredAt < b.occurredAt ? 1 : -1))
      .slice(0, 5);

    return {
      activeContext: scope.activeContext,
      language,
      waveNotice,
      dailyGoal: {
        targetMinutes: profile.dailyGoalMinutes,
        completedMinutesToday: Math.round(totalSecondsToday / 60),
        streakCount: profile.streakCount,
      },
      continueLearning,
      subjectShortcuts: subjects,
      recommendedCourses: coursesPage.items,
      immersiveHighlights: immersiveLessons.map((ls) => ({
        ...mapLessonCatalogItem(ls, language),
        courseSlug: ls.chapter.course.slug,
        courseTitle: pickI18n(ls.chapter.course.titleI18n, language),
        subjectColorHex: ls.chapter.course.subject.colorHex,
      })),
      recentActivity,
    };
  }
}
