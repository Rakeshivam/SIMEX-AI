import {
  resolveWaveStatus,
  type ChapterDetail,
  type CourseSummary,
  type I18nText,
  type LanguageCode,
  type LearningContextType,
  type LearningModality,
  type LessonCatalogItem,
  type ProgressStatus,
  type SubjectSummary,
  type SubscriptionTier,
  type DifficultyLevel,
} from "@simex/types";

export function parseI18nJson(raw: unknown): I18nText {
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    const en = typeof obj.en === "string" ? obj.en : "";
    const hi = typeof obj.hi === "string" ? obj.hi : undefined;
    return hi ? { en, hi } : { en };
  }
  return { en: "" };
}

export function pickI18n(raw: unknown, lang: LanguageCode): string {
  const parsed = parseI18nJson(raw);
  if (lang === "hi" && parsed.hi && parsed.hi.trim().length > 0) {
    return parsed.hi;
  }
  return parsed.en;
}

export function i18nMatches(raw: unknown, normalizedNeedle: string): boolean {
  const parsed = parseI18nJson(raw);
  return (
    parsed.en.toLowerCase().includes(normalizedNeedle) ||
    (parsed.hi ? parsed.hi.toLowerCase().includes(normalizedNeedle) : false)
  );
}

export function mapSubjectSummary(
  row: {
    id: string;
    slug: string;
    titleI18n: unknown;
    descriptionI18n: unknown;
    iconKey: string;
    colorHex: string;
    supportedContexts: LearningContextType[];
    courses?: Array<{ id: string }>;
    _count?: { courses: number };
  },
  lang: LanguageCode
): SubjectSummary {
  const titleI18n = parseI18nJson(row.titleI18n);
  return {
    id: row.id,
    slug: row.slug,
    title: pickI18n(titleI18n, lang),
    description: pickI18n(row.descriptionI18n, lang),
    titleI18n,
    iconKey: row.iconKey,
    colorHex: row.colorHex,
    supportedContexts: row.supportedContexts,
    courseCount: row.courses ? row.courses.length : (row._count?.courses ?? 0),
  };
}

export function mapLessonCatalogItem(
  row: {
    id: string;
    slug: string;
    titleI18n: unknown;
    summaryI18n: unknown;
    primaryModality: LearningModality;
    estimatedMinutes: number;
    supports3d: boolean;
    supportsAr: boolean;
    supportsSimulation: boolean;
    experienceSlug: string | null;
    simulationSlug: string | null;
    requiredTier: SubscriptionTier;
  },
  lang: LanguageCode,
  progress?: { status: ProgressStatus; percentComplete: number }
): LessonCatalogItem {
  const titleI18n = parseI18nJson(row.titleI18n);
  return {
    id: row.id,
    slug: row.slug,
    title: pickI18n(titleI18n, lang),
    summary: pickI18n(row.summaryI18n, lang),
    titleI18n,
    primaryModality: row.primaryModality,
    estimatedMinutes: row.estimatedMinutes,
    supports3d: row.supports3d,
    supportsAr: row.supportsAr,
    supportsSimulation: row.supportsSimulation,
    experienceSlug: row.experienceSlug,
    simulationSlug: row.simulationSlug,
    requiredTier: row.requiredTier,
    progressStatus: progress?.status ?? "NOT_STARTED",
    percentComplete: progress?.percentComplete ?? 0,
  };
}

export function mapCourseSummary(
  row: {
    id: string;
    slug: string;
    subjectId: string;
    contextType: LearningContextType;
    difficulty: DifficultyLevel;
    requiredTier: SubscriptionTier;
    titleI18n: unknown;
    summaryI18n: unknown;
    thumbnailKey: string | null;
    subject: {
      slug: string;
      titleI18n: unknown;
      colorHex: string;
    };
    chapters: Array<{
      id: string;
      lessons: Array<{
        primaryModality: LearningModality;
        estimatedMinutes: number;
      }>;
    }>;
  },
  lang: LanguageCode,
  enrolledCourseIds: Set<string>
): CourseSummary {
  const titleI18n = parseI18nJson(row.titleI18n);
  const modalitiesSet = new Set<LearningModality>();
  let lessonCount = 0;
  let totalMinutes = 0;

  for (const ch of row.chapters) {
    for (const ls of ch.lessons) {
      lessonCount += 1;
      totalMinutes += ls.estimatedMinutes;
      modalitiesSet.add(ls.primaryModality);
    }
  }

  return {
    id: row.id,
    slug: row.slug,
    subjectId: row.subjectId,
    subjectSlug: row.subject.slug,
    subjectTitle: pickI18n(row.subject.titleI18n, lang),
    subjectColorHex: row.subject.colorHex,
    contextType: row.contextType,
    waveStatus: resolveWaveStatus(row.contextType),
    difficulty: row.difficulty,
    requiredTier: row.requiredTier,
    title: pickI18n(titleI18n, lang),
    summary: pickI18n(row.summaryI18n, lang),
    titleI18n,
    thumbnailKey: row.thumbnailKey,
    chapterCount: row.chapters.length,
    lessonCount,
    totalMinutes,
    isEnrolled: enrolledCourseIds.has(row.id),
    modalities: Array.from(modalitiesSet),
  };
}

export function mapChapterDetail(
  ch: {
    id: string;
    slug: string;
    titleI18n: unknown;
    sortOrder: number;
    estimatedMinutes: number;
    lessons: Array<{
      id: string;
      slug: string;
      titleI18n: unknown;
      summaryI18n: unknown;
      primaryModality: LearningModality;
      estimatedMinutes: number;
      supports3d: boolean;
      supportsAr: boolean;
      supportsSimulation: boolean;
      experienceSlug: string | null;
      simulationSlug: string | null;
      requiredTier: SubscriptionTier;
    }>;
  },
  lang: LanguageCode,
  progressByLessonId: Map<string, { status: ProgressStatus; percentComplete: number }>
): ChapterDetail {
  const titleI18n = parseI18nJson(ch.titleI18n);
  return {
    id: ch.id,
    slug: ch.slug,
    title: pickI18n(titleI18n, lang),
    titleI18n,
    sortOrder: ch.sortOrder,
    estimatedMinutes: ch.estimatedMinutes,
    lessons: ch.lessons.map((ls) => mapLessonCatalogItem(ls, lang, progressByLessonId.get(ls.id))),
  };
}
