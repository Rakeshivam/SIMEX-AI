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
import { SIMEX_BRAND, SIMEX_COLORS_DARK } from "@simex/ui";
import { StudioAuthModal, isCmsAuthorizedRole } from "./StudioAuthBar";
import {
  StudioBlueprintArt,
  StudioIcon,
  type StudioIconName,
  StudioLogoMark,
} from "./StudioVisuals";

type StudioTab = "overview" | "lessons" | "binder" | "labs" | "reviews";
const STUDIO_ROLES = ["AUTHOR", "REVIEWER", "SME", "ADMIN"] as const;
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000/v1";

const NAV_ITEMS: Array<{ id: StudioTab; label: string; icon: StudioIconName; subtitle: string }> = [
  { id: "overview", label: "Overview KPIs", icon: "dashboard", subtitle: "Wave 1 production telemetry & gate readiness" },
  { id: "lessons", label: "EN / HI Lesson Editor", icon: "translate", subtitle: "Side-by-side bilingual copy & SME submission" },
  { id: "binder", label: "3D Component Binder", icon: "cube", subtitle: "GLB mesh names mapped to canonical componentIds" },
  { id: "labs", label: "Virtual Labs Registry", icon: "flask", subtitle: "Deterministic Physics, Chemistry & Engineering formulas" },
  { id: "reviews", label: "SME Review & Publish", icon: "shield", subtitle: "Approval gates, version history & pgvector RAG trigger" },
];

const STATUS_BADGE_STYLE: Record<string, { bg: string; color: string; border: string }> = {
  PUBLISHED: { bg: "rgba(22, 163, 106, 0.16)", color: "#6EE7B7", border: "rgba(22, 163, 106, 0.42)" },
  APPROVED: { bg: "rgba(56, 189, 248, 0.16)", color: "#7DD3FC", border: "rgba(56, 189, 248, 0.4)" },
  IN_REVIEW: { bg: "rgba(233, 162, 59, 0.16)", color: "#FCD34D", border: "rgba(233, 162, 59, 0.42)" },
  DRAFT: { bg: "rgba(148, 163, 184, 0.14)", color: "#CBD5E1", border: "rgba(148, 163, 184, 0.3)" },
  CHANGES_REQUESTED: { bg: "rgba(220, 76, 76, 0.16)", color: "#FCA5A5", border: "rgba(220, 76, 76, 0.42)" },
};

function StatusBadge({ status }: { status: string }) {
  const tone = STATUS_BADGE_STYLE[status] ?? STATUS_BADGE_STYLE.DRAFT!;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "3px 9px",
        borderRadius: 999,
        fontSize: 10.5,
        fontWeight: 700,
        letterSpacing: "0.03em",
        background: tone.bg,
        color: tone.color,
        border: `1px solid ${tone.border}`,
      }}
    >
      {status}
    </span>
  );
}

