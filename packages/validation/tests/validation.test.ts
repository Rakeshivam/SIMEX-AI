import { describe, expect, it } from "vitest";
import {
  consentSubmissionSchema,
  createLearningContextSchema,
  cursorPaginationQuerySchema,
  i18nTextSchema,
  listCoursesQuerySchema,
  loginRequestSchema,
  normalizeLearnerIdentifier,
  otpRequestSchema,
  otpVerifySchema,
  registerRequestSchema,
  saveLessonProgressSchema,
  sendAiMessageSchema,
  aiPracticeRequestSchema,
  createAiConversationSchema,
  imageDoubtRequestSchema,
  submitAssessmentAttemptSchema,
  voiceTutorRequestSchema,
  unifiedSearchQuerySchema,
  updateLearningContextSchema,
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

    expect(() => updateLearningContextSchema.parse({})).toThrow();
  });

  it("enforces auth, India-first E.164 phone OTP, and DPDP consent schemas", () => {
    const reg = registerRequestSchema.parse({
      phoneE164: "+919876543210",
      password: "StrongPassword123",
      displayName: "Aarav Sharma",
      preferredLanguage: "hi",
      dateOfBirthYear: 2011,
      guardianContact: "parent@example.com",
    });
    expect(reg.phoneE164).toBe("+919876543210");

    expect(() =>
      registerRequestSchema.parse({
        password: "StrongPassword123",
        displayName: "Missing Contact",
      })
    ).toThrow();

    expect(loginRequestSchema.parse({ identifier: "aarav@example.com", password: "secret" }).identifier).toBe(
      "aarav@example.com"
    );
    expect(otpRequestSchema.parse({ identifier: "+919876543210" }).purpose).toBe("LOGIN");
    expect(otpVerifySchema.parse({ identifier: "+919876543210", code: "123456" }).code).toBe("123456");
    expect(() => otpVerifySchema.parse({ identifier: "+919876543210", code: "12a456" })).toThrow();

    expect(normalizeLearnerIdentifier("9792877907")).toBe("+919792877907");
    expect(normalizeLearnerIdentifier("09792877907")).toBe("+919792877907");
    expect(normalizeLearnerIdentifier(" +91 97928-77907 ")).toBe("+919792877907");
    expect(normalizeLearnerIdentifier("Aarav@Example.COM ")).toBe("aarav@example.com");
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

    expect(listCoursesQuerySchema.parse({ contextType: "SCHOOL", modality: "THREE_D" }).limit).toBe(20);
    expect(() => unifiedSearchQuerySchema.parse({ q: "   " })).toThrow();
    expect(unifiedSearchQuerySchema.parse({ q: "heart", lang: "hi" }).limit).toBe(12);
    const saved = saveLessonProgressSchema.parse({
      percentComplete: 65,
      timeSpentDeltaSeconds: 120,
      lastPositionState: {
        selectedComponentId: "left_ventricle",
        visibleLayerIds: ["chambers", "vessels"],
        animationPlaying: true,
      },
    });
    expect(saved.lastPositionState?.selectedComponentId).toBe("left_ventricle");

    const conv = createAiConversationSchema.parse({ experienceSlug: "human-heart-cutaway", language: "hi" });
    expect(conv.language).toBe("hi");
    const msg = sendAiMessageSchema.parse({
      content: "Explain left ventricle",
      selectedComponentId: "left_ventricle",
      experimentState: {
        simulationSlug: "cardiac-output",
        inputs: { bpm: 72 },
        computedOutputs: { outputLpm: 5.04 },
      },
    });
    expect(msg.experimentState?.computedOutputs.outputLpm).toBe(5.04);
    expect(() => sendAiMessageSchema.parse({ content: "   " })).toThrow();
    expect(aiPracticeRequestSchema.parse({ count: 2 }).count).toBe(2);
    expect(() => aiPracticeRequestSchema.parse({ count: 5 })).toThrow();

    expect(voiceTutorRequestSchema.parse({ transcript: "Explain aorta", language: "hi" }).language).toBe("hi");
    expect(() => voiceTutorRequestSchema.parse({ transcript: "  " })).toThrow();
    expect(() => imageDoubtRequestSchema.parse({ imageBase64: "short" })).toThrow();
    expect(
      submitAssessmentAttemptSchema.parse({
        answers: [{ questionId: "11111111-1111-4111-8111-111111111111", selectedIndex: 0 }],
      }).answers
    ).toHaveLength(1);
  });
});
