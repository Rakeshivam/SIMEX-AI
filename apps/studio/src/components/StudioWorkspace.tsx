"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { SimexApiClient, SimexApiError } from "@simex/api-client";
import { WAVE_1_HEART_MANIFEST_SAMPLE, WAVE_1_SIMULATION_BLUEPRINTS } from "@simex/content-schema";
import type {
  StudioDashboardSummary,
  StudioExperienceRow,
  StudioLessonRow,
  StudioReviewRecord,
  UserProfileSummary,
} from "@simex/types";
import { SIMEX_COLORS_DARK } from "@simex/ui";
import { StudioAuthBar } from "./StudioAuthBar";

type StudioTab = "overview" | "lessons" | "binder" | "labs" | "reviews";
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000/v1";

export function StudioWorkspace() {
  const [tab, setTab] = useState<StudioTab>("overview");
  const [token, setToken] = useState<string | undefined>(undefined);
  const [profile, setProfile] = useState<UserProfileSummary | null>(null);
  const [dashboard, setDashboard] = useState<StudioDashboardSummary | null>(null);
  const [lessons, setLessons] = useState<StudioLessonRow[]>([]);
  const [experiences, setExperiences] = useState<StudioExperienceRow[]>([]);
  const [reviews, setReviews] = useState<StudioReviewRecord[]>([]);
  const [banner, setBanner] = useState<string | null>(null);

  // Selected bilingual editor fields
  const [editLessonId, setEditLessonId] = useState<string>("");
  const [titleEn, setTitleEn] = useState("");
  const [titleHi, setTitleHi] = useState("");
  const [summaryEn, setSummaryEn] = useState("");
  const [summaryHi, setSummaryHi] = useState("");
  const [reviewComment, setReviewComment] = useState("");

  const client = useMemo(
    () =>
      new SimexApiClient({
        baseUrl: API_BASE,
        getAccessToken: () => token,
      }),
    [token]
  );

  const canReview = profile?.role === "REVIEWER" || profile?.role === "ADMIN";
  const canAuthor = canReview || profile?.role === "AUTHOR";

  const refreshStudio = useCallback(async () => {
    if (!token || !canAuthor) return;
    try {
      const [dash, ls, exps, revs] = await Promise.all([
        client.getStudioDashboard(),
        client.listStudioLessons(),
        client.listStudioExperiences(),
        client.listStudioReviews(),
      ]);
      setDashboard(dash);
      setLessons(ls);
      setExperiences(exps);
      setReviews(revs);
      if (ls.length > 0 && !editLessonId) {
        const first = ls[0]!;
        setEditLessonId(first.id);
        setTitleEn(first.titleI18n.en);
        setTitleHi(first.titleI18n.hi ?? "");
        setSummaryEn(first.summaryI18n.en);
        setSummaryHi(first.summaryI18n.hi ?? "");
      }
    } catch (err) {
      setBanner(err instanceof SimexApiError ? `${err.code}: ${err.message}` : "Studio API unavailable.");
    }
  }, [client, token, canAuthor, editLessonId]);

  useEffect(() => {
    void refreshStudio();
  }, [refreshStudio]);

  function selectLessonForEdit(row: StudioLessonRow) {
    setEditLessonId(row.id);
    setTitleEn(row.titleI18n.en);
    setTitleHi(row.titleI18n.hi ?? "");
    setSummaryEn(row.summaryI18n.en);
    setSummaryHi(row.summaryI18n.hi ?? "");
  }

  async function handleSaveTranslation(submitForReview: boolean) {
    if (!editLessonId) return;
    setBanner(null);
    try {
      const updated = await client.updateStudioLessonTranslation(editLessonId, {
        titleI18n: { en: titleEn.trim(), ...(titleHi.trim() ? { hi: titleHi.trim() } : {}) },
        summaryI18n: { en: summaryEn.trim(), ...(summaryHi.trim() ? { hi: summaryHi.trim() } : {}) },
        submitForReview,
      });
      setBanner(
        submitForReview
          ? `Submitted "${updated.slug}" for SME Review (IN_REVIEW).`
          : `Saved draft translation for "${updated.slug}".`
      );
      await refreshStudio();
    } catch (err) {
      setBanner(err instanceof SimexApiError ? `${err.code}: ${err.message}` : "Save failed.");
    }
  }

  async function handleReview(entityType: "LESSON" | "EXPERIENCE", entityId: string, decision: "APPROVED" | "CHANGES_REQUESTED") {
    setBanner(null);
    try {
      await client.submitStudioReview({
        entityType,
        entityId,
        decision,
        comment: reviewComment.trim() || undefined,
      });
      setBanner(`Recorded ${decision} review decision.`);
      setReviewComment("");
      await refreshStudio();
    } catch (err) {
      setBanner(err instanceof SimexApiError ? `${err.code}: ${err.message}` : "Review failed.");
    }
  }

  async function handlePublish(entityType: "LESSON" | "EXPERIENCE", entityId: string) {
    setBanner(null);
    try {
      const res = await client.publishStudioContent({
        entityType,
        entityId,
        comment: reviewComment.trim() || undefined,
        overrideGate: false,
      });
      setBanner(
        `Published ${res.entitySlug} (v${res.versionNumber}) · pgvector RAG re-indexed: ${res.ragReindexed ? "YES" : "NO"}`
      );
      await refreshStudio();
    } catch (err) {
      setBanner(err instanceof SimexApiError ? `${err.code}: ${err.message}` : "Publish failed.");
    }
  }

  const cardStyle: React.CSSProperties = {
    backgroundColor: SIMEX_COLORS_DARK.bgSurface,
    border: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
    borderRadius: 16,
    padding: 18,
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "9px 11px",
    borderRadius: 8,
    border: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
    backgroundColor: SIMEX_COLORS_DARK.bgCanvas,
    color: SIMEX_COLORS_DARK.textPrimary,
    fontSize: 13,
  };

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <StudioAuthBar
        onAuthenticated={({ token: t, profile: p }) => {
          setToken(t);
          setProfile(p);
        }}
      />

      {banner && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            backgroundColor: "#1E293B",
            border: "1px solid #38BDF8",
            color: "#BAE6FD",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {banner}
        </div>
      )}

      {/* Navigation Tabs */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {(
          [
            { id: "overview", label: "Overview KPIs" },
            { id: "lessons", label: "EN / HI Lesson Editor" },
            { id: "binder", label: "3D Component Binder" },
            { id: "labs", label: "Virtual Labs Registry" },
            { id: "reviews", label: "SME Review & Publish" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            style={{
              padding: "8px 14px",
              borderRadius: 999,
              border: `1px solid ${tab === item.id ? SIMEX_COLORS_DARK.brandPrimary : SIMEX_COLORS_DARK.borderSubtle}`,
              backgroundColor: tab === item.id ? SIMEX_COLORS_DARK.brandPrimary : SIMEX_COLORS_DARK.bgSurface,
              color: "#FFFFFF",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW KPIs */}
      {tab === "overview" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
          {[
            { label: "Published Lessons", value: dashboard?.publishedLessons ?? 0 },
            { label: "3D/AR Experiences", value: dashboard?.publishedExperiences ?? 0 },
            { label: "Virtual Labs", value: dashboard?.publishedSimulations ?? WAVE_1_SIMULATION_BLUEPRINTS.length },
            { label: "Assessments", value: dashboard?.publishedAssessments ?? 0 },
            { label: "Active RAG Chunks", value: dashboard?.activeRagChunks ?? 0 },
            { label: "Pending SME Reviews", value: dashboard?.pendingReviewItems ?? 0 },
          ].map((kpi) => (
            <div key={kpi.label} style={cardStyle}>
              <div style={{ fontSize: 11, color: SIMEX_COLORS_DARK.textSecondary, fontWeight: 600 }}>{kpi.label}</div>
              <div style={{ fontSize: 28, fontWeight: 800, marginTop: 4 }}>{kpi.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: SIDE-BY-SIDE EN/HI LESSON EDITOR */}
      {tab === "lessons" && (
        <section style={{ ...cardStyle, display: "grid", gap: 14 }}>
          <h3 style={{ margin: 0, fontSize: 16 }}>Side-by-Side Bilingual Editor (EN ↔ हिन्दी)</h3>
          {lessons.length === 0 ? (
            <p style={{ margin: 0, color: SIMEX_COLORS_DARK.textSecondary, fontSize: 13 }}>
              Sign in above with an AUTHOR, REVIEWER, or ADMIN account to load editable PostgreSQL lessons.
            </p>
          ) : (
            <>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {lessons.map((ls) => (
                  <button
                    key={ls.id}
                    type="button"
                    onClick={() => selectLessonForEdit(ls)}
                    style={{
                      padding: "6px 10px",
                      borderRadius: 8,
                      border: `1px solid ${editLessonId === ls.id ? SIMEX_COLORS_DARK.brandAccent : SIMEX_COLORS_DARK.borderSubtle}`,
                      backgroundColor: editLessonId === ls.id ? "#2E1065" : SIMEX_COLORS_DARK.bgCanvas,
                      color: "#FFFFFF",
                      fontSize: 12,
                      cursor: "pointer",
                    }}
                  >
                    {ls.slug} ({ls.status})
                  </button>
                ))}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div style={{ display: "grid", gap: 8 }}>
                  <label style={{ fontSize: 12, fontWeight: 700 }}>English Title</label>
                  <input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} style={inputStyle} />
                  <label style={{ fontSize: 12, fontWeight: 700 }}>English Summary</label>
                  <textarea value={summaryEn} onChange={(e) => setSummaryEn(e.target.value)} rows={4} style={inputStyle} />
                </div>
                <div style={{ display: "grid", gap: 8 }}>
                  <label style={{ fontSize: 12, fontWeight: 700 }}>हिन्दी शीर्षक</label>
                  <input value={titleHi} onChange={(e) => setTitleHi(e.target.value)} style={inputStyle} />
                  <label style={{ fontSize: 12, fontWeight: 700 }}>हिन्दी सारांश</label>
                  <textarea value={summaryHi} onChange={(e) => setSummaryHi(e.target.value)} rows={4} style={inputStyle} />
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => void handleSaveTranslation(false)}
                  style={{
                    padding: "9px 14px",
                    borderRadius: 9,
                    border: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
                    backgroundColor: SIMEX_COLORS_DARK.bgSurfaceElevated,
                    color: "#FFFFFF",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveTranslation(true)}
                  style={{
                    padding: "9px 16px",
                    borderRadius: 9,
                    border: "none",
                    backgroundColor: SIMEX_COLORS_DARK.brandPrimary,
                    color: "#FFFFFF",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Submit for SME Review
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {/* TAB 3: 3D MESH-TO-COMPONENT BINDER */}
      {tab === "binder" && (
        <section style={{ ...cardStyle, display: "grid", gap: 12 }}>
          <h3 style={{ margin: 0, fontSize: 16 }}>3D Mesh ↔ ComponentId Canonical Inspector</h3>
          <div style={{ display: "grid", gap: 8 }}>
            {(experiences.length > 0
              ? experiences[0]!.components
              : WAVE_1_HEART_MANIFEST_SAMPLE.components
            ).map((comp) => (
              <div
                key={comp.componentId}
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  backgroundColor: SIMEX_COLORS_DARK.bgCanvas,
                  border: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
                  display: "flex",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 8,
                  fontSize: 12,
                }}
              >
                <div>
                  <strong>{comp.componentId}</strong> → <code>{comp.meshName}</code> (layer: {comp.layerId})
                </div>
                <span style={{ color: SIMEX_COLORS_DARK.textSecondary }}>
                  {comp.titleI18n.en} · {comp.titleI18n.hi ?? ""}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4: VIRTUAL LABS REGISTRY */}
      {tab === "labs" && (
        <section style={{ ...cardStyle, display: "grid", gap: 10 }}>
          <h3 style={{ margin: 0, fontSize: 16 }}>Deterministic Virtual Labs Registry</h3>
          {WAVE_1_SIMULATION_BLUEPRINTS.map((sim) => (
            <div
              key={sim.slug}
              style={{
                padding: 12,
                borderRadius: 10,
                backgroundColor: SIMEX_COLORS_DARK.bgCanvas,
                border: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
                display: "grid",
                gap: 4,
              }}
            >
              <strong>
                {sim.titleI18n.en} ({sim.domain})
              </strong>
              <code style={{ fontSize: 11, color: "#93C5FD" }}>{sim.formulaDisplay}</code>
            </div>
          ))}
        </section>
      )}

      {/* TAB 5: SME REVIEW QUEUE & PUBLISH + RAG RE-INDEX */}
      {tab === "reviews" && (
        <section style={{ ...cardStyle, display: "grid", gap: 12 }}>
          <h3 style={{ margin: 0, fontSize: 16 }}>SME Review Gate & Publish Pipeline</h3>
          <input
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            placeholder="Optional reviewer note (e.g. Verified NCERT accuracy & Hindi phrasing)"
            style={inputStyle}
          />
          {lessons.map((ls) => (
            <div
              key={ls.id}
              style={{
                padding: 12,
                borderRadius: 10,
                backgroundColor: SIMEX_COLORS_DARK.bgCanvas,
                border: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              <div>
                <strong>{ls.slug}</strong> ·{" "}
                <span style={{ color: SIMEX_COLORS_DARK.brandSoftViolet }}>{ls.status}</span>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button
                  type="button"
                  disabled={!canReview}
                  onClick={() => void handleReview("LESSON", ls.id, "APPROVED")}
                  style={{
                    padding: "6px 10px",
                    borderRadius: 7,
                    border: "none",
                    backgroundColor: SIMEX_COLORS_DARK.semanticSuccess,
                    color: "#FFF",
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: canReview ? "pointer" : "not-allowed",
                  }}
                >
                  Approve
                </button>
                <button
                  type="button"
                  disabled={!canReview}
                  onClick={() => void handleReview("LESSON", ls.id, "CHANGES_REQUESTED")}
                  style={{
                    padding: "6px 10px",
                    borderRadius: 7,
                    border: "none",
                    backgroundColor: "#D97706",
                    color: "#FFF",
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: canReview ? "pointer" : "not-allowed",
                  }}
                >
                  Request Changes
                </button>
                <button
                  type="button"
                  disabled={!canReview}
                  onClick={() => void handlePublish("LESSON", ls.id)}
                  style={{
                    padding: "6px 10px",
                    borderRadius: 7,
                    border: "none",
                    backgroundColor: SIMEX_COLORS_DARK.brandPrimary,
                    color: "#FFF",
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: canReview ? "pointer" : "not-allowed",
                  }}
                >
                  Publish + RAG
                </button>
              </div>
            </div>
          ))}

          {reviews.length > 0 && (
            <div style={{ display: "grid", gap: 6, marginTop: 6 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: SIMEX_COLORS_DARK.textSecondary }}>
                Audit Log ({reviews.length})
              </div>
              {reviews.slice(0, 8).map((r) => (
                <div key={r.id} style={{ fontSize: 12, color: SIMEX_COLORS_DARK.textSecondary }}>
                  [{r.decision}] {r.entityType}:{r.entitySlug} by {r.reviewerRole} · RAG:{" "}
                  {r.ragReindexed ? "yes" : "no"}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
