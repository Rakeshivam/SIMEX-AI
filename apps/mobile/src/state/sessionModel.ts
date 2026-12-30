import { SimexApiClient } from "@simex/api-client";
import type { CourseSummary, LanguageCode, LearningContextType } from "@simex/types";
import type { CreateLearningContextInput } from "@simex/validation";

export interface MobileContextPreset {
  contextType: LearningContextType;
  priorityTag: "Primary Pilot" | "Secondary Pilot" | "Wave 2+";
  input: CreateLearningContextInput;
}

export function getWave1ContextPresets(language: LanguageCode): MobileContextPreset[] {
  return [
    {
      contextType: "SCHOOL",
      priorityTag: "Primary Pilot",
      input: {
        contextType: "SCHOOL",
        label: "Class 10 CBSE",
        boardOrUniversity: "CBSE / NCERT",
        gradeOrSemester: "Class 10",
        streamOrRole: "Science & Math",
        preferredLanguage: language,
        isDefault: true,
      },
    },
    {
      contextType: "COLLEGE",
      priorityTag: "Secondary Pilot",
      input: {
        contextType: "COLLEGE",
        label: "Engineering Year 1",
        boardOrUniversity: "B.Tech Foundation",
        gradeOrSemester: "Semester 1",
        streamOrRole: "Engineering Physics",
        preferredLanguage: language,
        isDefault: false,
      },
    },
    {
      contextType: "PROFESSIONAL",
      priorityTag: "Wave 2+",
      input: {
        contextType: "PROFESSIONAL",
        label: "Industry Preview",
        boardOrUniversity: "SIMEX Wave 2+",
        gradeOrSemester: "Early Access",
        streamOrRole: "Technical Procedures",
        preferredLanguage: language,
        isDefault: false,
      },
    },
  ];
}

export function filterMobileCourses(
  courses: CourseSummary[],
  opts: { labsOnly?: boolean; subjectSlug?: string; searchQuery?: string }
): CourseSummary[] {
  const needle = opts.searchQuery?.trim().toLowerCase() ?? "";
  return courses.filter((course) => {
    if (opts.labsOnly && !course.modalities.includes("SIMULATION")) {
      return false;
    }
    if (opts.subjectSlug && opts.subjectSlug !== "ALL" && course.subjectSlug !== opts.subjectSlug) {
      return false;
    }
    if (needle.length > 0) {
      const hit =
        course.title.toLowerCase().includes(needle) ||
        course.summary.toLowerCase().includes(needle) ||
        course.subjectTitle.toLowerCase().includes(needle) ||
        course.titleI18n.en.toLowerCase().includes(needle) ||
        (course.titleI18n.hi ? course.titleI18n.hi.toLowerCase().includes(needle) : false);
      if (!hit) return false;
    }
    return true;
  });
}

export function createMobileApiClient(
  getAccessToken?: () => string | undefined,
  getActiveContextId?: () => string | undefined
): SimexApiClient {
  const baseUrl = process.env.EXPO_PUBLIC_API_BASE_URL || "http://10.0.2.2:4000/v1";
  return new SimexApiClient({
    baseUrl,
    getAccessToken,
    getActiveContextId,
  });
}
