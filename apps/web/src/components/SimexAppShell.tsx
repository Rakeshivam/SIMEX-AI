"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { SimexApiClient, SimexApiError } from "@simex/api-client";
import { WAVE_1_HEART_MANIFEST_SAMPLE } from "@simex/content-schema";
import type {
  CourseDetailResponse,
  CourseSummary,
  ExperienceDetailResponse,
  ExperienceSummaryView,
  HomeRecommendationsResponse,
  LanguageCode,
  LearningContextType,
  LearningModality,
  LessonDetailResponse,
  LessonProgressState,
  QualityTier,
  SubjectSummary,
  UnifiedSearchResponse,
  UserProfileSummary,
} from "@simex/types";
import {
  SIMEX_BRAND,
  SIMEX_COLORS_DARK,
  SIMEX_COLORS_LIGHT,
  SIMEX_SHADOWS,
  SIMEX_SPRINT2_COPY,
  SIMEX_SPRINT3_COPY,
  SIMEX_SPRINT4_COPY,
  SIMEX_SPRINT6_COPY,
  formatContextBadgeLabel,
} from "@simex/ui";
import { normalizeLearnerIdentifier } from "@simex/validation";
import { AiTutorPanel } from "./AiTutorPanel";
import { ProgressMasteryView } from "./ProgressMasteryView";
import { SimexExperienceArtwork, SimexIcon, SimexLogoMark } from "./SimexBrandVisuals";

const ExperiencePlayer3D = dynamic(
  () => import("./ExperiencePlayer3D").then((m) => m.ExperiencePlayer3D),
  { ssr: false }
);

type NavSection = "home" | "explore" | "player" | "labs" | "tutor" | "progress" | "profile";
type AuthTab = "register" | "login" | "otp";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000/v1";

const FALLBACK_HEART_EXPERIENCE: ExperienceDetailResponse = {
  id: "fallback-exp-heart",
  slug: WAVE_1_HEART_MANIFEST_SAMPLE.slug,
  title: WAVE_1_HEART_MANIFEST_SAMPLE.titleI18n.en,
  description: WAVE_1_HEART_MANIFEST_SAMPLE.descriptionI18n.en,
  primarySubject: WAVE_1_HEART_MANIFEST_SAMPLE.primarySubject,
  recommendedContexts: WAVE_1_HEART_MANIFEST_SAMPLE.recommendedContexts,
  supportsWeb3d: WAVE_1_HEART_MANIFEST_SAMPLE.supportsWeb3d,
  supportsMobile3d: WAVE_1_HEART_MANIFEST_SAMPLE.supportsMobile3d,
  supportsMarkerlessAr: WAVE_1_HEART_MANIFEST_SAMPLE.supportsMarkerlessAr,
  currentVersion: WAVE_1_HEART_MANIFEST_SAMPLE.version,
  defaultTierAsset: {
    assetVersionId: "fallback-ver-heart",
    assetId: "fallback-ast-heart",
    ...WAVE_1_HEART_MANIFEST_SAMPLE.assetVariants[0]!,
  },
  defaultCameraPreset: WAVE_1_HEART_MANIFEST_SAMPLE.defaultCameraPreset,
  arPlacementConfig: WAVE_1_HEART_MANIFEST_SAMPLE.arPlacementConfig ?? null,
  layers: WAVE_1_HEART_MANIFEST_SAMPLE.layers.map((l) => ({
    layerId: l.layerId,
    label: l.labelI18n.en,
    nodeNames: l.nodeNames,
    defaultVisible: l.defaultVisible,
  })),
  animations: WAVE_1_HEART_MANIFEST_SAMPLE.animations.map((a) => ({
    clipId: a.clipId,
    label: a.labelI18n.en,
    durationSec: a.durationSec,
    defaultLoop: a.defaultLoop,
  })),
  components: WAVE_1_HEART_MANIFEST_SAMPLE.components.map((c) => ({
    componentId: c.componentId,
    meshName: c.meshName,
    layerId: c.layerId,
    title: c.titleI18n.en,
    summary: c.summaryI18n.en,
    cameraTarget: c.cameraTarget,
    pinOffset: c.pinOffset,
  })),
  assetVariants: WAVE_1_HEART_MANIFEST_SAMPLE.assetVariants.map((v, i) => ({
    assetVersionId: `fallback-ver-${i}`,
    assetId: "fallback-ast-heart",
    ...v,
  })),
};

const FALLBACK_HEART_LESSON: LessonDetailResponse = {
  id: "fallback-lesson-heart",
  slug: "human-heart-chambers",
  courseId: "fallback-course-bio",
  courseSlug: "class-10-life-processes-anatomy",
  courseTitle: "Life Processes & Human Anatomy 3D",
  chapterTitle: "Ch 6 · Transportation in Humans",
  subjectSlug: "biology",
  subjectColorHex: "#E11D48",
  contextType: "SCHOOL",
  title: "Human Heart & Double Circulation",
  summary: "Inspect the four cardiac chambers, bicuspid valve, and aortic arch in real-time 3D.",
  primaryModality: "MARKERLESS_AR",
  estimatedMinutes: 12,
  supports3d: true,
  supportsAr: true,
  supportsSimulation: false,
  experienceSlug: "human-heart-cutaway",
  simulationSlug: null,
  requiredTier: "FREE",
  curriculumCodes: ["CBSE_CLASS_10"],
  keyTakeaways: [
    "Oxygenated blood enters the Left Atrium from lungs via pulmonary veins and is pumped forcefully by the Left Ventricle through the Aortic Arch.",
    "One-way bicuspid and tricuspid valves prevent backflow during ventricular contraction (systole).",
  ],
  experience: FALLBACK_HEART_EXPERIENCE,
  progress: null,
};

