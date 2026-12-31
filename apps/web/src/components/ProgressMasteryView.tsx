"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { SimexApiClient } from "@simex/api-client";
import type { LanguageCode, ProgressOverviewResponse } from "@simex/types";
import { SIMEX_COLORS_DARK, SIMEX_COLORS_LIGHT, SIMEX_SPRINT6_COPY } from "@simex/ui";
import { SimexIcon } from "./SimexBrandVisuals";

export interface ProgressMasteryViewProps {
  client: SimexApiClient;
  language: LanguageCode;
  isAuthenticated: boolean;
  onRequestAuth: () => void;
  onOpenExperience: (experienceSlug: string) => void;
}

export function ProgressMasteryView({
  client,
  language,
  isAuthenticated,
  onRequestAuth,
  onOpenExperience,
}: ProgressMasteryViewProps) {
  const copy = SIMEX_SPRINT6_COPY[language];
  const [overview, setOverview] = useState<ProgressOverviewResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadMastery = useCallback(async () => {
    if (!isAuthenticated) return;
    setErrorMsg(null);
    try {
      const data = await client.getMasteryOverview(language);
      setOverview(data);
    } catch {
      setErrorMsg(
        language === "hi"
          ? "दक्षता डेटा उपलब्ध नहीं है — Sprint 6 माइग्रेशन 0005 जांचें।"
          : "Mastery overview unavailable — ensure Sprint 6 migration 0005 & seed ran."
      );
    }
  }, [client, isAuthenticated, language]);

  useEffect(() => {
    void loadMastery();
  }, [loadMastery]);

  if (!isAuthenticated) {
    return (
      <div className="simex-card" style={{ padding: 24, display: "grid", gap: 12 }}>
        <h2 style={{ margin: 0, fontFamily: "var(--font-display)" }}>{copy.masteryTitle}</h2>
        <p style={{ margin: 0, color: SIMEX_COLORS_LIGHT.textSecondary }}>{copy.noAttemptsYet}</p>
        <button
          type="button"
          onClick={onRequestAuth}
          style={{
            justifySelf: "start",
            padding: "10px 18px",
            borderRadius: 10,
            border: "none",
            background: SIMEX_COLORS_LIGHT.brandPrimary,
            color: "#FFFFFF",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      {/* Hero Banner */}
      <section
        className="simex-dark-stage"
        style={{
          borderRadius: 18,
          padding: "20px 24px",
          color: "#FFFFFF",
          border: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
          display: "grid",
          gap: 6,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <SimexIcon name="target" size={20} color="#A78BFA" />
          <h1 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 22 }}>{copy.masteryTitle}</h1>
        </div>
        <p style={{ margin: 0, fontSize: 13, color: "#CBD5E1" }}>{copy.masterySubtitle}</p>
      </section>

      {errorMsg && (
        <div className="simex-card" style={{ padding: 14, color: SIMEX_COLORS_LIGHT.semanticError, fontSize: 13 }}>
          {errorMsg}
        </div>
      )}

      {/* KPI Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
        {[
          { label: copy.overallMasteryLabel, value: `${overview?.overallMasteryPercent ?? 0}%`, color: SIMEX_COLORS_LIGHT.brandPrimary },
          { label: copy.attemptsLabel, value: String(overview?.assessmentsCompleted ?? 0), color: SIMEX_COLORS_LIGHT.brandAccent },
          { label: copy.averageScoreLabel, value: `${overview?.averageScorePercent ?? 0}%`, color: SIMEX_COLORS_LIGHT.semanticSuccess },
        ].map((kpi) => (
          <div key={kpi.label} className="simex-card" style={{ padding: 16, display: "grid", gap: 4 }}>
            <div style={{ fontSize: 12, color: SIMEX_COLORS_LIGHT.textSecondary, fontWeight: 600 }}>{kpi.label}</div>
            <div style={{ fontSize: 26, fontWeight: 800, color: kpi.color, fontFamily: "var(--font-display)" }}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Weak Concepts Remediation */}
      {overview && overview.weakConcepts.length > 0 && (
        <section className="simex-card" style={{ padding: 18, display: "grid", gap: 10 }}>
          <h3 style={{ margin: 0, fontSize: 16 }}>{copy.weakConceptsTitle}</h3>
          <div style={{ display: "grid", gap: 8 }}>
            {overview.weakConcepts.map((wc) => (
              <div
                key={wc.conceptKey}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: "#FFFBEB",
                  border: "1px solid #FDE68A",
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{wc.conceptLabel}</div>
                  <div style={{ fontSize: 12, color: "#92400E" }}>
                    {wc.subjectSlug} · {wc.masteryScore}% ({wc.correctCount}/{wc.attemptCount})
                  </div>
                </div>
                {wc.experienceSlug && (
                  <button
                    type="button"
                    onClick={() => onOpenExperience(wc.experienceSlug!)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: 8,
                      border: "none",
                      background: SIMEX_COLORS_LIGHT.brandPrimary,
                      color: "#FFFFFF",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {copy.reopen3dButton}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Concept Mastery Bars */}
      <section className="simex-card" style={{ padding: 18, display: "grid", gap: 10 }}>
        <h3 style={{ margin: 0, fontSize: 16 }}>{copy.conceptFeedbackTitle}</h3>
        {!overview || overview.masteryRecords.length === 0 ? (
          <div style={{ fontSize: 13, color: SIMEX_COLORS_LIGHT.textSecondary }}>{copy.noAttemptsYet}</div>
        ) : (
          overview.masteryRecords.map((rec) => (
            <div key={rec.conceptKey} style={{ display: "grid", gap: 4 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 600 }}>
                <span>{rec.conceptLabel}</span>
                <span>{rec.masteryScore}%</span>
              </div>
              <div style={{ height: 8, borderRadius: 999, background: "#E5E8F0", overflow: "hidden" }}>
                <div
                  style={{
                    height: "100%",
                    width: `${rec.masteryScore}%`,
                    borderRadius: 999,
                    background:
                      rec.masteryScore >= 80
                        ? SIMEX_COLORS_LIGHT.semanticSuccess
                        : rec.masteryScore >= 70
                        ? SIMEX_COLORS_LIGHT.brandPrimary
                        : "#D97706",
                  }}
                />
              </div>
            </div>
          ))
        )}
      </section>

      {/* Achievements */}
      <section className="simex-card" style={{ padding: 18, display: "grid", gap: 10 }}>
        <h3 style={{ margin: 0, fontSize: 16 }}>{copy.achievementsTitle}</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
          {(overview?.achievements ?? []).map((badge) => (
            <div
              key={badge.id}
              style={{
                padding: 12,
                borderRadius: 12,
                border: `1px solid ${badge.unlocked ? "#86EFAC" : SIMEX_COLORS_LIGHT.borderSubtle}`,
                background: badge.unlocked ? "#ECFDF5" : SIMEX_COLORS_LIGHT.bgSurfaceElevated,
                opacity: badge.unlocked ? 1 : 0.7,
                display: "grid",
                gap: 4,
              }}
            >
              <strong style={{ fontSize: 13 }}>{badge.title}</strong>
              <span style={{ fontSize: 12, color: SIMEX_COLORS_LIGHT.textSecondary }}>{badge.description}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
