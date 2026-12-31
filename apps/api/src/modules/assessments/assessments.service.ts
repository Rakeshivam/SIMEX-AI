import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import type {
  AchievementBadge,
  AssessmentDetailResponse,
  AssessmentSummary,
  ConceptFeedbackItem,
  LanguageCode,
  MasteryRecordView,
  ProgressOverviewResponse,
  QuestionReviewItem,
  SubmitAssessmentResult,
} from "@simex/types";
import type { ListAssessmentsQuery, SubmitAssessmentAttemptInput } from "@simex/validation";
import { uuidSchema } from "@simex/validation";
import { PrismaService } from "../../infrastructure/prisma.service";
import { pickI18n } from "../catalog/catalog.mapper";
import { CatalogService } from "../catalog/catalog.service";
import { WAVE_1_ASSESSMENTS_SEED } from "./wave1-assessments-seed";

const CONCEPT_LABELS = new Map<string, { en: string; hi: string }>();
for (const a of WAVE_1_ASSESSMENTS_SEED) {
  for (const q of a.questions) {
    CONCEPT_LABELS.set(q.conceptKey, q.conceptLabelI18n);
  }
}

@Injectable()
export class AssessmentsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(CatalogService) private readonly catalogService: CatalogService
  ) {}

  async listAssessments(
    query: ListAssessmentsQuery,
    userId?: string,
    contextIdHeader?: string
  ): Promise<AssessmentSummary[]> {
    const scope = await this.catalogService.resolveScope(
      userId,
      query.lang,
      query.contextType,
      contextIdHeader
    );

    const rows = await this.prisma.assessment.findMany({
      where: {
        status: "PUBLISHED",
        ...(query.contextType ? { contextType: query.contextType } : {}),
        ...(query.subjectSlug ? { subjectSlug: query.subjectSlug } : {}),
        ...(query.lessonSlug ? { lessonSlug: query.lessonSlug } : {}),
      },
      orderBy: { slug: "asc" },
      include: { _count: { select: { questions: true } } },
    });

    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      lessonSlug: row.lessonSlug,
      experienceSlug: row.experienceSlug,
      subjectSlug: row.subjectSlug,
      contextType: row.contextType,
      assessmentType: row.assessmentType,
      title: pickI18n(row.titleI18n, scope.language),
      description: pickI18n(row.descriptionI18n, scope.language),
      passingPercent: row.passingPercent,
      estimatedMinutes: row.estimatedMinutes,
      questionCount: row._count.questions,
    }));
  }

  async getAssessmentDetail(
    idOrSlug: string,
    opts: { lang?: LanguageCode; userId?: string; contextIdHeader?: string } = {}
  ): Promise<AssessmentDetailResponse> {
    const scope = await this.catalogService.resolveScope(
      opts.userId,
      opts.lang,
      undefined,
      opts.contextIdHeader
    );
    const isUuid = uuidSchema.safeParse(idOrSlug).success;

    const assessment = await this.prisma.assessment.findFirst({
      where: {
        status: "PUBLISHED",
        ...(isUuid ? { id: idOrSlug } : { slug: idOrSlug }),
      },
      include: {
        questions: {
          orderBy: { sortOrder: "asc" },
        },
      },
    });

    if (!assessment) {
      throw new NotFoundException({
        code: "ASSESSMENT_NOT_FOUND",
        message: "Published assessment not found.",
      });
    }

    // Never leak correctIndex or grading keys to client prior to submission.
    return {
      id: assessment.id,
      slug: assessment.slug,
      lessonSlug: assessment.lessonSlug,
      experienceSlug: assessment.experienceSlug,
      subjectSlug: assessment.subjectSlug,
      contextType: assessment.contextType,
      assessmentType: assessment.assessmentType,
      title: pickI18n(assessment.titleI18n, scope.language),
      description: pickI18n(assessment.descriptionI18n, scope.language),
      passingPercent: assessment.passingPercent,
      estimatedMinutes: assessment.estimatedMinutes,
      questionCount: assessment.questions.length,
      questions: assessment.questions.map((q) => {
        const rawOptions = Array.isArray(q.optionsI18n) ? q.optionsI18n : [];
        return {
          id: q.id,
          questionKey: q.questionKey,
          conceptKey: q.conceptKey,
          questionType: q.questionType,
          prompt: pickI18n(q.promptI18n, scope.language),
          options: rawOptions.map((opt) => pickI18n(opt, scope.language)),
          difficulty: q.difficulty,
        };
      }),
    };
  }

  async submitAttempt(
    userId: string,
    assessmentId: string,
    input: SubmitAssessmentAttemptInput
  ): Promise<SubmitAssessmentResult> {
    const scope = await this.catalogService.resolveScope(userId, input.language);
    if (!scope.learnerProfileId) {
      throw new NotFoundException({ code: "PROFILE_NOT_FOUND", message: "Learner profile missing." });
    }

    const assessment = await this.prisma.assessment.findFirst({
      where: { id: assessmentId, status: "PUBLISHED" },
      include: { questions: { orderBy: { sortOrder: "asc" } } },
    });

    if (!assessment || assessment.questions.length === 0) {
      throw new NotFoundException({
        code: "ASSESSMENT_NOT_FOUND",
        message: "Published assessment not found.",
      });
    }

    const answerMap = new Map(input.answers.map((a) => [a.questionId, a.selectedIndex]));
    const reviews: QuestionReviewItem[] = [];
    const conceptStats = new Map<string, { correct: number; total: number }>();
    let correctCount = 0;

    for (const q of assessment.questions) {
      const selectedIndex = answerMap.get(q.id) ?? -1;
      const isCorrect = selectedIndex === q.correctIndex;
      if (isCorrect) correctCount += 1;

      reviews.push({
        questionId: q.id,
        conceptKey: q.conceptKey,
        selectedIndex,
        correctIndex: q.correctIndex,
        isCorrect,
        explanation: pickI18n(q.explanationI18n, scope.language),
      });

      const prev = conceptStats.get(q.conceptKey) ?? { correct: 0, total: 0 };
      conceptStats.set(q.conceptKey, {
        correct: prev.correct + (isCorrect ? 1 : 0),
        total: prev.total + 1,
      });
    }

    const totalCount = assessment.questions.length;
    const scorePercent = Math.round((correctCount / totalCount) * 100);
    const passed = scorePercent >= assessment.passingPercent;

    const conceptFeedback: ConceptFeedbackItem[] = [];
    for (const [conceptKey, stats] of conceptStats.entries()) {
      const labelI18n = CONCEPT_LABELS.get(conceptKey) ?? { en: conceptKey, hi: conceptKey };
      const accuracyPercent = Math.round((stats.correct / stats.total) * 100);
      conceptFeedback.push({
        conceptKey,
        conceptLabel: pickI18n(labelI18n, scope.language),
        correctCount: stats.correct,
        totalCount: stats.total,
        accuracyPercent,
        needsReview: accuracyPercent < 70,
        experienceSlug: assessment.experienceSlug,
      });

      // Rolling weighted concept mastery update
      const existingMastery = await this.prisma.masteryRecord.findUnique({
        where: {
          learnerProfileId_conceptKey: {
            learnerProfileId: scope.learnerProfileId,
            conceptKey,
          },
        },
      });
      const nextAttempts = (existingMastery?.attemptCount ?? 0) + stats.total;
      const nextCorrect = (existingMastery?.correctCount ?? 0) + stats.correct;
      const nextMastery = Math.round((nextCorrect / Math.max(1, nextAttempts)) * 100);

      await this.prisma.masteryRecord.upsert({
        where: {
          learnerProfileId_conceptKey: {
            learnerProfileId: scope.learnerProfileId,
            conceptKey,
          },
        },
        update: {
          masteryScore: nextMastery,
          attemptCount: nextAttempts,
          correctCount: nextCorrect,
          lastPracticedAt: new Date(),
        },
        create: {
          learnerProfileId: scope.learnerProfileId,
          conceptKey,
          conceptLabelI18n: labelI18n as object,
          subjectSlug: assessment.subjectSlug,
          contextType: assessment.contextType,
          experienceSlug: assessment.experienceSlug,
          masteryScore: nextMastery,
          attemptCount: nextAttempts,
          correctCount: nextCorrect,
        },
      });
    }

    const attempt = await this.prisma.assessmentAttempt.create({
      data: {
        assessmentId: assessment.id,
        learnerProfileId: scope.learnerProfileId,
        scorePercent,
        correctCount,
        totalCount,
        passed,
        answersJson: input.answers as object,
        conceptFeedbackJson: conceptFeedback as object,
      },
    });

    let lessonCompleted = false;
    if (passed && assessment.lessonSlug) {
      const lesson = await this.prisma.lesson
        .findFirst({
          where: { slug: assessment.lessonSlug, status: "PUBLISHED" },
          select: { id: true },
        })
        .catch(() => null);
      if (lesson) {
        await this.prisma.learningProgress.upsert({
          where: {
            learnerProfileId_lessonId: {
              learnerProfileId: scope.learnerProfileId,
              lessonId: lesson.id,
            },
          },
          update: {
            status: "COMPLETED",
            percentComplete: 100,
            completedAt: new Date(),
          },
          create: {
            learnerProfileId: scope.learnerProfileId,
            lessonId: lesson.id,
            status: "COMPLETED",
            percentComplete: 100,
            timeSpentSeconds: assessment.estimatedMinutes * 60,
            completedAt: new Date(),
          },
        });
        lessonCompleted = true;
      }
    }

    return {
      attemptId: attempt.id,
      assessmentId: assessment.id,
      assessmentSlug: assessment.slug,
      scorePercent,
      correctCount,
      totalCount,
      passed,
      passingPercent: assessment.passingPercent,
      reviews,
      conceptFeedback,
      lessonCompleted,
    };
  }

  async getMyMasteryOverview(userId: string, lang?: LanguageCode): Promise<ProgressOverviewResponse> {
    const scope = await this.catalogService.resolveScope(userId, lang);
    if (!scope.learnerProfileId) {
      throw new NotFoundException({ code: "PROFILE_NOT_FOUND", message: "Learner profile missing." });
    }

    const [records, attempts] = await Promise.all([
      this.prisma.masteryRecord.findMany({
        where: { learnerProfileId: scope.learnerProfileId },
        orderBy: { masteryScore: "asc" },
      }),
      this.prisma.assessmentAttempt.findMany({
        where: { learnerProfileId: scope.learnerProfileId },
        orderBy: { submittedAt: "desc" },
        take: 10,
        include: { assessment: { select: { slug: true, titleI18n: true } } },
      }),
    ]);

    const mappedRecords: MasteryRecordView[] = records.map((r) => ({
      conceptKey: r.conceptKey,
      conceptLabel: pickI18n(r.conceptLabelI18n, scope.language),
      subjectSlug: r.subjectSlug,
      contextType: r.contextType,
      experienceSlug: r.experienceSlug,
      masteryScore: r.masteryScore,
      attemptCount: r.attemptCount,
      correctCount: r.correctCount,
      lastPracticedAt: r.lastPracticedAt.toISOString(),
    }));

    const overallMasteryPercent =
      mappedRecords.length > 0
        ? Math.round(mappedRecords.reduce((acc, r) => acc + r.masteryScore, 0) / mappedRecords.length)
        : 0;
    const averageScorePercent =
      attempts.length > 0
        ? Math.round(attempts.reduce((acc, a) => acc + a.scorePercent, 0) / attempts.length)
        : 0;
    const strongConceptsCount = mappedRecords.filter((r) => r.masteryScore >= 80).length;
    const weakConcepts = mappedRecords.filter((r) => r.masteryScore < 70);

    const achievements: AchievementBadge[] = [
      {
        id: "first-quiz",
        title: scope.language === "hi" ? "प्रथम जांच पूर्ण" : "First Assessment Completed",
        description:
          scope.language === "hi"
            ? "अपना पहला पाठ प्रश्नोत्तरी पूरा करें।"
            : "Submit your first graded Wave 1 concept check.",
        unlocked: attempts.length >= 1,
      },
      {
        id: "concept-explorer",
        title: scope.language === "hi" ? "विज्ञान दक्षता बैज" : "Mastery Explorer",
        description:
          scope.language === "hi"
            ? "कम से कम 2 अवधारणाओं में 80% से अधिक दक्षता प्राप्त करें।"
            : "Score 80%+ mastery across at least 2 scientific concepts.",
        unlocked: strongConceptsCount >= 2,
      },
      {
        id: "perfect-score",
        title: scope.language === "hi" ? "शत-प्रतिशत सटीकता" : "100% Concept Precision",
        description:
          scope.language === "hi"
            ? "किसी भी प्रश्नोत्तरी में 100% अंक प्राप्त करें।"
            : "Achieve a 100% score on any Wave 1 assessment.",
        unlocked: attempts.some((a) => a.scorePercent === 100),
      },
    ];

    return {
      overallMasteryPercent,
      assessmentsCompleted: attempts.length,
      averageScorePercent,
      strongConceptsCount,
      weakConcepts,
      masteryRecords: mappedRecords,
      recentAttempts: attempts.map((a) => ({
        attemptId: a.id,
        assessmentSlug: a.assessment.slug,
        assessmentTitle: pickI18n(a.assessment.titleI18n, scope.language),
        scorePercent: a.scorePercent,
        passed: a.passed,
        submittedAt: a.submittedAt.toISOString(),
      })),
      achievements,
    };
  }
}