export function SimexAppShell({ initialLanguage = "en" }: { initialLanguage?: LanguageCode }) {
  const [language, setLanguage] = useState<LanguageCode>(initialLanguage);
  const [activeNav, setActiveNav] = useState<NavSection>("home");
  const [previewContext, setPreviewContext] = useState<LearningContextType>("SCHOOL");

  // Auth & Profile Session
  const [accessToken, setAccessToken] = useState<string | undefined>(undefined);
  const [refreshToken, setRefreshToken] = useState<string | undefined>(undefined);
  const [profile, setProfile] = useState<UserProfileSummary | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<AuthTab>("register");
  const [identifier, setIdentifier] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [birthYear, setBirthYear] = useState("2011");
  const [guardianContact, setGuardianContact] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpPreview, setOtpPreview] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Catalog, Search & Recommendations
  const [homeFeed, setHomeFeed] = useState<HomeRecommendationsResponse | null>(null);
  const [subjects, setSubjects] = useState<SubjectSummary[]>([]);
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [experiences, setExperiences] = useState<ExperienceSummaryView[]>([]);
  const [selectedSubjectSlug, setSelectedSubjectSlug] = useState<string>("ALL");
  const [selectedModality, setSelectedModality] = useState<LearningModality | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<UnifiedSearchResponse | null>(null);
  const [selectedCourseDetail, setSelectedCourseDetail] = useState<CourseDetailResponse | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(false);

  // Active Sprint 4 3D Player State
  const [qualityTier, setQualityTier] = useState<QualityTier>("MEDIUM");
  const [activeLesson, setActiveLesson] = useState<LessonDetailResponse>(FALLBACK_HEART_LESSON);
  const [activeExperience, setActiveExperience] = useState<ExperienceDetailResponse>(FALLBACK_HEART_EXPERIENCE);
  const [playerBanner, setPlayerBanner] = useState<string | null>(null);
  const [isSavingProgress, setIsSavingProgress] = useState(false);

  const client = useMemo(
    () =>
      new SimexApiClient({
        baseUrl: API_BASE,
        getAccessToken: () => accessToken,
        getActiveContextId: () => profile?.activeContext?.id,
      }),
    [accessToken, profile?.activeContext?.id]
  );

  const activeContextType: LearningContextType = profile?.activeContext?.contextType ?? previewContext;
  const copy2 = SIMEX_SPRINT2_COPY[language];
  const copy3 = SIMEX_SPRINT3_COPY[language];
  const copy4 = SIMEX_SPRINT4_COPY[language];
  const copy6 = SIMEX_SPRINT6_COPY[language];

  const loadDiscovery = useCallback(async () => {
    setLoadingCatalog(true);
    setCatalogError(null);
    try {
      const [subList, coursePage, expPage, homeRecs] = await Promise.all([
        client.getSubjects({ contextType: activeContextType, lang: language }),
        client.getCourses({
          contextType: activeContextType,
          ...(selectedSubjectSlug !== "ALL" ? { subjectSlug: selectedSubjectSlug } : {}),
          ...(selectedModality !== "ALL" ? { modality: selectedModality } : {}),
          ...(searchQuery.trim().length > 0 ? { q: searchQuery.trim() } : {}),
          lang: language,
          limit: 12,
        }),
        client
          .getExperiences({
            contextType: activeContextType,
            qualityTier,
            lang: language,
            limit: 8,
          })
          .catch(() => ({ items: [], nextCursor: null, hasMore: false })),
        profile ? client.getHomeRecommendations(language).catch(() => null) : Promise.resolve(null),
      ]);

      setSubjects(subList);
      setCourses(coursePage.items);
      setExperiences(expPage.items);
      setHomeFeed(homeRecs);
    } catch (err) {
      if (err instanceof SimexApiError) {
        setCatalogError(`${err.code}: ${err.message}`);
      } else {
        setCatalogError(
          language === "hi"
            ? "एपीआई सर्वर से जुड़ाव नहीं हो सका — कृपया बैकएंड चालू जांचें।"
            : "SIMEX AI API unavailable right now — check apps/api on port 4000."
        );
      }
    } finally {
      setLoadingCatalog(false);
    }
  }, [client, activeContextType, language, selectedSubjectSlug, selectedModality, searchQuery, qualityTier, profile]);

  useEffect(() => {
    void loadDiscovery();
  }, [loadDiscovery]);

  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(() => {
      void client
        .searchCatalog({
          q: searchQuery.trim(),
          contextType: activeContextType,
          lang: language,
          limit: 8,
        })
        .then((res) => setSearchResults(res))
        .catch(() => undefined);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery, activeContextType, language, client]);

  async function openLessonOrExperience(lessonIdOrSlug: string, fallbackExpSlug?: string | null) {
    setPlayerBanner(null);
    setActiveNav("player");
    try {
      const detail = await client.getLessonDetail(lessonIdOrSlug, language);
      setActiveLesson(detail);
      if (detail.experience) {
        setActiveExperience(detail.experience);
      } else if (fallbackExpSlug) {
        const exp = await client.getExperienceDetail(fallbackExpSlug, { qualityTier, lang: language });
        setActiveExperience(exp);
      }
    } catch {
      if (fallbackExpSlug) {
        try {
          const exp = await client.getExperienceDetail(fallbackExpSlug, { qualityTier, lang: language });
          setActiveExperience(exp);
          setActiveLesson({
            ...FALLBACK_HEART_LESSON,
            id: `preview-${exp.slug}`,
            slug: exp.slug,
            title: exp.title,
            summary: exp.description,
            experienceSlug: exp.slug,
            experience: exp,
          });
          return;
        } catch {
          // Fall through cleanly to local 3D preview notice
        }
      }
      setPlayerBanner(
        language === "hi"
          ? "स्थानीय 3D पूर्वावलोकन सक्रिय — प्रगति सहेजने हेतु Sprint 4 माइग्रेशन चलाएं।"
          : "Local 3D preview active — run Sprint 4 API migration 0003 & restart apps/api to persist progress."
      );
    }
  }

  async function handleQualityChange(nextTier: QualityTier) {
    setQualityTier(nextTier);
    try {
      const updated = await client.getExperienceDetail(activeExperience.slug, {
        qualityTier: nextTier,
        lang: language,
      });
      setActiveExperience(updated);
    } catch {
      // Keep active model visible if Sprint 4 API is not restarted yet
    }
  }

  async function handleSaveProgress(payload: {
    status: "IN_PROGRESS" | "COMPLETED";
    percentComplete: number;
    timeSpentDeltaSeconds: number;
    lastPositionState: LessonProgressState;
  }) {
    if (!accessToken) {
      setAuthModalOpen(true);
      setPlayerBanner(
        language === "hi"
          ? "प्रगति सहेजने के लिए कृपया साइन इन या खाता बनाएं।"
          : "Sign in or create a free learner account to save your 3D mastery progress."
      );
      return;
    }
    setIsSavingProgress(true);
    setPlayerBanner(null);
    try {
      const saved = await client.saveLessonProgress(activeLesson.id, payload);
      setActiveLesson((prev) => ({ ...prev, progress: saved }));
      setPlayerBanner(`${copy4.stateSaved} (${saved.percentComplete}%)`);
    } catch (err) {
      setPlayerBanner(
        err instanceof SimexApiError
          ? `${err.code}: ${err.message}`
          : "Could not save progress — ensure Sprint 4 API migration 0003 is applied."
      );
    } finally {
      setIsSavingProgress(false);
    }
  }

  async function handleSwitchContext(contextType: LearningContextType) {
    setPreviewContext(contextType);
    setSelectedSubjectSlug("ALL");
    if (!accessToken || !profile) return;

    const existing = profile.contexts.find((c) => c.contextType === contextType);
    try {
      if (existing) {
        const updated = await client.activateContext(existing.id);
        setProfile(updated);
      } else {
        const created = await client.createContext({
          contextType,
          label: formatContextBadgeLabel(contextType, "en"),
          preferredLanguage: language,
          isDefault: true,
        });
        const updated = await client.activateContext(created.id);
        setProfile(updated);
      }
    } catch {
      // Keep client preview responsive
    }
  }

  async function handleToggleLanguage() {
    const next: LanguageCode = language === "en" ? "hi" : "en";
    setLanguage(next);
    if (accessToken && profile) {
      try {
        const updated = await client.updateProfileMe({ preferredLanguage: next });
        setProfile(updated);
      } catch {
        // Ignore transient profile update error
      }
    }
  }

  async function handleRegister() {
    setAuthError(null);
    setAuthMessage(null);
    if (displayName.trim().length < 2) {
      setAuthError("Full name must be at least 2 characters.");
      return;
    }
    setAuthBusy(true);
    try {
      const normalized = normalizeLearnerIdentifier(identifier);
      const isEmail = normalized.includes("@");
      const parsedYear = Number(birthYear);
      const session = await client.register({
        ...(isEmail ? { email: normalized } : { phoneE164: normalized }),
        password,
        displayName: displayName.trim(),
        preferredLanguage: language,
        dateOfBirthYear: Number.isInteger(parsedYear) ? parsedYear : 2011,
        acceptTermsVersion: "2026.1",
        acceptPrivacyVersion: "2026.1",
        ...(guardianContact.trim() ? { guardianContact: guardianContact.trim() } : {}),
      });
      setAccessToken(session.tokens.accessToken);
      setRefreshToken(session.tokens.refreshToken);
      setProfile(session.profile);
      setAuthModalOpen(false);
      setAuthMessage(`Welcome, ${session.profile.displayName}!`);
    } catch (err) {
      setAuthError(err instanceof SimexApiError ? `${err.code}: ${err.message}` : "Registration failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handlePasswordLogin() {
    setAuthError(null);
    setAuthMessage(null);
    setAuthBusy(true);
    try {
      const session = await client.login({
        identifier: normalizeLearnerIdentifier(identifier),
        password,
      });
      setAccessToken(session.tokens.accessToken);
      setRefreshToken(session.tokens.refreshToken);
      setProfile(session.profile);
      setAuthModalOpen(false);
    } catch (err) {
      setAuthError(err instanceof SimexApiError ? `${err.code}: ${err.message}` : "Login failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleRequestOtp() {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await client.requestOtp({
        identifier: normalizeLearnerIdentifier(identifier),
        purpose: "LOGIN",
      });
      setOtpPreview(res.devOtpPreview ?? null);
      setAuthMessage(`OTP issued via ${res.channel}`);
    } catch (err) {
      setAuthError(err instanceof SimexApiError ? `${err.code}: ${err.message}` : "OTP request failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleVerifyOtp() {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const session = await client.verifyOtp({
        identifier: normalizeLearnerIdentifier(identifier),
        code: otpCode,
        purpose: "LOGIN",
        preferredLanguage: language,
      });
      setAccessToken(session.tokens.accessToken);
      setRefreshToken(session.tokens.refreshToken);
      setProfile(session.profile);
      setAuthModalOpen(false);
    } catch (err) {
      setAuthError(err instanceof SimexApiError ? `${err.code}: ${err.message}` : "OTP verification failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleGuardianConsent() {
    if (!guardianContact.trim()) return;
    setAuthBusy(true);
    try {
      await client.submitConsent({
        consentType: "MINOR_GUARDIAN",
        version: "2026.1",
        granted: true,
        guardianContact: normalizeLearnerIdentifier(guardianContact),
      });
      const updated = await client.getProfileMe();
      setProfile(updated);
      setAuthMessage(copy2.guardianVerifiedBanner);
    } catch (err) {
      setAuthError(err instanceof SimexApiError ? err.message : "Guardian verification failed.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    try {
      if (refreshToken) await client.logout(refreshToken);
    } catch {
      // Clear local session regardless
    }
    setAccessToken(undefined);
    setRefreshToken(undefined);
    setProfile(null);
    setHomeFeed(null);
  }

  async function handleEnroll(courseId: string) {
    if (!accessToken) {
      setAuthModalOpen(true);
      return;
    }
    try {
      await client.enrollInCourse(courseId);
      await loadDiscovery();
    } catch {
      // Keep UI responsive
    }
  }

  async function handleInspectCourse(slug: string) {
    try {
      const detail = await client.getCourseDetail(slug, language);
      setSelectedCourseDetail(detail);
      setActiveNav("explore");
    } catch {
      // Ignore error
    }
  }

  const dailyMinutesDone = homeFeed?.dailyGoal.completedMinutesToday ?? 12;
  const dailyTarget = homeFeed?.dailyGoal.targetMinutes ?? 15;
  const streakCount = homeFeed?.dailyGoal.streakCount ?? profile?.streakCount ?? 5;

  return (
    <div
      className="simex-desktop-shell"
      style={{
        minHeight: "100vh",
        display: "flex",
        background: SIMEX_COLORS_LIGHT.bgCanvas,
        color: SIMEX_COLORS_LIGHT.textPrimary,
      }}
    >
      {/* Left Figma Indigo-Dark Sidebar (#0E111A) */}
      <aside
        className="simex-sidebar"
        style={{
          width: 248,
          minHeight: "100vh",
          background: SIMEX_COLORS_DARK.bgCanvas,
          color: SIMEX_COLORS_DARK.textPrimary,
          padding: "20px 16px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: 20,
          borderRight: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
          flexShrink: 0,
        }}
      >
        <div style={{ display: "grid", gap: 20 }}>
          {/* Brand Logo Lockup */}
          <div style={{ display: "flex", alignItems: "center", gap: 11, paddingLeft: 4 }}>
            <SimexLogoMark size={36} />
            <div>
              <div
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 800,
                  fontSize: 17,
                  letterSpacing: "-0.02em",
                  color: "#FFFFFF",
                }}
              >
                {SIMEX_BRAND.name}
              </div>
              <div style={{ fontSize: 11, color: "#9CA6BA" }}>{SIMEX_BRAND.tagline}</div>
            </div>
          </div>

          {/* Primary Navigation Stack */}
          <nav aria-label="SIMEX AI Navigation" style={{ display: "grid", gap: 6 }}>
            {(
              [
                { id: "home", icon: "home", label: copy4.navHome },
                { id: "explore", icon: "explore", label: copy4.navExplore },
                { id: "player", icon: "cube", label: copy4.navPlayer },
                { id: "labs", icon: "labs", label: copy4.navLabs },
                { id: "tutor", icon: "tutor", label: copy4.navAiTutor },
                { id: "progress", icon: "target", label: copy6.navProgress },
                { id: "profile", icon: "profile", label: copy4.navAccount },
              ] as const
            ).map((item) => {
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className="simex-focus-ring"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 11,
                    padding: "10px 12px",
                    borderRadius: 11,
                    border: active ? "1px solid rgba(139, 92, 246, 0.45)" : "1px solid transparent",
                    background: active
                      ? "linear-gradient(90deg, rgba(65,105,225,0.28), rgba(139,92,246,0.22))"
                      : "transparent",
                    color: active ? "#FFFFFF" : SIMEX_COLORS_DARK.textSecondary,
                    fontWeight: active ? 700 : 500,
                    fontSize: 14,
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  <SimexIcon
                    name={item.icon}
                    size={18}
                    color={active ? "#A78BFA" : SIMEX_COLORS_DARK.textSecondary}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Learning Context Switcher inside Sidebar */}
          <div
            style={{
              background: SIMEX_COLORS_DARK.bgSurface,
              border: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
              borderRadius: 14,
              padding: 12,
              display: "grid",
              gap: 8,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, color: "#9CA6BA", textTransform: "uppercase" }}>
              {copy2.contextSwitcherTitle}
            </div>
            {(["SCHOOL", "COLLEGE", "PROFESSIONAL"] as const).map((ctx) => {
              const isSelected = activeContextType === ctx;
              return (
                <button
                  key={ctx}
                  type="button"
                  onClick={() => void handleSwitchContext(ctx)}
                  style={{
                    textAlign: "left",
                    padding: "7px 10px",
                    borderRadius: 9,
                    border: `1px solid ${isSelected ? "#4169E1" : "rgba(255,255,255,0.08)"}`,
                    background: isSelected ? "#4169E1" : "rgba(255,255,255,0.03)",
                    color: isSelected ? "#FFFFFF" : "#CBD5E1",
                    fontSize: 12,
                    fontWeight: isSelected ? 700 : 500,
                    cursor: "pointer",
                  }}
                >
                  {formatContextBadgeLabel(ctx, language)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Pilot Status Indicator */}
        <div
          style={{
            padding: 12,
            borderRadius: 12,
            background: "rgba(65, 105, 225, 0.12)",
            border: "1px solid rgba(65, 105, 225, 0.25)",
            fontSize: 11,
            color: "#CBD5E1",
            lineHeight: 1.45,
          }}
        >
          <strong style={{ color: "#FFFFFF" }}>Wave 1 Active:</strong> Classes 8-10 CBSE & Eng Year 1 in 3D, AR & Virtual Labs.
        </div>
      </aside>

      {/* Main Content Canvas */}
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        {/* Crisp Figma Top Header Bar */}
        <header
          style={{
            background: SIMEX_COLORS_LIGHT.bgSurface,
            borderBottom: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
            padding: "12px 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          {/* Unified Search Bar */}
          <div style={{ position: "relative", flex: "1 1 320px", maxWidth: 480 }}>
            <div style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
              <SimexIcon name="search" size={16} color={SIMEX_COLORS_LIGHT.textSecondary} />
            </div>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeNav === "player") setActiveNav("explore");
              }}
              placeholder={copy3.searchPlaceholder}
              aria-label={copy3.searchPlaceholder}
              style={{
                width: "100%",
                padding: "9px 14px 9px 36px",
                borderRadius: 999,
                border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
                background: SIMEX_COLORS_LIGHT.bgSurfaceElevated,
                fontSize: 13,
                color: SIMEX_COLORS_LIGHT.textPrimary,
              }}
            />
          </div>

          {/* Right Controls: Daily Goal + Language + User Account Modal Trigger */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 12px",
                borderRadius: 999,
                background: "#EEF2FF",
                color: SIMEX_COLORS_LIGHT.brandPrimaryDark,
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              <SimexIcon name="flame" size={15} color="#4169E1" />
              <span>
                {streakCount}d · {dailyMinutesDone}/{dailyTarget}m
              </span>
            </div>

            <button
              type="button"
              onClick={() => void handleToggleLanguage()}
              style={{
                padding: "7px 12px",
                borderRadius: 999,
                border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
                background: "#FFFFFF",
                fontWeight: 700,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              {language === "en" ? "EN / हिन्दी" : "हिन्दी / EN"}
            </button>

            {profile ? (
              <button
                type="button"
                onClick={() => setActiveNav("profile")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "6px 12px",
                  borderRadius: 999,
                  border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
                  background: "#FFFFFF",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                <span
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 999,
                    background: SIMEX_COLORS_LIGHT.brandPrimary,
                    color: "#FFFFFF",
                    fontSize: 11,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {profile.displayName.slice(0, 2).toUpperCase()}
                </span>
                <span>{profile.displayName}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                style={{
                  padding: "8px 16px",
                  borderRadius: 999,
                  border: "none",
                  background: SIMEX_COLORS_LIGHT.brandPrimary,
                  color: "#FFFFFF",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                  boxShadow: SIMEX_SHADOWS.glowBlue,
                }}
              >
                {copy2.registerTab}
              </button>
            )}
          </div>
        </header>

        {/* DPDP Minor Guardian Alert Banner if signed in as minor without guardian verification */}
        {profile?.requiresGuardianConsent && (
          <div
            style={{
              margin: "16px 24px 0",
              padding: "12px 16px",
              borderRadius: 12,
              background: "#FFFBEB",
              border: "1px solid #FDE68A",
              color: "#92400E",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
              fontSize: 13,
            }}
          >
            <span>{copy2.guardianRequiredBanner}</span>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                value={guardianContact}
                onChange={(e) => setGuardianContact(e.target.value)}
                placeholder="Parent email or mobile"
                style={{ padding: "6px 10px", borderRadius: 8, border: "1px solid #D97706" }}
              />
              <button
                type="button"
                onClick={() => void handleGuardianConsent()}
                style={{
                  padding: "6px 12px",
                  borderRadius: 8,
                  border: "none",
                  background: "#D97706",
                  color: "#FFFFFF",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Verify Guardian
              </button>
            </div>
          </div>
        )}

        {/* Active Workspace Section */}
        <main style={{ padding: "22px 24px 40px", maxWidth: 1240, width: "100%", display: "grid", gap: 22 }}>
          {catalogError && (
            <div
              style={{
                padding: "10px 14px",
                borderRadius: 10,
                background: "#FEF2F2",
                border: "1px solid #FECACA",
                color: SIMEX_COLORS_LIGHT.semanticError,
                fontSize: 13,
              }}
            >
              {catalogError}
            </div>
          )}

          {/* VIEW 1: HOME DASHBOARD (Figma W02) */}
          {activeNav === "home" && (
            <div style={{ display: "grid", gap: 22 }}>
              {/* Greeting Strip */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: SIMEX_COLORS_LIGHT.brandPrimary }}>
                    {formatContextBadgeLabel(activeContextType, language)}
                  </div>
                  <h1 style={{ margin: "2px 0 0", fontFamily: "var(--font-display)", fontSize: 26 }}>
                    {copy3.homeGreetingPrefix}, {profile?.displayName ?? (language === "hi" ? "शिक्षार्थी" : "Explorer")}
                  </h1>
                </div>

                {homeFeed?.continueLearning && (
                  <button
                    type="button"
                    onClick={() => void openLessonOrExperience(homeFeed.continueLearning!.lessonId)}
                    className="simex-card simex-card-interactive"
                    style={{
                      padding: "10px 16px",
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      cursor: "pointer",
                      background: "#EEF2FF",
                      borderColor: "#C7D2FE",
                    }}
                  >
                    <SimexIcon name="play" size={16} color={SIMEX_COLORS_LIGHT.brandPrimary} />
                    <div style={{ textAlign: "left" }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: SIMEX_COLORS_LIGHT.brandPrimary }}>
                        {copy3.continueLearningTitle}
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 700 }}>{homeFeed.continueLearning.lessonTitle}</div>
                    </div>
                  </button>
                )}
              </div>

              {/* Hero Dark Electric-Blue & Violet Spatial Spotlight Card */}
              <section
                className="simex-dark-stage"
                style={{
                  borderRadius: 20,
                  padding: "26px 28px",
                  color: "#FFFFFF",
                  display: "grid",
                  gridTemplateColumns: "minmax(0, 1.4fr) minmax(240px, 1fr)",
                  gap: 24,
                  alignItems: "center",
                  boxShadow: SIMEX_SHADOWS.glowViolet,
                  border: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
                }}
              >
                <div style={{ display: "grid", gap: 12 }}>
                  <span
                    style={{
                      justifySelf: "start",
                      padding: "4px 11px",
                      borderRadius: 999,
                      background: "rgba(139, 92, 246, 0.25)",
                      border: "1px solid rgba(167, 139, 250, 0.4)",
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#DDD6FE",
                    }}
                  >
                    {activeContextType === "COLLEGE"
                      ? "SECONDARY PILOT · ENG YEAR 1"
                      : "PRIMARY PILOT · CLASS 8-10 CBSE / NCERT"}
                  </span>

                  <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 28, lineHeight: 1.2 }}>
                    {activeContextType === "COLLEGE"
                      ? language === "hi"
                        ? "गियर ट्रेन और विद्युत मोटर 3D में समझें"
                        : "Inspect DC Electric Motor & Gear Trains in 3D"
                      : language === "hi"
                      ? "मानव हृदय और कोशिका को 3D में अनुभव करें"
                      : "Explore the Human Heart & Double Circulation in 3D"}
                  </h2>

                  <p style={{ margin: 0, fontSize: 14, color: "#CBD5E1", lineHeight: 1.55, maxWidth: 540 }}>
                    {language === "hi"
                      ? "परतें हटाएं, मुख्य भागों पर क्लिक करें, और वास्तविक समय में वैज्ञानिक संरचना देखें।"
                      : "Rotate anatomy cutaway models, toggle layers, inspect labeled components, and save progress to your unified learner account."}
                  </p>

                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 4 }}>
                    <button
                      type="button"
                      onClick={() =>
                        void openLessonOrExperience(
                          activeContextType === "COLLEGE" ? "eng-dc-power-transfer-lab" : "human-heart-chambers",
                          activeContextType === "COLLEGE" ? "electric-motor-cutaway" : "human-heart-cutaway"
                        )
                      }
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "11px 18px",
                        borderRadius: 12,
                        border: "none",
                        background: SIMEX_COLORS_LIGHT.brandPrimary,
                        color: "#FFFFFF",
                        fontWeight: 700,
                        fontSize: 14,
                        cursor: "pointer",
                        boxShadow: SIMEX_SHADOWS.glowBlue,
                      }}
                    >
                      <SimexIcon name="cube" size={16} color="#FFFFFF" />
                      <span>{copy4.launch3dCta}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveNav("explore")}
                      style={{
                        padding: "11px 16px",
                        borderRadius: 12,
                        border: "1px solid rgba(255,255,255,0.22)",
                        background: "rgba(255,255,255,0.06)",
                        color: "#FFFFFF",
                        fontWeight: 600,
                        fontSize: 14,
                        cursor: "pointer",
                      }}
                    >
                      {copy3.exploreTitle}
                    </button>
                  </div>
                </div>

                <div>
                  <SimexExperienceArtwork
                    artworkKey={activeContextType === "COLLEGE" ? "gears3d" : "heart3d"}
                    colorHex="#8B5CF6"
                  />
                </div>
              </section>

              {/* Interactive 3D Experiences Shelf */}
              <section style={{ display: "grid", gap: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h3 style={{ margin: 0, fontSize: 18, fontFamily: "var(--font-display)" }}>{copy3.immersiveTitle}</h3>
                  <button
                    type="button"
                    onClick={() => setActiveNav("player")}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: SIMEX_COLORS_LIGHT.brandPrimary,
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: "pointer",
                    }}
                  >
                    {copy4.navPlayer} →
                  </button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: 14 }}>
                  {(experiences.length > 0
                    ? experiences
                    : [
                        {
                          id: FALLBACK_HEART_EXPERIENCE.id,
                          slug: FALLBACK_HEART_EXPERIENCE.slug,
                          title: FALLBACK_HEART_EXPERIENCE.title,
                          description: FALLBACK_HEART_EXPERIENCE.description,
                          primarySubject: "biology",
                          recommendedContexts: ["SCHOOL"],
                          supportsWeb3d: true,
                          supportsMobile3d: true,
                          supportsMarkerlessAr: true,
                          currentVersion: 1,
                          defaultTierAsset: FALLBACK_HEART_EXPERIENCE.defaultTierAsset,
                        },
                      ]
                  ).map((exp) => (
                    <div
                      key={exp.id}
                      className="simex-card simex-card-interactive"
                      style={{ padding: 14, display: "grid", gap: 10 }}
                    >
                      <SimexExperienceArtwork artworkKey={exp.slug} compact />
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: SIMEX_COLORS_LIGHT.brandAccent, textTransform: "uppercase" }}>
                          {exp.primarySubject} · Web 3D {exp.supportsMarkerlessAr ? "+ AR" : ""}
                        </span>
                        {exp.defaultTierAsset && (
                          <span style={{ fontSize: 11, color: SIMEX_COLORS_LIGHT.textSecondary }}>
                            {(exp.defaultTierAsset.byteSize / 1000000).toFixed(1)} MB
                          </span>
                        )}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{exp.title}</div>
                      <div style={{ fontSize: 12, color: SIMEX_COLORS_LIGHT.textSecondary, lineHeight: 1.45 }}>
                        {exp.description}
                      </div>
                      <button
                        type="button"
                        onClick={() => void openLessonOrExperience(exp.slug === "human-heart-cutaway" ? "human-heart-chambers" : exp.slug, exp.slug)}
                        style={{
                          padding: "8px 12px",
                          borderRadius: 10,
                          border: "none",
                          background: SIMEX_COLORS_LIGHT.brandPrimary,
                          color: "#FFFFFF",
                          fontWeight: 600,
                          fontSize: 13,
                          cursor: "pointer",
                        }}
                      >
                        {copy4.launch3dCta}
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              {/* Wave 1 Courses Grid */}
              <section style={{ display: "grid", gap: 12 }}>
                <h3 style={{ margin: 0, fontSize: 18, fontFamily: "var(--font-display)" }}>{copy3.exploreTitle}</h3>

                {activeContextType === "PROFESSIONAL" ? (
                  <div className="simex-card" style={{ padding: 20 }}>
                    <strong>{copy3.emptyProfessionalTitle}</strong>
                    <p style={{ margin: "6px 0 0", color: SIMEX_COLORS_LIGHT.textSecondary, fontSize: 13 }}>
                      {copy3.emptyProfessionalBody}
                    </p>
                  </div>
                ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 14 }}>
                    {courses.map((course) => (
                      <article
                        key={course.id}
                        className="simex-card simex-card-interactive"
                        style={{ padding: 16, display: "grid", gap: 10 }}
                      >
                        <SimexExperienceArtwork artworkKey={course.thumbnailKey ?? course.subjectSlug} colorHex={course.subjectColorHex} compact />
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: course.subjectColorHex }}>
                            {course.subjectTitle}
                          </span>
                          <span style={{ fontSize: 11, color: SIMEX_COLORS_LIGHT.textSecondary }}>
                            {course.chapterCount} ch · {course.totalMinutes}m
                          </span>
                        </div>
                        <h4 style={{ margin: 0, fontSize: 16 }}>{course.title}</h4>
                        <p style={{ margin: 0, fontSize: 13, color: SIMEX_COLORS_LIGHT.textSecondary, lineHeight: 1.45 }}>
                          {course.summary}
                        </p>
                        <div style={{ display: "flex", gap: 8, marginTop: 2 }}>
                          <button
                            type="button"
                            onClick={() => void handleEnroll(course.id)}
                            disabled={course.isEnrolled}
                            style={{
                              flex: 1,
                              padding: "8px 10px",
                              borderRadius: 10,
                              border: course.isEnrolled ? "1px solid #16A36A" : "none",
                              background: course.isEnrolled ? "#ECFDF5" : SIMEX_COLORS_LIGHT.brandPrimary,
                              color: course.isEnrolled ? "#16A36A" : "#FFFFFF",
                              fontWeight: 700,
                              fontSize: 12,
                              cursor: course.isEnrolled ? "default" : "pointer",
                            }}
                          >
                            {course.isEnrolled ? copy3.enrolledBadge : copy3.enrollButton}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleInspectCourse(course.slug)}
                            style={{
                              flex: 1,
                              padding: "8px 10px",
                              borderRadius: 10,
                              border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
                              background: "#FFFFFF",
                              color: SIMEX_COLORS_LIGHT.textPrimary,
                              fontWeight: 600,
                              fontSize: 12,
                              cursor: "pointer",
                            }}
                          >
                            {copy3.viewChaptersButton}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* VIEW 2: EXPLORE & CHAPTER / LESSON DISCOVERY (Figma W08) */}
          {activeNav === "explore" && (
            <div style={{ display: "grid", gap: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                <h1 style={{ margin: 0, fontSize: 24, fontFamily: "var(--font-display)" }}>{copy3.exploreTitle}</h1>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {(
                    [
                      { label: "All", value: "ALL" },
                      { label: "3D Models", value: "THREE_D" },
                      { label: "Markerless AR", value: "MARKERLESS_AR" },
                      { label: "Virtual Labs", value: "SIMULATION" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => setSelectedModality(m.value)}
                      style={{
                        padding: "7px 12px",
                        borderRadius: 999,
                        border: `1px solid ${selectedModality === m.value ? SIMEX_COLORS_LIGHT.brandPrimary : SIMEX_COLORS_LIGHT.borderSubtle}`,
                        background: selectedModality === m.value ? SIMEX_COLORS_LIGHT.brandPrimary : "#FFFFFF",
                        color: selectedModality === m.value ? "#FFFFFF" : SIMEX_COLORS_LIGHT.textPrimary,
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Subject Filter Chips */}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => setSelectedSubjectSlug("ALL")}
                  style={{
                    padding: "7px 13px",
                    borderRadius: 999,
                    border: `1px solid ${selectedSubjectSlug === "ALL" ? SIMEX_COLORS_LIGHT.brandAccent : SIMEX_COLORS_LIGHT.borderSubtle}`,
                    background: selectedSubjectSlug === "ALL" ? SIMEX_COLORS_LIGHT.brandAccent : "#FFFFFF",
                    color: selectedSubjectSlug === "ALL" ? "#FFFFFF" : SIMEX_COLORS_LIGHT.textPrimary,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {copy3.allSubjectsChip}
                </button>
                {subjects.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSelectedSubjectSlug(sub.slug)}
                    style={{
                      padding: "7px 13px",
                      borderRadius: 999,
                      border: `1px solid ${selectedSubjectSlug === sub.slug ? sub.colorHex : SIMEX_COLORS_LIGHT.borderSubtle}`,
                      background: selectedSubjectSlug === sub.slug ? sub.colorHex : "#FFFFFF",
                      color: selectedSubjectSlug === sub.slug ? "#FFFFFF" : SIMEX_COLORS_LIGHT.textPrimary,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {sub.title} ({sub.courseCount})
                  </button>
                ))}
              </div>

              {searchResults && searchResults.lessons.length > 0 && (
                <div className="simex-card" style={{ padding: 16, display: "grid", gap: 10 }}>
                  <strong>Matching Lessons</strong>
                  <div style={{ display: "grid", gap: 8 }}>
                    {searchResults.lessons.map((ls) => (
                      <div
                        key={ls.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "8px 12px",
                          borderRadius: 10,
                          background: SIMEX_COLORS_LIGHT.bgSurfaceElevated,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>{ls.title}</div>
                          <div style={{ fontSize: 12, color: SIMEX_COLORS_LIGHT.textSecondary }}>{ls.courseTitle}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void openLessonOrExperience(ls.slug, ls.experienceSlug)}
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
                          {copy4.launch3dCta}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Selected Course Chapters & Interactive 3D Lessons */}
              {selectedCourseDetail && (
                <div className="simex-card" style={{ padding: 18, display: "grid", gap: 12, borderColor: "#C7D2FE" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: selectedCourseDetail.subjectColorHex }}>
                        {selectedCourseDetail.subjectTitle} · {selectedCourseDetail.curriculumCodes.join(", ")}
                      </div>
                      <h3 style={{ margin: "2px 0 0" }}>{selectedCourseDetail.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedCourseDetail(null)}
                      style={{
                        border: "none",
                        background: SIMEX_COLORS_LIGHT.bgSurfaceElevated,
                        borderRadius: 8,
                        padding: "6px 10px",
                        cursor: "pointer",
                      }}
                    >
                      Close
                    </button>
                  </div>
                  {selectedCourseDetail.chapters.map((ch) => (
                    <div key={ch.id} style={{ display: "grid", gap: 8 }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{ch.title}</div>
                      {ch.lessons.map((ls) => (
                        <div
                          key={ls.id}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            flexWrap: "wrap",
                            gap: 8,
                            padding: "10px 12px",
                            borderRadius: 10,
                            border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 13 }}>{ls.title}</div>
                            <div style={{ fontSize: 12, color: SIMEX_COLORS_LIGHT.textSecondary }}>
                              {ls.primaryModality} · {ls.estimatedMinutes} min
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => void openLessonOrExperience(ls.slug, ls.experienceSlug)}
                            style={{
                              padding: "7px 14px",
                              borderRadius: 9,
                              border: "none",
                              background: SIMEX_COLORS_LIGHT.brandPrimary,
                              color: "#FFFFFF",
                              fontWeight: 600,
                              fontSize: 12,
                              cursor: "pointer",
                            }}
                          >
                            {copy4.launch3dCta}
                          </button>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {loadingCatalog ? (
                <div style={{ color: SIMEX_COLORS_LIGHT.textSecondary }}>Loading Wave 1 catalog...</div>
              ) : courses.length === 0 ? (
                <div className="simex-card" style={{ padding: 18 }}>
                  {copy3.emptySearchTitle}
                </div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
                  {courses.map((course) => (
                    <article key={course.id} className="simex-card simex-card-interactive" style={{ padding: 16, display: "grid", gap: 10 }}>
                      <SimexExperienceArtwork artworkKey={course.thumbnailKey ?? course.subjectSlug} colorHex={course.subjectColorHex} compact />
                      <h4 style={{ margin: 0 }}>{course.title}</h4>
                      <div style={{ fontSize: 12, color: SIMEX_COLORS_LIGHT.textSecondary }}>{course.summary}</div>
                      <button
                        type="button"
                        onClick={() => void handleInspectCourse(course.slug)}
                        style={{
                          padding: "8px 12px",
                          borderRadius: 10,
                          border: "none",
                          background: SIMEX_COLORS_LIGHT.brandPrimary,
                          color: "#FFFFFF",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        {copy3.viewChaptersButton}
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* VIEW 3: SPRINT 4 THREE.JS SPLIT-PANE 3D EXPERIENCE PLAYER (Figma W03) */}
          {activeNav === "player" && (
            <ExperiencePlayer3D
              lesson={activeLesson}
              experience={activeExperience}
              language={language}
              qualityTier={qualityTier}
              isSavingProgress={isSavingProgress}
              progressBanner={playerBanner}
              apiClient={client}
              isAuthenticated={Boolean(accessToken)}
              onRequestAuth={() => setAuthModalOpen(true)}
              onQualityChange={(tier) => void handleQualityChange(tier)}
              onSaveProgress={handleSaveProgress}
              onClose={() => setActiveNav("home")}
            />
          )}

          {/* VIEW 4: VIRTUAL LABS SHELL */}
          {activeNav === "labs" && (
            <div className="simex-card" style={{ padding: 24, display: "grid", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <SimexIcon name="labs" size={24} color={SIMEX_COLORS_LIGHT.brandPrimary} />
                <h2 style={{ margin: 0, fontFamily: "var(--font-display)" }}>{copy4.navLabs}</h2>
              </div>
              <p style={{ margin: 0, color: SIMEX_COLORS_LIGHT.textSecondary, lineHeight: 1.55 }}>
                Deterministic scientific simulation modules (Ohm's Law DC Lab, Projectile Kinematics, Ray Optics, Gear Torque) are built on strict reproducible formulas in Sprint 9. You can preview deterministic parameter checks inside the 3D Experience Player's <strong>{copy4.tabExperiment}</strong> tab right now.
              </p>
              <button
                type="button"
                onClick={() => void openLessonOrExperience("human-heart-chambers", "electric-motor-cutaway")}
                style={{
                  justifySelf: "start",
                  padding: "10px 16px",
                  borderRadius: 10,
                  border: "none",
                  background: SIMEX_COLORS_LIGHT.brandPrimary,
                  color: "#FFFFFF",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Open Electric Motor 3D + Lab Preview
              </button>
            </div>
          )}

          {/* VIEW 5: SPRINT 5 GROUNDED AI TUTOR (SSE + pgvector RAG + Local Mock Gateway) */}
          {activeNav === "tutor" && (
            <AiTutorPanel
              client={client}
              language={language}
              isAuthenticated={Boolean(accessToken)}
              experienceSlug={activeExperience.slug}
              experienceTitle={activeExperience.title}
              selectedComponentId={activeLesson.progress?.lastPositionState?.selectedComponentId ?? null}
              onRequestAuth={() => setAuthModalOpen(true)}
            />
          )}

          {/* VIEW 5B: SPRINT 6 PROGRESS, CONCEPT MASTERY & ACHIEVEMENTS */}
          {activeNav === "progress" && (
            <ProgressMasteryView
              client={client}
              language={language}
              isAuthenticated={Boolean(accessToken)}
              onRequestAuth={() => setAuthModalOpen(true)}
              onOpenExperience={(expSlug) =>
                void openLessonOrExperience(
                  expSlug === "human-heart-cutaway" ? "human-heart-chambers" : expSlug,
                  expSlug
                )
              }
            />
          )}

          {/* VIEW 6: PROFILE & UNIFIED ACCOUNT SETTINGS */}
          {activeNav === "profile" && (
            <div className="simex-card" style={{ padding: 24, display: "grid", gap: 14 }}>
              <h2 style={{ margin: 0, fontFamily: "var(--font-display)" }}>{copy2.accountTitle}</h2>
              {profile ? (
                <div style={{ display: "grid", gap: 12 }}>
                  <div style={{ fontSize: 15 }}>
                    <strong>{profile.displayName}</strong> · {formatContextBadgeLabel(activeContextType, language)}
                  </div>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      style={{
                        padding: "9px 16px",
                        borderRadius: 10,
                        border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
                        background: "#FFFFFF",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {copy2.signOutButton}
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <p style={{ color: SIMEX_COLORS_LIGHT.textSecondary }}>
                    Create one unified SIMEX AI learner account to sync 3D mastery progress, bookmarks, and bilingual contexts across Android, iOS, and Web.
                  </p>
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    style={{
                      padding: "10px 18px",
                      borderRadius: 10,
                      border: "none",
                      background: SIMEX_COLORS_LIGHT.brandPrimary,
                      color: "#FFFFFF",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {copy2.registerTab}
                  </button>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Sleek Centered Figma Auth Modal */}
      {authModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy2.accountTitle}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(14, 17, 26, 0.72)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            zIndex: 50,
          }}
        >
          <div className="simex-card" style={{ width: "100%", maxWidth: 440, padding: 24, display: "grid", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <SimexLogoMark size={28} />
                <strong style={{ fontSize: 16 }}>{copy2.accountTitle}</strong>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                style={{
                  border: "none",
                  background: SIMEX_COLORS_LIGHT.bgSurfaceElevated,
                  borderRadius: 8,
                  padding: "4px 10px",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: "flex", gap: 6 }}>
              {(
                [
                  { id: "register", label: copy2.registerTab },
                  { id: "login", label: copy2.signInTab },
                  { id: "otp", label: copy2.otpTab },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setAuthTab(t.id)}
                  style={{
                    flex: 1,
                    padding: "8px 8px",
                    borderRadius: 9,
                    border: `1px solid ${authTab === t.id ? SIMEX_COLORS_LIGHT.brandPrimary : SIMEX_COLORS_LIGHT.borderSubtle}`,
                    background: authTab === t.id ? "#EEF2FF" : "#FFFFFF",
                    color: authTab === t.id ? SIMEX_COLORS_LIGHT.brandPrimaryDark : SIMEX_COLORS_LIGHT.textPrimary,
                    fontWeight: 600,
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {authError && (
              <div style={{ color: SIMEX_COLORS_LIGHT.semanticError, fontSize: 12, fontWeight: 600 }}>{authError}</div>
            )}
            {authMessage && (
              <div style={{ color: SIMEX_COLORS_LIGHT.semanticSuccess, fontSize: 12, fontWeight: 600 }}>{authMessage}</div>
            )}

            <input
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Phone (10-digit Indian mobile) or Email"
              style={{ padding: "10px 12px", borderRadius: 10, border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}` }}
            />

            {authTab === "register" && (
              <>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Full Name (e.g. Aarav Sharma)"
                  style={{ padding: "10px 12px", borderRadius: 10, border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}` }}
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 8 chars)"
                  style={{ padding: "10px 12px", borderRadius: 10, border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}` }}
                />
                <input
                  value={birthYear}
                  onChange={(e) => setBirthYear(e.target.value)}
                  placeholder="Birth Year (e.g. 2011)"
                  style={{ padding: "10px 12px", borderRadius: 10, border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}` }}
                />
                {Number(birthYear) > 0 && new Date().getFullYear() - Number(birthYear) < 18 && (
                  <input
                    value={guardianContact}
                    onChange={(e) => setGuardianContact(e.target.value)}
                    placeholder="Guardian Phone or Email (DPDP Act)"
                    style={{
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: "1px solid #F59E0B",
                      background: "#FFFBEB",
                    }}
                  />
                )}
                <div style={{ fontSize: 11, color: SIMEX_COLORS_LIGHT.textSecondary }}>
                  By creating an account, you agree to SIMEX AI Terms & Privacy Policy (v2026.1).
                </div>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void handleRegister()}
                  style={{
                    padding: "11px 16px",
                    borderRadius: 10,
                    border: "none",
                    background: SIMEX_COLORS_LIGHT.brandPrimary,
                    color: "#FFFFFF",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {copy2.registerTab}
                </button>
              </>
            )}

            {authTab === "login" && (
              <>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  style={{ padding: "10px 12px", borderRadius: 10, border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}` }}
                />
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void handlePasswordLogin()}
                  style={{
                    padding: "11px 16px",
                    borderRadius: 10,
                    border: "none",
                    background: SIMEX_COLORS_LIGHT.brandPrimary,
                    color: "#FFFFFF",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {copy2.signInTab}
                </button>
              </>
            )}

            {authTab === "otp" && (
              <>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="6-digit OTP"
                    style={{ flex: 1, padding: "10px 12px", borderRadius: 10, border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}` }}
                  />
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void handleRequestOtp()}
                    style={{
                      padding: "10px 12px",
                      borderRadius: 10,
                      border: `1px solid ${SIMEX_COLORS_LIGHT.brandPrimary}`,
                      background: "#FFFFFF",
                      color: SIMEX_COLORS_LIGHT.brandPrimary,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Send OTP
                  </button>
                </div>
                {otpPreview && (
                  <div style={{ fontSize: 12, color: SIMEX_COLORS_LIGHT.brandAccent }}>
                    Dev OTP Preview: <strong>{otpPreview}</strong>
                  </div>
                )}
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void handleVerifyOtp()}
                  style={{
                    padding: "11px 16px",
                    borderRadius: 10,
                    border: "none",
                    background: SIMEX_COLORS_LIGHT.brandPrimary,
                    color: "#FFFFFF",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {copy2.otpTab}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