export function StudioWorkspace() {
  const [tab, setTab] = useState<StudioTab>("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [token, setToken] = useState<string | undefined>(undefined);
  const [profile, setProfile] = useState<UserProfileSummary | null>(null);
  const [dashboard, setDashboard] = useState<StudioDashboardSummary | null>(null);
  const [lessons, setLessons] = useState<StudioLessonRow[]>([]);
  const [experiences, setExperiences] = useState<StudioExperienceRow[]>([]);
  const [reviews, setReviews] = useState<StudioReviewRecord[]>([]);
  const [banner, setBanner] = useState<string | null>(null);
  const [activeCompId, setActiveCompId] = useState<string | null>("left_ventricle");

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
  const canAuthor = isCmsAuthorizedRole(profile?.role);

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

  async function handleReview(
    entityType: "LESSON" | "EXPERIENCE",
    entityId: string,
    decision: "APPROVED" | "CHANGES_REQUESTED"
  ) {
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

  function handleSignOut() {
    setToken(undefined);
    setProfile(null);
    setDashboard(null);
    setLessons([]);
    setExperiences([]);
    setReviews([]);
    setBanner(null);
  }

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === tab) ?? NAV_ITEMS[0]!;
  const needle = searchQuery.trim().toLowerCase();

  const filteredLessons = lessons.filter(
    (ls) =>
      !needle ||
      ls.slug.toLowerCase().includes(needle) ||
      ls.titleI18n.en.toLowerCase().includes(needle) ||
      (ls.titleI18n.hi ?? "").toLowerCase().includes(needle)
  );

  const binderComponents = (
    experiences.length > 0 ? experiences[0]!.components : WAVE_1_HEART_MANIFEST_SAMPLE.components
  ).filter(
    (c) =>
      !needle ||
      c.componentId.toLowerCase().includes(needle) ||
      c.meshName.toLowerCase().includes(needle) ||
      c.titleI18n.en.toLowerCase().includes(needle)
  );

  const filteredLabs = WAVE_1_SIMULATION_BLUEPRINTS.filter(
    (sim) =>
      !needle ||
      sim.slug.toLowerCase().includes(needle) ||
      sim.domain.toLowerCase().includes(needle) ||
      sim.titleI18n.en.toLowerCase().includes(needle)
  );

  const kpiItems: Array<{
    label: string;
    value: string | number;
    icon: StudioIconName;
    accent: string;
    note: string;
  }> = [
    {
      label: "Published Lessons",
      value: dashboard ? dashboard.publishedLessons : "—",
      icon: "book",
      accent: "#60A5FA",
      note: dashboard ? "Live PostgreSQL" : "Staff sign-in required",
    },
    {
      label: "3D / AR Experiences",
      value: dashboard ? dashboard.publishedExperiences : "—",
      icon: "cube",
      accent: "#A78BFA",
      note: dashboard ? "Versioned GLB manifests" : "Staff sign-in required",
    },
    {
      label: "Virtual Labs",
      value: dashboard?.publishedSimulations ?? WAVE_1_SIMULATION_BLUEPRINTS.length,
      icon: "flask",
      accent: "#34D399",
      note: dashboard ? "Server verified" : "Wave 1 blueprint count",
    },
    {
      label: "Assessments",
      value: dashboard ? dashboard.publishedAssessments : "—",
      icon: "check",
      accent: "#38BDF8",
      note: dashboard ? "Server-graded quizzes" : "Staff sign-in required",
    },
    {
      label: "Active RAG Chunks",
      value: dashboard ? dashboard.activeRagChunks : "—",
      icon: "database",
      accent: "#C084FC",
      note: dashboard ? "pgvector(1536) EN/HI" : "Staff sign-in required",
    },
    {
      label: "Pending SME Reviews",
      value: dashboard ? dashboard.pendingReviewItems : "—",
      icon: "clock",
      accent: "#FBBF24",
      note: dashboard ? "Awaiting approval gate" : "Staff sign-in required",
    },
  ];

  return (
    <div className="studio-layout" style={{ minHeight: "100vh", display: "flex", background: "#0E111A" }}>
      {/* Left Fixed CMS Navigation Rail */}
      <aside
        className="studio-sidebar"
        style={{
          width: 262,
          minHeight: "100vh",
          background: "#090C14",
          borderRight: "1px solid #232C42",
          padding: "22px 16px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: 24,
          flexShrink: 0,
        }}
      >
        <div style={{ display: "grid", gap: 22 }}>
          {/* Brand Lockup */}
          <div style={{ display: "flex", alignItems: "center", gap: 11, paddingLeft: 4 }}>
            <StudioLogoMark size={36} />
            <div>
              <div
                style={{
                  fontFamily: "var(--font-display), sans-serif",
                  fontWeight: 800,
                  fontSize: 16,
                  letterSpacing: "-0.02em",
                  color: "#FFFFFF",
                }}
              >
                {SIMEX_BRAND.name} STUDIO
              </div>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: "#A78BFA", letterSpacing: "0.06em" }}>
                INTERNAL CMS · WAVE 1
              </div>
            </div>
          </div>

          {/* Primary CMS Navigation */}
          <div style={{ display: "grid", gap: 6 }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: "#64748B", letterSpacing: "0.08em", paddingLeft: 10 }}>
              CONTENT PIPELINE
            </div>
            <nav aria-label="SIMEX AI Studio Navigation" style={{ display: "grid", gap: 4 }}>
              {NAV_ITEMS.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`studio-nav-btn ${active ? "studio-nav-btn-active" : ""}`}
                  >
                    <StudioIcon
                      name={item.icon}
                      size={17}
                      color={active ? "#A78BFA" : "#8D99B3"}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* RBAC Role Pills */}
          <div
            className="studio-card"
            style={{ padding: 13, background: "#0F1422", display: "grid", gap: 9 }}
          >
            <div style={{ fontSize: 10.5, fontWeight: 700, color: "#8D99B3", letterSpacing: "0.07em" }}>
              ROLE ACCESS GATES
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {STUDIO_ROLES.map((role) => {
                const isActive = profile?.role === role;
                return (
                  <span
                    key={role}
                    style={{
                      padding: "4px 9px",
                      borderRadius: 999,
                      fontSize: 10.5,
                      fontWeight: 700,
                      background: isActive ? "rgba(22, 163, 106, 0.2)" : "rgba(255,255,255,0.04)",
                      border: `1px solid ${isActive ? "rgba(22, 163, 106, 0.55)" : "#232C42"}`,
                      color: isActive ? "#6EE7B7" : "#94A3B8",
                    }}
                  >
                    {role}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Environment Footer */}
        <div
          style={{
            padding: 12,
            borderRadius: 12,
            background: "rgba(65, 105, 225, 0.1)",
            border: "1px solid rgba(65, 105, 225, 0.25)",
            fontSize: 11.5,
            color: "#CBD5E1",
            lineHeight: 1.45,
          }}
        >
          <strong style={{ color: "#FFFFFF" }}>SME Gate Active:</strong> AI drafts never bypass human subject expert approval or RAG versioning.
        </div>
      </aside>

      {/* Main Content Area */}
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        {/* Sticky Top Bar */}
        <header
          style={{
            position: "sticky",
            top: 0,
            zIndex: 20,
            background: "rgba(14, 17, 26, 0.86)",
            backdropFilter: "blur(12px)",
            borderBottom: "1px solid #232C42",
            padding: "13px 26px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#8B5CF6", letterSpacing: "0.05em" }}>
              INTERNAL CMS · {SIMEX_BRAND.name} STUDIO
            </div>
            <h1 style={{ margin: "2px 0 0", fontSize: 20, fontFamily: "var(--font-display), sans-serif" }}>
              {activeNavMeta.label}
            </h1>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div style={{ position: "relative", width: 240 }}>
              <div style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                <StudioIcon name="search" size={15} color="#64748B" />
              </div>
              <input
                type="search"
                className="studio-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter lessons, meshes, labs..."
                aria-label="Filter CMS items"
                style={{ paddingLeft: 34, borderRadius: 999, fontSize: 12.5 }}
              />
            </div>

            {profile ? (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    padding: "6px 12px",
                    borderRadius: 999,
                    background: canAuthor ? "rgba(22, 163, 106, 0.14)" : "rgba(233, 162, 59, 0.16)",
                    border: `1px solid ${canAuthor ? "rgba(22, 163, 106, 0.45)" : "rgba(233, 162, 59, 0.45)"}`,
                    fontSize: 12,
                    fontWeight: 700,
                    color: canAuthor ? "#6EE7B7" : "#FCD34D",
                  }}
                >
                  {profile.displayName} · {profile.role}
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="studio-btn-secondary"
                  style={{ padding: "7px 10px", display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12 }}
                >
                  <StudioIcon name="logout" size={14} color="#CBD5E1" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="studio-btn-primary"
                style={{ display: "inline-flex", alignItems: "center", gap: 7, borderRadius: 999, fontSize: 12.5 }}
              >
                <StudioIcon name="lock" size={14} color="#FFFFFF" />
                <span>Staff Sign In</span>
              </button>
            )}
          </div>
        </header>

        {/* Workspace Canvas */}
        <main style={{ padding: "24px 26px 44px", maxWidth: 1260, width: "100%", display: "grid", gap: 22 }}>
          <div style={{ fontSize: 13, color: "#8D99B3", marginTop: -10 }}>{activeNavMeta.subtitle}</div>

          {!profile && (
            <div
              style={{
                padding: "12px 16px",
                borderRadius: 12,
                background: "rgba(65, 105, 225, 0.12)",
                border: "1px solid rgba(99, 102, 241, 0.35)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
                fontSize: 12.5,
                color: "#CBD5E1",
              }}
            >
              <span>
                <strong style={{ color: "#FFFFFF" }}>Studio Staff Session Check:</strong> Sign in with an AUTHOR, REVIEWER, or ADMIN account to unlock live PostgreSQL KPIs and editing.
              </span>
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="studio-btn-secondary"
                style={{ padding: "6px 12px", fontSize: 12 }}
              >
                Verify Studio Role
              </button>
            </div>
          )}

          {banner && (
            <div
              style={{
                padding: "11px 15px",
                borderRadius: 11,
                backgroundColor: "#142033",
                border: "1px solid #38BDF8",
                color: "#BAE6FD",
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              {banner}
            </div>
          )}

          {/* TAB 1: OVERVIEW KPIs & CANONICAL SPOTLIGHT */}
          {tab === "overview" && (
            <div style={{ display: "grid", gap: 22 }}>
              {/* Featured Canonical Manifest Spotlight */}
              <section
                className="studio-spotlight studio-spotlight-grid"
                style={{
                  borderRadius: 20,
                  padding: "24px 26px",
                  display: "grid",
                  gridTemplateColumns: "minmax(0, 1.35fr) minmax(260px, 1fr)",
                  gap: 24,
                  alignItems: "center",
                }}
              >
                <div style={{ display: "grid", gap: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "4px 10px",
                        borderRadius: 999,
                        background: "rgba(139, 92, 246, 0.22)",
                        border: "1px solid rgba(167, 139, 250, 0.45)",
                        fontSize: 11,
                        fontWeight: 700,
                        color: "#DDD6FE",
                      }}
                    >
                      <StudioIcon name="sparkles" size={12} color="#C4B5FD" />
                      <span>CANONICAL MANIFEST · @simex/content-schema</span>
                    </span>
                    <StatusBadge status="PUBLISHED" />
                  </div>

                  <h2 style={{ margin: 0, fontSize: 25, fontFamily: "var(--font-display), sans-serif", lineHeight: 1.25 }}>
                    {WAVE_1_HEART_MANIFEST_SAMPLE.titleI18n.en}
                    <span style={{ display: "block", fontSize: 17, fontWeight: 600, color: "#CBD5E1", marginTop: 4 }}>
                      {WAVE_1_HEART_MANIFEST_SAMPLE.titleI18n.hi}
                    </span>
                  </h2>

                  <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 12.5, color: "#94A3B8" }}>
                    <span>
                      Curricula: <strong style={{ color: "#E2E8F0" }}>{WAVE_1_HEART_MANIFEST_SAMPLE.curriculaCodes.join(", ")}</strong>
                    </span>
                    <span>
                      AR Scale: <strong style={{ color: "#E2E8F0" }}>{WAVE_1_HEART_MANIFEST_SAMPLE.arPlacementConfig?.physicalScaleMeters}m</strong>
                    </span>
                    <span>
                      Components: <strong style={{ color: "#E2E8F0" }}>{WAVE_1_HEART_MANIFEST_SAMPLE.components.length} mapped pins</strong>
                    </span>
                  </div>

                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 4 }}>
                    <button
                      type="button"
                      onClick={() => setTab("binder")}
                      className="studio-btn-primary"
                      style={{ display: "inline-flex", alignItems: "center", gap: 7 }}
                    >
                      <span>Inspect 3D Bindings</span>
                      <StudioIcon name="arrowRight" size={15} color="#FFFFFF" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("lessons")}
                      className="studio-btn-secondary"
                    >
                      Open EN / HI Editor
                    </button>
                  </div>
                </div>

                <StudioBlueprintArt activeComponentId={activeCompId} />
              </section>

              {/* 3x2 Metric KPI Grid */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14 }}>
                {kpiItems.map((kpi) => (
                  <div key={kpi.label} className="studio-card studio-card-hover" style={{ padding: 18, display: "grid", gap: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 12, color: "#94A3B8", fontWeight: 600 }}>{kpi.label}</span>
                      <span
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 10,
                          background: "rgba(255,255,255,0.05)",
                          border: "1px solid #232C42",
                          display: "grid",
                          placeItems: "center",
                        }}
                      >
                        <StudioIcon name={kpi.icon} size={17} color={kpi.accent} />
                      </span>
                    </div>
                    <div style={{ fontSize: 30, fontWeight: 800, fontFamily: "var(--font-display), sans-serif", lineHeight: 1 }}>
                      {kpi.value}
                    </div>
                    <div style={{ fontSize: 11.5, color: "#64748B" }}>{kpi.note}</div>
                  </div>
                ))}
              </div>

              {/* Production Pipeline Stepper */}
              <section className="studio-card" style={{ padding: 20, display: "grid", gap: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <h3 style={{ margin: 0, fontSize: 15, fontFamily: "var(--font-display), sans-serif" }}>
                    Wave 1 Content Production & SME Publishing Gate
                  </h3>
                  <span style={{ fontSize: 11.5, color: "#94A3B8" }}>Authoring → Expert Verification → Versioned RAG</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
                  {[
                    { step: "01", title: "GLB & Mesh Map", desc: "Blender Draco/KTX2" },
                    { step: "02", title: "EN / HI Copy", desc: "Side-by-side draft" },
                    { step: "03", title: "Deterministic Lab", desc: "Verified formula spec" },
                    { step: "04", title: "SME Review Gate", desc: "APPROVED required" },
                    { step: "05", title: "Publish + RAG", desc: "pgvector auto-index" },
                  ].map((s) => (
                    <div
                      key={s.step}
                      style={{
                        padding: 12,
                        borderRadius: 12,
                        background: "#0B0F1A",
                        border: "1px solid #232C42",
                        display: "grid",
                        gap: 4,
                      }}
                    >
                      <span style={{ fontSize: 10.5, fontWeight: 800, color: "#8B5CF6" }}>STAGE {s.step}</span>
                      <strong style={{ fontSize: 13 }}>{s.title}</strong>
                      <span style={{ fontSize: 11.5, color: "#64748B" }}>{s.desc}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: SIDE-BY-SIDE EN/HI LESSON EDITOR */}
          {tab === "lessons" && (
            <section className="studio-card" style={{ padding: 20, display: "grid", gap: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: 16 }}>Side-by-Side Bilingual Editor (EN ↔ हिन्दी)</h3>
                <span style={{ fontSize: 12, color: "#8D99B3" }}>
                  {filteredLessons.length > 0 ? `${filteredLessons.length} lessons loaded` : "Sign in to load lessons"}
                </span>
              </div>

              {filteredLessons.length === 0 ? (
                <div
                  style={{
                    padding: 24,
                    borderRadius: 14,
                    background: "#0B0F1A",
                    border: "1px dashed #2A3550",
                    display: "grid",
                    gap: 10,
                    justifyItems: "start",
                  }}
                >
                  <strong style={{ fontSize: 14 }}>No editable lessons loaded yet</strong>
                  <p style={{ margin: 0, fontSize: 13, color: "#8D99B3" }}>
                    Sign in with an AUTHOR, REVIEWER, or ADMIN account to fetch Wave 1 PostgreSQL lessons.
                  </p>
                  <button type="button" onClick={() => setAuthModalOpen(true)} className="studio-btn-primary">
                    Staff Sign In
                  </button>
                </div>
              ) : (
                <div className="studio-editor-split" style={{ display: "grid", gridTemplateColumns: "250px minmax(0, 1fr)", gap: 16 }}>
                  <div style={{ display: "grid", gap: 7, alignContent: "start" }}>
                    {filteredLessons.map((ls) => {
                      const active = editLessonId === ls.id;
                      return (
                        <button
                          key={ls.id}
                          type="button"
                          onClick={() => selectLessonForEdit(ls)}
                          style={{
                            textAlign: "left",
                            padding: 11,
                            borderRadius: 11,
                            border: `1px solid ${active ? "#8B5CF6" : "#232C42"}`,
                            background: active ? "rgba(139, 92, 246, 0.16)" : "#0B0F1A",
                            color: "#FFFFFF",
                            cursor: "pointer",
                            display: "grid",
                            gap: 5,
                          }}
                        >
                          <div style={{ fontSize: 12.5, fontWeight: 700 }}>{ls.slug}</div>
                          <StatusBadge status={ls.status} />
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ display: "grid", gap: 14 }}>
                    <div className="studio-editor-split" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      <div style={{ padding: 14, borderRadius: 12, background: "#0B0F1A", border: "1px solid #232C42", display: "grid", gap: 8 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: "#93C5FD" }}>ENGLISH (EN)</div>
                        <label style={{ fontSize: 12, fontWeight: 600 }}>Title</label>
                        <input value={titleEn} onChange={(e) => setTitleEn(e.target.value)} className="studio-input" />
                        <label style={{ fontSize: 12, fontWeight: 600 }}>Summary ({summaryEn.length} chars)</label>
                        <textarea value={summaryEn} onChange={(e) => setSummaryEn(e.target.value)} rows={5} className="studio-input" />
                      </div>
                      <div style={{ padding: 14, borderRadius: 12, background: "#0B0F1A", border: "1px solid #232C42", display: "grid", gap: 8 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: "#C4B5FD" }}>हिन्दी (HI · Devanagari)</div>
                        <label style={{ fontSize: 12, fontWeight: 600 }}>शीर्षक</label>
                        <input value={titleHi} onChange={(e) => setTitleHi(e.target.value)} className="studio-input" />
                        <label style={{ fontSize: 12, fontWeight: 600 }}>सारांश ({summaryHi.length} chars)</label>
                        <textarea value={summaryHi} onChange={(e) => setSummaryHi(e.target.value)} rows={5} className="studio-input" />
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <button type="button" onClick={() => void handleSaveTranslation(false)} className="studio-btn-secondary">
                        Save Draft
                      </button>
                      <button type="button" onClick={() => void handleSaveTranslation(true)} className="studio-btn-primary">
                        Submit for SME Review
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* TAB 3: 3D MESH-TO-COMPONENT BINDER */}
          {tab === "binder" && (
            <div style={{ display: "grid", gap: 16 }}>
              <StudioBlueprintArt activeComponentId={activeCompId} />
              <section className="studio-card" style={{ padding: 20, display: "grid", gap: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <h3 style={{ margin: 0, fontSize: 16 }}>3D Mesh ↔ ComponentId Canonical Table</h3>
                  <span style={{ fontSize: 12, color: "#8D99B3" }}>{binderComponents.length} pins</span>
                </div>
                <div className="studio-table-wrap">
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                    <thead>
                      <tr style={{ textAlign: "left", color: "#8D99B3", borderBottom: "1px solid #232C42" }}>
                        <th style={{ padding: "10px 8px" }}>componentId</th>
                        <th style={{ padding: "10px 8px" }}>GLB Mesh Node</th>
                        <th style={{ padding: "10px 8px" }}>Layer</th>
                        <th style={{ padding: "10px 8px" }}>English Label</th>
                        <th style={{ padding: "10px 8px" }}>हिन्दी Label</th>
                      </tr>
                    </thead>
                    <tbody>
                      {binderComponents.map((comp) => {
                        const selected = activeCompId === comp.componentId;
                        return (
                          <tr
                            key={comp.componentId}
                            onClick={() => setActiveCompId(comp.componentId)}
                            style={{
                              cursor: "pointer",
                              borderBottom: "1px solid rgba(35, 44, 66, 0.7)",
                              background: selected ? "rgba(65, 105, 225, 0.14)" : "transparent",
                            }}
                          >
                            <td style={{ padding: "11px 8px", fontWeight: 700, color: "#E2E8F0" }}>{comp.componentId}</td>
                            <td style={{ padding: "11px 8px" }}>
                              <code style={{ padding: "2px 7px", borderRadius: 6, background: "#0B0F1A", color: "#93C5FD", border: "1px solid #232C42" }}>
                                {comp.meshName}
                              </code>
                            </td>
                            <td style={{ padding: "11px 8px", color: "#A78BFA" }}>{comp.layerId}</td>
                            <td style={{ padding: "11px 8px" }}>{comp.titleI18n.en}</td>
                            <td style={{ padding: "11px 8px", color: "#CBD5E1" }}>{comp.titleI18n.hi ?? "—"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* TAB 4: VIRTUAL LABS REGISTRY */}
          {tab === "labs" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14 }}>
              {filteredLabs.map((sim) => (
                <article key={sim.slug} className="studio-card studio-card-hover" style={{ padding: 18, display: "grid", gap: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <span
                      style={{
                        padding: "3px 9px",
                        borderRadius: 999,
                        background: "rgba(52, 211, 153, 0.14)",
                        border: "1px solid rgba(52, 211, 153, 0.38)",
                        color: "#6EE7B7",
                        fontSize: 10.5,
                        fontWeight: 700,
                      }}
                    >
                      {sim.domain}
                    </span>
                    <span style={{ fontSize: 11, color: "#64748B" }}>v{sim.version} · {sim.inputs.length} inputs</span>
                  </div>
                  <h3 style={{ margin: 0, fontSize: 16 }}>{sim.titleI18n.en}</h3>
                  <div style={{ fontSize: 12.5, color: "#94A3B8" }}>{sim.titleI18n.hi}</div>
                  <code
                    style={{
                      display: "block",
                      padding: "9px 11px",
                      borderRadius: 10,
                      background: "#0B0F1A",
                      border: "1px solid #232C42",
                      color: "#93C5FD",
                      fontSize: 12,
                    }}
                  >
                    {sim.formulaDisplay}
                  </code>
                  <div style={{ fontSize: 11.5, color: "#64748B" }}>
                    Contexts: {sim.recommendedContexts.join(", ")} · Authoritative server math
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* TAB 5: SME REVIEW QUEUE & PUBLISH + RAG RE-INDEX */}
          {tab === "reviews" && (
            <section className="studio-card" style={{ padding: 20, display: "grid", gap: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: 16 }}>SME Review Gate & Publish Pipeline</h3>
                <span style={{ fontSize: 12, color: canReview ? "#6EE7B7" : "#FCD34D", fontWeight: 600 }}>
                  {canReview ? "REVIEWER/ADMIN Publish Unlocked" : "Read-only — REVIEWER/ADMIN required"}
                </span>
              </div>

              <input
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Optional reviewer note (e.g. Verified NCERT accuracy & Devanagari phrasing)"
                className="studio-input"
              />

              {filteredLessons.length === 0 ? (
                <div style={{ fontSize: 13, color: "#8D99B3" }}>
                  Sign in with an AUTHOR, REVIEWER, or ADMIN account to view the live review queue.
                </div>
              ) : (
                <div className="studio-table-wrap">
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                    <thead>
                      <tr style={{ textAlign: "left", color: "#8D99B3", borderBottom: "1px solid #232C42" }}>
                        <th style={{ padding: "10px 8px" }}>Lesson Slug</th>
                        <th style={{ padding: "10px 8px" }}>Status</th>
                        <th style={{ padding: "10px 8px", textAlign: "right" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLessons.map((ls) => (
                        <tr key={ls.id} style={{ borderBottom: "1px solid rgba(35, 44, 66, 0.7)" }}>
                          <td style={{ padding: "11px 8px", fontWeight: 700 }}>{ls.slug}</td>
                          <td style={{ padding: "11px 8px" }}>
                            <StatusBadge status={ls.status} />
                          </td>
                          <td style={{ padding: "11px 8px" }}>
                            <div style={{ display: "flex", justifyContent: "flex-end", gap: 6, flexWrap: "wrap" }}>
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
                                  opacity: canReview ? 1 : 0.45,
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
                                  opacity: canReview ? 1 : 0.45,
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
                                  opacity: canReview ? 1 : 0.45,
                                  cursor: canReview ? "pointer" : "not-allowed",
                                }}
                              >
                                Publish + RAG
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {reviews.length > 0 && (
                <div style={{ display: "grid", gap: 8, marginTop: 6, paddingTop: 12, borderTop: "1px solid #232C42" }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#94A3B8" }}>
                    ContentReviews Audit Log ({reviews.length})
                  </div>
                  {reviews.slice(0, 8).map((r) => (
                    <div
                      key={r.id}
                      style={{
                        padding: "9px 12px",
                        borderRadius: 10,
                        background: "#0B0F1A",
                        border: "1px solid #232C42",
                        display: "flex",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 8,
                        fontSize: 12,
                      }}
                    >
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                        <StatusBadge status={r.decision} />
                        <strong>{r.entitySlug}</strong>
                      </span>
                      <span style={{ color: "#8D99B3" }}>
                        {r.reviewerRole} · v{r.versionNumber} · RAG: {r.ragReindexed ? "re-indexed" : "no"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </main>
      </div>

      <StudioAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={({ token: t, profile: p }) => {
          setToken(t);
          setProfile(p);
        }}
      />
    </div>
  );
}
