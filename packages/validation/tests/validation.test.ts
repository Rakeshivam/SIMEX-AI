import { describe, expect, it } from "vitest";
import {
  consentSubmissionSchema,
  createLearningContextSchema,
  cursorPaginationQuerySchema,
  i18nTextSchema,
  updateProfileSchema,
} from "../src";

describe("@simex/validation", () => {
  it("validates bilingual I18nText and rejects whitespace Hindi overrides", () => {
    expect(i18nTextSchema.parse({ en: "Human Heart", hi: "मानव हृदय" })).toEqual({
      en: "Human Heart",
      hi: "मानव हृदय",
    });

    expect(() => i18nTextSchema.parse({ en: "Human Heart", hi: "   " })).toThrow();
  });

  it("validates Wave 1 School & College contexts plus future Professional context", () => {
    const school = createLearningContextSchema.parse({
      contextType: "SCHOOL",
      label: "Class 10 CBSE",
      boardOrUniversity: "CBSE / NCERT",
      gradeOrSemester: "Class 10",
      preferredLanguage: "hi",
      isDefault: true,
    });
    expect(school.contextType).toBe("SCHOOL");

    const college = createLearningContextSchema.parse({
      contextType: "COLLEGE",
      label: "B.Tech Year 1",
      boardOrUniversity: "Engineering Foundation",
      gradeOrSemester: "Semester 1",
    });
    expect(college.preferredLanguage).toBe("en");
  });

  it("enforces cursor pagination caps and daily goal bounds", () => {
    expect(cursorPaginationQuerySchema.parse({}).limit).toBe(20);
    expect(() => cursorPaginationQuerySchema.parse({ limit: 100 })).toThrow();
    expect(() => updateProfileSchema.parse({ dailyGoalMinutes: 2 })).toThrow();
    expect(
      consentSubmissionSchema.parse({
        consentType: "MINOR_GUARDIAN",
        version: "2026.1",
        granted: true,
      }).granted
    ).toBe(true);
  });
});
