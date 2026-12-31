"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { SimexApiClient } from "@simex/api-client";
import { SimexApiError } from "@simex/api-client";
import type {
  AssessmentDetailResponse,
  LanguageCode,
  SubmitAssessmentResult,
} from "@simex/types";
import { SIMEX_COLORS_LIGHT, SIMEX_SPRINT6_COPY } from "@simex/ui";

export interface AssessmentQuizPanelProps {
  client: SimexApiClient;
  language: LanguageCode;
  isAuthenticated: boolean;
  lessonSlug?: string;
  experienceSlug?: string;
  onRequestAuth?: () => void;
  onCompleted?: (result: SubmitAssessmentResult) => void;
}

export function AssessmentQuizPanel({
  client,
  language,
  isAuthenticated,
  lessonSlug,
  experienceSlug,
  onRequestAuth,
  onCompleted,
}: AssessmentQuizPanelProps) {
  const copy = SIMEX_SPRINT6_COPY[language];
  const [assessment, setAssessment] = useState<AssessmentDetailResponse | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<SubmitAssessmentResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadQuiz = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    setResult(null);
    setAnswers({});
    try {
      const list = await client.listAssessments({
        lessonSlug: lessonSlug ?? undefined,
        lang: language,
      });
      const target =
        list.find((a) => a.lessonSlug === lessonSlug) ??
        list.find((a) => a.experienceSlug === experienceSlug) ??
        list[0];
      if (!target) {
        setAssessment(null);
        return;
      }
      const detail = await client.getAssessmentDetail(target.slug, language);
      setAssessment(detail);
    } catch {
      setAssessment(null);
      setErrorMsg(
        language === "hi"
          ? "प्रश्नोत्तरी लोड नहीं हो सकी — Sprint 6 माइग्रेशन 0005 और सीड जांचें।"
          : "Could not load quiz — run Sprint 6 migration 0005 & seed on apps/api."
      );
    } finally {
      setLoading(false);
    }
  }, [client, lessonSlug, experienceSlug, language]);

  useEffect(() => {
    void loadQuiz();
  }, [loadQuiz]);

  async function handleSubmit() {
    if (!assessment) return;
    if (!isAuthenticated) {
      onRequestAuth?.();
      setErrorMsg(
        language === "hi"
          ? "उत्तर जांचने और दक्षता रिकॉर्ड सहेजने के लिए कृपया लॉगिन करें।"
          : "Sign in to grade your quiz server-side and track concept mastery."
      );
      return;
    }

    const answerList = assessment.questions
      .filter((q) => answers[q.id] !== undefined)
      .map((q) => ({ questionId: q.id, selectedIndex: answers[q.id]! }));
    if (answerList.length === 0) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const graded = await client.submitAssessmentAttempt(assessment.id, {
        answers: answerList,
        language,
      });
      setResult(graded);
      onCompleted?.(graded);
    } catch (err) {
      setErrorMsg(err instanceof SimexApiError ? `${err.code}: ${err.message}` : "Quiz submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div style={{ fontSize: 12, color: SIMEX_COLORS_LIGHT.textSecondary }}>Loading assessment...</div>;
  }

  if (!assessment) {
    return (
      <div style={{ fontSize: 12, color: SIMEX_COLORS_LIGHT.textSecondary, lineHeight: 1.5 }}>
        {errorMsg ?? copy.noAttemptsYet}
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 10, fontSize: 13 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <strong>{assessment.title}</strong>
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            padding: "2px 8px",
            borderRadius: 999,
            background: "#EEF2FF",
            color: SIMEX_COLORS_LIGHT.brandPrimaryDark,
          }}
        >
          {assessment.questionCount} Q · {assessment.passingPercent}% pass
        </span>
      </div>

      {errorMsg && (
        <div style={{ fontSize: 12, color: SIMEX_COLORS_LIGHT.semanticError, fontWeight: 600 }}>{errorMsg}</div>
      )}

      {assessment.questions.map((q, qIdx) => {
        const review = result?.reviews.find((r) => r.questionId === q.id);
        return (
          <div
            key={q.id}
            style={{
              padding: 10,
              borderRadius: 10,
              background: SIMEX_COLORS_LIGHT.bgSurfaceElevated,
              display: "grid",
              gap: 6,
            }}
          >
            <div style={{ fontWeight: 700, fontSize: 12 }}>
              {qIdx + 1}. {q.prompt}
            </div>
            {q.options.map((opt, idx) => {
              const selected = answers[q.id] === idx;
              const isCorrectChoice = review && idx === review.correctIndex;
              const isWrongSelection = review && selected && !review.isCorrect;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={Boolean(result)}
                  onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                  style={{
                    textAlign: "left",
                    padding: "7px 9px",
                    borderRadius: 8,
                    fontSize: 12,
                    cursor: result ? "default" : "pointer",
                    border: `1px solid ${
                      isCorrectChoice
                        ? SIMEX_COLORS_LIGHT.semanticSuccess
                        : isWrongSelection
                        ? SIMEX_COLORS_LIGHT.semanticError
                        : selected
                        ? SIMEX_COLORS_LIGHT.brandPrimary
                        : SIMEX_COLORS_LIGHT.borderSubtle
                    }`,
                    background: isCorrectChoice
                      ? "#ECFDF5"
                      : isWrongSelection
                      ? "#FEF2F2"
                      : selected
                      ? "#EEF2FF"
                      : "#FFFFFF",
                  }}
                >
                  {opt}
                </button>
              );
            })}
            {review && (
              <div style={{ fontSize: 11, color: review.isCorrect ? SIMEX_COLORS_LIGHT.semanticSuccess : SIMEX_COLORS_LIGHT.semanticError }}>
                {review.explanation}
              </div>
            )}
          </div>
        );
      })}

      {result ? (
        <div
          style={{
            padding: 12,
            borderRadius: 12,
            background: result.passed ? "#ECFDF5" : "#FFFBEB",
            border: `1px solid ${result.passed ? "#A7F3D0" : "#FDE68A"}`,
            display: "grid",
            gap: 8,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
            <span>
              {result.passed ? copy.passedBadge : copy.reviewNeededBadge}: {result.scorePercent}% (
              {result.correctCount}/{result.totalCount})
            </span>
          </div>
          <div style={{ fontSize: 11, fontWeight: 700, color: SIMEX_COLORS_LIGHT.textSecondary }}>
            {copy.conceptFeedbackTitle}
          </div>
          <div style={{ display: "grid", gap: 4 }}>
            {result.conceptFeedback.map((cf) => (
              <div key={cf.conceptKey} style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                <span>{cf.conceptLabel}</span>
                <strong style={{ color: cf.needsReview ? SIMEX_COLORS_LIGHT.semanticError : SIMEX_COLORS_LIGHT.semanticSuccess }}>
                  {cf.accuracyPercent}%
                </strong>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void loadQuiz()}
            style={{
              padding: "8px 12px",
              borderRadius: 9,
              border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
              background: "#FFFFFF",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {copy.retakeQuiz}
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={submitting || Object.keys(answers).length === 0}
          onClick={() => void handleSubmit()}
          style={{
            padding: "9px 14px",
            borderRadius: 10,
            border: "none",
            background: SIMEX_COLORS_LIGHT.brandPrimary,
            color: "#FFFFFF",
            fontWeight: 700,
            fontSize: 13,
            cursor: submitting ? "wait" : "pointer",
          }}
        >
          {copy.submitQuiz}
        </button>
      )}
    </div>
  );
}
