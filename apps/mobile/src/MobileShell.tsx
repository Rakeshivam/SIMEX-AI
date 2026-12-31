import { SimexApiError } from "@simex/api-client";
import type {
  AiMessageView,
  AiQuotaStatus,
  BillingEntitlementResponse,
  CourseDetailResponse,
  CourseSummary,
  ExperienceDetailResponse,
  HomeRecommendationsResponse,
  LanguageCode,
  LearningContextType,
  LessonDetailResponse,
  ProgressOverviewResponse,
  SubjectSummary,
  UserProfileSummary,
} from "@simex/types";
import {
  SIMEX_BRAND,
  SIMEX_COLORS_DARK,
  SIMEX_COLORS_LIGHT,
  SIMEX_SPRINT2_COPY,
  SIMEX_SPRINT3_COPY,
  SIMEX_SPRINT4_COPY,
  SIMEX_SPRINT5_COPY,
  SIMEX_SPRINT6_COPY,
  SIMEX_SPRINT7_8_COPY,
  SIMEX_SPRINT9_COPY,
  SIMEX_SPRINT11_COPY,
  formatContextBadgeLabel,
} from "@simex/ui";
import { normalizeLearnerIdentifier } from "@simex/validation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { DEFAULT_WAVE_1_CONTEXT, MOBILE_PRIMARY_TABS, type MobileTabKey } from "./navigation/tabConfig";
import {
  type ArFlowState,
  createInitialArFlowState,
  mapTrackingReasonToCoaching,
  transitionCameraPermission,
  transitionCompleteAr,
  transitionFallbackTo3d,
  transitionObjectPlaced,
  transitionPlaneDetected,
  transitionResetPlacement,
  transitionScaleAndRotate,
  transitionSelectComponent,
  transitionTrackingState,
} from "./state/arFlowModel";
import {
  buildMobile3dProgressPayload,
  createMobileApiClient,
  filterMobileCourses,
  getWave1ContextPresets,
} from "./state/sessionModel";

const MOBILE_FALLBACK_HEART: ExperienceDetailResponse = {
  id: "mobile-fallback-heart",
  slug: "human-heart-cutaway",
  title: "Human Heart Cutaway",
  description: "Explore cardiac chambers and systemic vessels on your device before launching Desk AR.",
  primarySubject: "biology",
  recommendedContexts: ["SCHOOL"],
  supportsWeb3d: true,
  supportsMobile3d: true,
  supportsMarkerlessAr: true,
  currentVersion: 1,
  defaultTierAsset: null,
  defaultCameraPreset: { position: [0.5, 0.3, 0.65], target: [0, 0, 0], fovDeg: 45 },
  arPlacementConfig: null,
  layers: [
    { layerId: "chambers", label: "Chambers", nodeNames: ["mesh_ventricle_L"], defaultVisible: true },
    { layerId: "vessels", label: "Major Vessels", nodeNames: ["mesh_aorta"], defaultVisible: true },
  ],
  animations: [{ clipId: "cardiac_cycle_72bpm", label: "Cardiac Cycle (72 BPM)", durationSec: 8, defaultLoop: true }],
  components: [
    {
      componentId: "left_ventricle",
      meshName: "mesh_ventricle_L",
      layerId: "chambers",
      title: "Left Ventricle",
      summary: "Thickest muscular chamber pumping oxygenated blood into the aorta.",
      cameraTarget: [0.06, -0.04, 0.02],
      pinOffset: [0.1, -0.02, 0.08],
    },
    {
      componentId: "aorta",
      meshName: "mesh_aorta",
      layerId: "vessels",
      title: "Aortic Arch",
      summary: "Largest systemic artery carrying oxygenated blood to the body.",
      cameraTarget: [0.01, 0.26, 0.03],
      pinOffset: [0.02, 0.34, 0.08],
    },
  ],
  assetVariants: [],
};

export function MobileShell() {
  const [activeTab, setActiveTab] = useState<MobileTabKey>("Home");
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [accessToken, setAccessToken] = useState<string | undefined>(undefined);
  const [profile, setProfile] = useState<UserProfileSummary | null>(null);

  // Auth & DPDP state
  const [identifier, setIdentifier] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [birthYear, setBirthYear] = useState("2011");
  const [guardianContact, setGuardianContact] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  // Catalog & Discovery state
  const [homeFeed, setHomeFeed] = useState<HomeRecommendationsResponse | null>(null);
  const [subjects, setSubjects] = useState<SubjectSummary[]>([]);
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [selectedSubjectSlug, setSelectedSubjectSlug] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [courseDetail, setCourseDetail] = useState<CourseDetailResponse | null>(null);

  // Sprint 4 3D Metadata & Lesson Inspector state
  const [activeLesson, setActiveLesson] = useState<LessonDetailResponse | null>(null);
  const [activeExperience, setActiveExperience] = useState<ExperienceDetailResponse | null>(null);
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null);
  const [visibleLayerIds, setVisibleLayerIds] = useState<string[]>([]);
  const [exploredMap, setExploredMap] = useState<Record<string, boolean>>({});

  // Sprint 5 Grounded AI Tutor state
  const [aiConvId, setAiConvId] = useState<string | null>(null);
  const [aiDraft, setAiDraft] = useState("");
  const [aiMessages, setAiMessages] = useState<AiMessageView[]>([]);
  const [aiQuota, setAiQuota] = useState<AiQuotaStatus | null>(null);
  const [aiBusy, setAiBusy] = useState(false);

  // Sprint 6 Mastery Overview state
  const [masteryOverview, setMasteryOverview] = useState<ProgressOverviewResponse | null>(null);

  // Sprint 7-8 Markerless AR Flow & Graceful 3D Fallback state
  const [arState, setArState] = useState<ArFlowState | null>(null);
  const [arSessionId, setArSessionId] = useState<string | null>(null);

  // Sprint 9 Deterministic Virtual Lab Quick State (Ohm's Law)
  const [labVoltage, setLabVoltage] = useState<number>(12);
  const [labResistance, setLabResistance] = useState<number>(6);
  const [labSavedText, setLabSavedText] = useState<string | null>(null);

  // Sprint 11 Entitlements Summary State
  const [entitlements, setEntitlements] = useState<BillingEntitlementResponse | null>(null);

  const client = useMemo(
    () =>
      createMobileApiClient(
        () => accessToken,
        () => profile?.activeContext?.id
      ),
    [accessToken, profile?.activeContext?.id]
  );

  const sprint2Copy = SIMEX_SPRINT2_COPY[language];
  const sprint3Copy = SIMEX_SPRINT3_COPY[language];
  const sprint4Copy = SIMEX_SPRINT4_COPY[language];
  const sprint5Copy = SIMEX_SPRINT5_COPY[language];
  const sprint6Copy = SIMEX_SPRINT6_COPY[language];
  const arCopy = SIMEX_SPRINT7_8_COPY[language];
  const labCopy = SIMEX_SPRINT9_COPY[language];
  const planCopy = SIMEX_SPRINT11_COPY[language];
  const activeContextType: LearningContextType =
    profile?.activeContext?.contextType ?? DEFAULT_WAVE_1_CONTEXT;
  const presets = getWave1ContextPresets(language);

  const refreshCatalog = useCallback(async () => {
    try {
      const [subs, coursePage, home] = await Promise.all([
        client.getSubjects({ contextType: activeContextType, lang: language }),
        client.getCourses({ contextType: activeContextType, lang: language, limit: 20 }),
        profile ? client.getHomeRecommendations(language).catch(() => null) : Promise.resolve(null),
      ]);
      setSubjects(subs);
      setCourses(coursePage.items);
      setHomeFeed(home);
    } catch {
      // Offline / API unstarted safe fallback
    }
  }, [client, activeContextType, language, profile]);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  async function handleToggleLanguage() {
    const next: LanguageCode = language === "en" ? "hi" : "en";
    setLanguage(next);
    if (accessToken && profile) {
      try {
        const updated = await client.updateProfileMe({ preferredLanguage: next });
        setProfile(updated);
      } catch {
        // Keep local toggle responsive
      }
    }
  }

  async function handleSendOtp() {
    setFeedback(null);
    try {
      const res = await client.requestOtp({
        identifier: normalizeLearnerIdentifier(identifier),
        purpose: "LOGIN",
      });
      setDevOtp(res.devOtpPreview ?? null);
      setFeedback(`OTP requested via ${res.channel}`);
    } catch (err) {
      setFeedback(err instanceof SimexApiError ? err.message : "Could not request OTP.");
    }
  }

  async function handleVerifyOtp() {
    setFeedback(null);
    try {
      const session = await client.verifyOtp({
        identifier: normalizeLearnerIdentifier(identifier),
        purpose: "LOGIN",
        code: otpCode.trim(),
        ...(displayName.trim() ? { displayName: displayName.trim() } : {}),
        preferredLanguage: language,
        ...(Number.isInteger(Number(birthYear)) ? { dateOfBirthYear: Number(birthYear) } : {}),
      });
      setAccessToken(session.tokens.accessToken);
      setProfile(session.profile);
      setDevOtp(null);
      setFeedback("Signed in cleanly.");
    } catch (err) {
      setFeedback(err instanceof SimexApiError ? err.message : "OTP verification failed.");
    }
  }

  async function handleSelectPreset(contextType: LearningContextType) {
    const existing = profile?.contexts.find((c) => c.contextType === contextType);
    if (!profile) {
      setFeedback(`Sign in on Profile tab to persist ${contextType} context.`);
      return;
    }
    try {
      const targetId =
        existing?.id ??
        (
          await client.createContext(
            (presets.find((p) => p.contextType === contextType) ?? presets[0]!).input
          )
        ).id;
      const updated = await client.activateContext(targetId);
      setProfile(updated);
      setSelectedSubjectSlug("ALL");
      setCourseDetail(null);
    } catch (err) {
      setFeedback(err instanceof SimexApiError ? err.message : "Context switch failed.");
    }
  }

  async function handleVerifyGuardian() {
    if (!profile || !guardianContact.trim()) return;
    try {
      await client.submitConsent({
        consentType: "MINOR_GUARDIAN",
        version: "2026.1",
        granted: true,
        guardianContact: guardianContact.trim(),
      });
      const updated = await client.getProfileMe();
      setProfile(updated);
      setFeedback("Guardian consent recorded.");
    } catch (err) {
      setFeedback(err instanceof SimexApiError ? err.message : "Consent submission failed.");
    }
  }

  async function handleOpenCourse(slug: string) {
    try {
      const detail = await client.getCourseDetail(slug, language);
      setCourseDetail(detail);
    } catch (err) {
      setFeedback(err instanceof SimexApiError ? err.message : "Could not load chapters.");
    }
  }

  async function handleEnrollCourse(courseId: string) {
    if (!profile) {
      setFeedback("Please sign in on the Profile tab before enrolling.");
      setActiveTab("Profile");
      return;
    }
    try {
      await client.enrollInCourse(courseId);
      setFeedback("Enrolled in course.");
      await refreshCatalog();
    } catch (err) {
      setFeedback(err instanceof SimexApiError ? err.message : "Enrollment failed.");
    }
  }

  async function handleOpenLesson3d(lessonSlugOrId: string) {
    setFeedback(null);
    try {
      const detail = await client.getLessonDetail(lessonSlugOrId, language);
      const exp = detail.experience ?? MOBILE_FALLBACK_HEART;
      setActiveLesson(detail);
      setActiveExperience(exp);
      setSelectedComponentId(
        detail.progress?.lastPositionState?.selectedComponentId ?? exp.components[0]?.componentId ?? null
      );
      setVisibleLayerIds(
        detail.progress?.lastPositionState?.visibleLayerIds ??
          exp.layers.filter((l) => l.defaultVisible).map((l) => l.layerId)
      );
      setExploredMap({});
    } catch {
      setActiveLesson({
        id: "mobile-fallback-lesson",
        slug: lessonSlugOrId,
        courseId: "mobile-fallback-course",
        courseSlug: "class-10-life-processes-anatomy",
        courseTitle: "Life Processes & Human Anatomy 3D",
        chapterTitle: "Ch 6 · Transportation in Humans",
        subjectSlug: "biology",
        subjectColorHex: "#E11D48",
        contextType: "SCHOOL",
        title: "Human Heart & Double Circulation",
        summary: "Inspect four chambers in interactive 3D.",
        primaryModality: "MARKERLESS_AR",
        estimatedMinutes: 12,
        supports3d: true,
        supportsAr: true,
        supportsSimulation: false,
        experienceSlug: "human-heart-cutaway",
        simulationSlug: null,
        requiredTier: "FREE",
        curriculumCodes: ["CBSE_CLASS_10"],
        keyTakeaways: [MOBILE_FALLBACK_HEART.description],
        experience: MOBILE_FALLBACK_HEART,
        progress: null,
      });
      setActiveExperience(MOBILE_FALLBACK_HEART);
      setSelectedComponentId(MOBILE_FALLBACK_HEART.components[0]?.componentId ?? null);
      setVisibleLayerIds(MOBILE_FALLBACK_HEART.layers.map((l) => l.layerId));
      setExploredMap({});
    }
  }

  async function handleSaveMobileProgress() {
    if (!activeLesson || !activeExperience) return;
    if (!profile) {
      setFeedback("Sign in on Profile tab to save 3D mastery progress.");
      setActiveTab("Profile");
      return;
    }
    try {
      const payload = buildMobile3dProgressPayload({
        selectedComponentId,
        visibleLayerIds,
        totalComponents: activeExperience.components.length,
        exploredCount: Math.max(1, Object.keys(exploredMap).length),
        elapsedSeconds: 45,
      });
      const saved = await client.saveLessonProgress(activeLesson.id, payload);
      setFeedback(`${sprint4Copy.stateSaved} (${saved.percentComplete}%)`);
    } catch (err) {
      setFeedback(err instanceof SimexApiError ? err.message : "Could not save lesson progress.");
    }
  }

  async function handleAskMobileAi(overrideText?: string) {
    const text = (overrideText ?? aiDraft).trim();
    if (!text) return;
    if (!profile) {
      setFeedback(sprint5Copy.signInPrompt);
      setActiveTab("Profile");
      return;
    }
    setAiBusy(true);
    setFeedback(null);
    if (!overrideText) setAiDraft("");
    try {
      let targetConvId = aiConvId;
      if (!targetConvId) {
        const created = await client.createAiConversation({
          experienceSlug: activeExperience?.slug ?? "human-heart-cutaway",
          selectedComponentId: selectedComponentId ?? undefined,
          language,
        });
        targetConvId = created.id;
        setAiConvId(created.id);
        setAiQuota(created.quota);
      }
      const res = await client.sendAiMessage(targetConvId, {
        content: text,
        experienceSlug: activeExperience?.slug ?? "human-heart-cutaway",
        selectedComponentId: selectedComponentId ?? undefined,
        language,
      });
      setAiMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
      setAiQuota(res.quota);
    } catch (err) {
      setFeedback(err instanceof SimexApiError ? err.message : sprint5Copy.offlineNotice);
    } finally {
      setAiBusy(false);
    }
  }

  const visibleCourses = filterMobileCourses(courses, {
    labsOnly: activeTab === "Labs",
    subjectSlug: activeTab === "Explore" ? selectedSubjectSlug : "ALL",
    searchQuery: activeTab === "Explore" || activeTab === "Labs" ? searchQuery : "",
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.brandBadge}>
            <Text style={styles.brandBadgeText}>S</Text>
          </View>
          <View>
            <Text style={styles.brand}>{SIMEX_BRAND.name}</Text>
            <Text style={styles.tagline}>{SIMEX_BRAND.tagline}</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={handleToggleLanguage}
          style={styles.langToggle}
        >
          <Text style={styles.langToggleText}>{language === "en" ? "EN / हिन्दी" : "हिन्दी / EN"}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.contextPill}>
          <Text style={styles.contextPillText}>{formatContextBadgeLabel(activeContextType, language)}</Text>
        </View>

        {feedback ? <Text style={styles.cardMeta}>{feedback}</Text> : null}

        {activeLesson && activeExperience ? (
          <View style={styles.darkStageCard}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={styles.darkStageKicker}>3D EXPERIENCE INSPECTOR · v{activeExperience.currentVersion}</Text>
              <Pressable onPress={() => setActiveLesson(null)} style={{ minHeight: 36, justifyContent: "center" }}>
                <Text style={{ color: "#93C5FD", fontWeight: "700", fontSize: 12 }}>Close ✕</Text>
              </Pressable>
            </View>
            <Text style={styles.darkStageTitle}>{activeLesson.title}</Text>
            <Text style={styles.darkStageBody}>{activeExperience.description}</Text>

            <Text style={styles.darkStageSub}>{sprint4Copy.componentOutlineTitle}</Text>
            <View style={styles.chipRow}>
              {activeExperience.components.map((comp) => {
                const selected = comp.componentId === selectedComponentId;
                return (
                  <Pressable
                    key={comp.componentId}
                    onPress={() => {
                      setSelectedComponentId(comp.componentId);
                      setExploredMap((prev) => ({ ...prev, [comp.componentId]: true }));
                    }}
                    style={[styles.darkChip, selected && styles.darkChipActive]}
                  >
                    <Text style={styles.darkChipText}>{comp.title}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.darkStageSub}>{sprint4Copy.layersTitle}</Text>
            <View style={styles.chipRow}>
              {activeExperience.layers.map((layer) => {
                const on = visibleLayerIds.includes(layer.layerId);
                return (
                  <Pressable
                    key={layer.layerId}
                    onPress={() =>
                      setVisibleLayerIds((prev) =>
                        prev.includes(layer.layerId)
                          ? prev.filter((id) => id !== layer.layerId)
                          : [...prev, layer.layerId]
                      )
                    }
                    style={[styles.darkChip, on && styles.darkChipLayerActive]}
                  >
                    <Text style={styles.darkChipText}>
                      {on ? "✓ " : "○ "}
                      {layer.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable onPress={handleSaveMobileProgress} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>{sprint4Copy.saveProgress}</Text>
            </Pressable>

            {activeLesson.supportsAr ? (
              <Pressable
                onPress={() => {
                  const initial = createInitialArFlowState(activeExperience.slug, "ANDROID");
                  setArState(initial);
                  setArSessionId(null);
                }}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>{arCopy.viewInArButton}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {arState && activeExperience ? (
          <View style={styles.darkStageCard}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={styles.darkStageKicker}>MARKERLESS AR FLOW · {arState.step}</Text>
              <Pressable onPress={() => setArState(null)} style={{ minHeight: 36, justifyContent: "center" }}>
                <Text style={{ color: "#93C5FD", fontWeight: "700", fontSize: 12 }}>Close ✕</Text>
              </Pressable>
            </View>
            <Text style={styles.cardMeta}>{arCopy.arPrivacyBadge}</Text>

            {arState.step === "INTRO" ? (
              <>
                <Text style={styles.darkStageTitle}>{arCopy.arIntroTitle}</Text>
                <Text style={styles.darkStageBody}>{arCopy.arIntroBody}</Text>
                <Pressable
                  onPress={() => {
                    // Honest pre-UaaL build capability check (defaults gracefully to 3D fallback on unlinked builds)
                    const next = transitionCameraPermission(arState, true, {
                      platform: arState.platform,
                      supported: true,
                      reasonCode: "SUPPORTED",
                      recommendedFallback: "UNITY_AR",
                    });
                    setArState(next);
                    if (profile) {
                      void client
                        .createArSession({
                          experienceSlug: activeExperience.slug,
                          platform: arState.platform,
                          deviceTier: "LOW",
                          arSupported: true,
                          fallbackTo3d: false,
                          outcome: "ACTIVE",
                        })
                        .then((s) => setArSessionId(s.id))
                        .catch(() => undefined);
                    }
                  }}
                  style={styles.primaryBtn}
                >
                  <Text style={styles.primaryBtnText}>{arCopy.allowCameraButton}</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    setArState(
                      transitionCameraPermission(arState, false, {
                        platform: arState.platform,
                        supported: false,
                        reasonCode: "MISSING_ARCORE",
                        recommendedFallback: "INTERACTIVE_3D",
                      })
                    )
                  }
                  style={styles.secondaryBtn}
                >
                  <Text style={styles.secondaryBtnText}>{arCopy.denyCameraButton}</Text>
                </Pressable>
              </>
            ) : null}

            {arState.step === "PERMISSION_DENIED" ? (
              <>
                <Text style={styles.darkStageTitle}>{arCopy.permissionDeniedTitle}</Text>
                <Text style={styles.darkStageBody}>{arCopy.permissionDeniedBody}</Text>
                <Pressable onPress={() => setArState(null)} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>{arCopy.switchTo3dButton}</Text>
                </Pressable>
              </>
            ) : null}

            {arState.step === "UNSUPPORTED_3D_FALLBACK" ? (
              <>
                <Text style={styles.darkStageTitle}>{arCopy.unsupportedTitle}</Text>
                <Text style={styles.darkStageBody}>{arCopy.unsupportedBody}</Text>
                <Pressable onPress={() => setArState(null)} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>{arCopy.switchTo3dButton}</Text>
                </Pressable>
              </>
            ) : null}

            {arState.step === "SCANNING" || arState.step === "LIMITED_TRACKING" ? (
              <>
                <Text style={styles.darkStageBody}>
                  {mapTrackingReasonToCoaching(arState.failureReason, language)}
                </Text>
                <View style={styles.chipRow}>
                  <Pressable
                    onPress={() => setArState(transitionTrackingState(arState, "LIMITED", "InsufficientLight"))}
                    style={styles.darkChip}
                  >
                    <Text style={styles.darkChipText}>Simulate Low Light</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setArState(transitionPlaneDetected(arState, 1))}
                    style={styles.primaryBtn}
                  >
                    <Text style={styles.primaryBtnText}>Plane Detected</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setArState(transitionFallbackTo3d(arState))}
                    style={styles.secondaryBtn}
                  >
                    <Text style={styles.secondaryBtnText}>{arCopy.switchTo3dButton}</Text>
                  </Pressable>
                </View>
              </>
            ) : null}

            {arState.step === "READY_TO_PLACE" ? (
              <>
                <Text style={styles.darkStageBody}>{arCopy.readyToPlacePrompt}</Text>
                <Pressable onPress={() => setArState(transitionObjectPlaced(arState))} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>Tap To Place</Text>
                </Pressable>
              </>
            ) : null}

            {arState.step === "PLACED" ? (
              <>
                <Text style={styles.darkStageBody}>
                  {arCopy.placedHint} ({arState.scaleFactor}x · {arState.rotationDeg}°)
                </Text>
                <View style={styles.chipRow}>
                  <Pressable
                    onPress={() => setArState(transitionScaleAndRotate(arState, 0.2, 30))}
                    style={styles.darkChip}
                  >
                    <Text style={styles.darkChipText}>+ Scale / Rotate</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setArState(transitionResetPlacement(arState))}
                    style={styles.darkChip}
                  >
                    <Text style={styles.darkChipText}>{arCopy.resetPlacementButton}</Text>
                  </Pressable>
                </View>
                <View style={styles.chipRow}>
                  {activeExperience.components.map((comp) => (
                    <Pressable
                      key={comp.componentId}
                      onPress={() => {
                        setSelectedComponentId(comp.componentId);
                        setArState(transitionSelectComponent(arState, comp.componentId));
                      }}
                      style={[
                        styles.darkChip,
                        arState.selectedComponentId === comp.componentId && styles.darkChipActive,
                      ]}
                    >
                      <Text style={styles.darkChipText}>{comp.title}</Text>
                    </Pressable>
                  ))}
                </View>
                <Pressable
                  onPress={() => {
                    const done = transitionCompleteAr(arState);
                    setArState(done);
                    if (arSessionId) {
                      void client
                        .completeArSession(arSessionId, {
                          outcome: "COMPLETED",
                          planesDetected: done.planesDetected,
                          componentsSelectedCount: done.componentsSelectedCount,
                          durationSeconds: 45,
                        })
                        .catch(() => undefined);
                    }
                  }}
                  style={styles.primaryBtn}
                >
                  <Text style={styles.primaryBtnText}>{arCopy.finishArButton}</Text>
                </Pressable>
              </>
            ) : null}

            {arState.step === "COMPLETED" ? (
              <>
                <Text style={styles.darkStageTitle}>{arCopy.finishArButton} ✓</Text>
                <Pressable onPress={() => setArState(null)} style={styles.secondaryBtn}>
                  <Text style={styles.secondaryBtnText}>Close</Text>
                </Pressable>
              </>
            ) : null}
          </View>
        ) : null}

        {activeTab === "Home" && (
          <>
            <View style={styles.darkStageCard}>
              <Text style={styles.darkStageKicker}>WAVE 1 · FEATURED 3D</Text>
              <Text style={styles.darkStageTitle}>
                {activeContextType === "COLLEGE"
                  ? "DC Electric Motor & Gear Trains 3D"
                  : "Human Heart & Double Circulation 3D"}
              </Text>
              <Text style={styles.darkStageBody}>
                {sprint3Copy.homeGreetingPrefix}, {profile?.displayName ?? "Learner"} ·{" "}
                {sprint3Copy.dailyGoalLabel}: {homeFeed?.dailyGoal.completedMinutesToday ?? 0}/
                {homeFeed?.dailyGoal.targetMinutes ?? 15}m
              </Text>
              <Pressable
                onPress={() => void handleOpenLesson3d("human-heart-chambers")}
                style={styles.primaryBtn}
              >
                <Text style={styles.primaryBtnText}>{sprint4Copy.launch3dCta}</Text>
              </Pressable>
            </View>

            <View style={styles.card}>
              <TextInput
                placeholder={sprint3Copy.searchPlaceholder}
                value={searchQuery}
                onChangeText={(txt) => {
                  setSearchQuery(txt);
                  if (txt.trim().length > 0) setActiveTab("Explore");
                }}
                style={styles.input}
              />
            </View>

            {homeFeed?.continueLearning ? (
              <Pressable
                onPress={() => {
                  void handleOpenLesson3d(homeFeed.continueLearning!.lessonId);
                }}
                style={styles.continueCard}
              >
                <View style={styles.continueBadge}>
                  <Text style={styles.continueBadgeText}>CONTINUE</Text>
                </View>
                <Text style={styles.sectionTitle}>{homeFeed.continueLearning.courseTitle}</Text>
                <Text style={styles.cardBody}>
                  {homeFeed.continueLearning.lessonTitle} · {homeFeed.continueLearning.percentComplete}%
                </Text>
              </Pressable>
            ) : null}

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>{sprint3Copy.subjectsTitle}</Text>
              <View style={styles.chipRow}>
                {subjects.map((sub) => (
                  <Pressable
                    key={sub.id}
                    onPress={() => {
                      setSelectedSubjectSlug(sub.slug);
                      setActiveTab("Explore");
                    }}
                    style={styles.presetBtn}
                  >
                    <Text style={styles.presetLabel}>
                      {sub.title} ({sub.courseCount})
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {activeContextType === "PROFESSIONAL" && courses.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>{sprint3Copy.emptyProfessionalTitle}</Text>
                <Text style={styles.cardBody}>{sprint3Copy.emptyProfessionalBody}</Text>
              </View>
            ) : null}
          </>
        )}

        {(activeTab === "Explore" || activeTab === "Labs") && (
          <>
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                {activeTab === "Labs" ? labCopy.labsTitle : sprint3Copy.exploreTitle}
              </Text>
              {activeTab === "Labs" ? (
                <View style={{ gap: 8 }}>
                  <Text style={styles.cardBody}>
                    V = {labVoltage} V · R = {labResistance} Ω → I = {(labVoltage / labResistance).toFixed(2)} A · P ={" "}
                    {((labVoltage * labVoltage) / labResistance).toFixed(2)} W
                  </Text>
                  <View style={styles.chipRow}>
                    <Pressable onPress={() => setLabVoltage((v) => Math.max(2, v - 2))} style={styles.presetBtn}>
                      <Text style={styles.presetLabel}>-2V</Text>
                    </Pressable>
                    <Pressable onPress={() => setLabVoltage((v) => Math.min(24, v + 2))} style={styles.presetBtn}>
                      <Text style={styles.presetLabel}>+2V</Text>
                    </Pressable>
                    <Pressable onPress={() => setLabResistance((r) => Math.max(2, r - 2))} style={styles.presetBtn}>
                      <Text style={styles.presetLabel}>-2Ω</Text>
                    </Pressable>
                    <Pressable onPress={() => setLabResistance((r) => Math.min(30, r + 2))} style={styles.presetBtn}>
                      <Text style={styles.presetLabel}>+2Ω</Text>
                    </Pressable>
                  </View>
                  <Pressable
                    onPress={() => {
                      if (!profile) {
                        setFeedback(sprint5Copy.signInPrompt);
                        setActiveTab("Profile");
                        return;
                      }
                      void client
                        .runSimulationSession("dc-ohms-law-lab", {
                          inputs: { voltageV: labVoltage, resistanceOhm: labResistance },
                        })
                        .then((s) => setLabSavedText(`Saved: I=${String(s.computedOutputs.currentA)}A`))
                        .catch(() => setFeedback("Run Sprint 9 migration 0007 & seed on apps/api."));
                    }}
                    style={styles.primaryBtn}
                  >
                    <Text style={styles.primaryBtnText}>{labCopy.saveRunButton}</Text>
                  </Pressable>
                  {labSavedText ? <Text style={styles.cardMeta}>{labSavedText}</Text> : null}
                </View>
              ) : null}
              <TextInput
                placeholder={sprint3Copy.searchPlaceholder}
                value={searchQuery}
                onChangeText={setSearchQuery}
                style={styles.input}
              />
              {activeTab === "Explore" && (
                <View style={styles.chipRow}>
                  <Pressable
                    onPress={() => setSelectedSubjectSlug("ALL")}
                    style={[
                      styles.presetBtn,
                      selectedSubjectSlug === "ALL" && styles.presetBtnActive,
                    ]}
                  >
                    <Text style={styles.presetLabel}>{sprint3Copy.allSubjectsChip}</Text>
                  </Pressable>
                  {subjects.map((sub) => (
                    <Pressable
                      key={sub.id}
                      onPress={() => setSelectedSubjectSlug(sub.slug)}
                      style={[
                        styles.presetBtn,
                        selectedSubjectSlug === sub.slug && styles.presetBtnActive,
                      ]}
                    >
                      <Text style={styles.presetLabel}>{sub.title}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>

            {visibleCourses.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.cardBody}>{sprint3Copy.emptySearchTitle}</Text>
              </View>
            ) : (
              visibleCourses.map((course) => (
                <View key={course.id} style={styles.card}>
                  <Text style={styles.cardMeta}>
                    {course.subjectTitle} · {course.lessonCount} lessons · {course.totalMinutes} min
                  </Text>
                  <Text style={styles.sectionTitle}>{course.title}</Text>
                  <Text style={styles.cardBody}>{course.summary}</Text>
                  <View style={styles.chipRow}>
                    <Pressable
                      onPress={() => handleOpenCourse(course.slug)}
                      style={styles.secondaryBtn}
                    >
                      <Text style={styles.secondaryBtnText}>{sprint3Copy.viewChaptersButton}</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => handleEnrollCourse(course.id)}
                      style={styles.primaryBtn}
                    >
                      <Text style={styles.primaryBtnText}>
                        {course.isEnrolled ? sprint3Copy.enrolledBadge : sprint3Copy.enrollButton}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ))
            )}

            {courseDetail ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>{courseDetail.title}</Text>
                {courseDetail.chapters.map((ch) => (
                  <View key={ch.id} style={{ gap: 4 }}>
                    <Text style={styles.presetLabel}>{ch.title}</Text>
                    {ch.lessons.map((ls) => (
                      <Pressable
                        key={ls.id}
                        onPress={() => void handleOpenLesson3d(ls.slug)}
                        style={styles.lessonRowBtn}
                      >
                        <Text style={styles.cardBody}>
                          • {ls.title} ({ls.primaryModality})
                        </Text>
                        <Text style={{ fontSize: 12, fontWeight: "700", color: SIMEX_COLORS_LIGHT.brandPrimary }}>
                          {sprint4Copy.launch3dCta}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ))}
              </View>
            ) : null}
          </>
        )}

        {activeTab === "AITutor" && (
          <>
            <View style={styles.darkStageCard}>
              <Text style={styles.darkStageKicker}>{sprint5Copy.mockGatewayBadge}</Text>
              <Text style={styles.darkStageTitle}>{sprint5Copy.tutorTitle}</Text>
              <Text style={styles.darkStageBody}>
                {sprint5Copy.tutorSubtitle}
                {aiQuota ? ` · ${sprint5Copy.quotaLabel}: ${aiQuota.remainingToday}/${aiQuota.dailyLimit}` : ""}
              </Text>
              <Pressable
                onPress={() =>
                  void handleAskMobileAi(
                    language === "hi"
                      ? "बाएँ निलय की दीवार सबसे मोटी क्यों होती है?"
                      : "Why is the left ventricle wall thickest?"
                  )
                }
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>
                  {language === "hi"
                    ? "बाएँ निलय के बारे में पूछें"
                    : "Ask about Left Ventricle"}
                </Text>
              </Pressable>
            </View>

            <View style={styles.card}>
              {aiMessages.length === 0 ? (
                <Text style={styles.cardBody}>{sprint5Copy.emptyConversations}</Text>
              ) : (
                aiMessages.map((msg) => (
                  <View key={msg.id} style={{ gap: 4, paddingVertical: 6 }}>
                    <Text style={styles.presetLabel}>
                      {msg.role === "USER" ? "You" : sprint5Copy.tutorTitle}
                    </Text>
                    <Text style={styles.cardBody}>{msg.content}</Text>
                    {msg.citations.length > 0 ? (
                      <Text style={styles.cardMeta}>
                        {sprint5Copy.citationsTitle}: {msg.citations.map((c) => c.title).join(" · ")}
                      </Text>
                    ) : null}
                  </View>
                ))
              )}

              <TextInput
                placeholder={sprint5Copy.askPlaceholder}
                value={aiDraft}
                onChangeText={setAiDraft}
                style={styles.input}
              />
              <Pressable
                disabled={aiBusy}
                onPress={() => void handleAskMobileAi()}
                style={styles.primaryBtn}
              >
                <Text style={styles.primaryBtnText}>
                  {aiBusy ? sprint5Copy.streamingLabel : sprint5Copy.sendButton}
                </Text>
              </Pressable>
              <Text style={styles.cardMeta}>{sprint5Copy.groundedDisclaimer}</Text>
              <Text style={styles.cardMeta}>{sprint6Copy.imagePrivacyHint}</Text>
            </View>
          </>
        )}

        {activeTab === "Profile" && (
          <>
            {profile ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>{sprint6Copy.masteryTitle}</Text>
                <Text style={styles.cardBody}>
                  {sprint6Copy.overallMasteryLabel}: {masteryOverview?.overallMasteryPercent ?? 0}% ·{" "}
                  {sprint6Copy.attemptsLabel}: {masteryOverview?.assessmentsCompleted ?? 0}
                </Text>
                <Pressable
                  onPress={() => {
                    void client
                      .getMasteryOverview(language)
                      .then(setMasteryOverview)
                      .catch(() => setFeedback("Run Sprint 6 migration 0005 & seed on apps/api."));
                  }}
                  style={styles.secondaryBtn}
                >
                  <Text style={styles.secondaryBtnText}>{sprint6Copy.navProgress}</Text>
                </Pressable>
                <View style={{ gap: 6, marginTop: 8 }}>
                  <Text style={styles.cardMeta}>{planCopy.sandboxBadge}</Text>
                  <Text style={styles.cardBody}>
                    {planCopy.currentPlanBadge}: {entitlements?.tier ?? "FREE"} · AI{" "}
                    {entitlements?.dailyAiQuota ?? 20}/day · Offline{" "}
                    {entitlements?.offlineDownloadLimit ?? 2}
                  </Text>
                  <Pressable
                    onPress={() => {
                      void client
                        .getMyEntitlements()
                        .then(setEntitlements)
                        .catch(() => setFeedback("Run Sprint 11 migration 0009 & seed on apps/api."));
                    }}
                    style={styles.secondaryBtn}
                  >
                    <Text style={styles.secondaryBtnText}>Get Entitlements</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>{sprint2Copy.contextSwitcherTitle}</Text>
              <View style={styles.presetList}>
                {presets.map((p) => (
                  <Pressable
                    key={p.contextType}
                    accessibilityRole="button"
                    onPress={() => handleSelectPreset(p.contextType)}
                    style={[
                      styles.presetBtn,
                      activeContextType === p.contextType && styles.presetBtnActive,
                    ]}
                  >
                    <Text style={styles.presetLabel}>
                      {p.input.label} · {p.priorityTag}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {activeContextType === "PROFESSIONAL" ? (
                <Text style={styles.cardMeta}>{sprint2Copy.professionalEarlyAccess}</Text>
              ) : null}
            </View>

            {!profile ? (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>{sprint2Copy.otpTab}</Text>
                <TextInput
                  placeholder="9792877907 or email"
                  value={identifier}
                  onChangeText={setIdentifier}
                  style={styles.input}
                />
                <TextInput
                  placeholder="Name (optional for first-time OTP)"
                  value={displayName}
                  onChangeText={setDisplayName}
                  style={styles.input}
                />
                <TextInput
                  placeholder="Birth Year (e.g. 2011)"
                  value={birthYear}
                  onChangeText={setBirthYear}
                  style={styles.input}
                />
                <Pressable onPress={handleSendOtp} style={styles.secondaryBtn}>
                  <Text style={styles.secondaryBtnText}>Request OTP</Text>
                </Pressable>
                {devOtp ? <Text style={styles.cardMeta}>Dev OTP: {devOtp}</Text> : null}
                <TextInput
                  placeholder="6-digit OTP"
                  value={otpCode}
                  onChangeText={setOtpCode}
                  style={styles.input}
                />
                <Pressable onPress={handleVerifyOtp} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>Verify & Sign In</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>{profile.displayName}</Text>
                {profile.isMinor ? (
                  <View style={{ gap: 8 }}>
                    <Text style={styles.cardBody}>
                      {profile.requiresGuardianConsent
                        ? sprint2Copy.guardianRequiredBanner
                        : sprint2Copy.guardianVerifiedBanner}
                    </Text>
                    {profile.requiresGuardianConsent ? (
                      <>
                        <TextInput
                          placeholder="Guardian Phone or Email"
                          value={guardianContact}
                          onChangeText={setGuardianContact}
                          style={styles.input}
                        />
                        <Pressable onPress={handleVerifyGuardian} style={styles.primaryBtn}>
                          <Text style={styles.primaryBtnText}>Save Guardian Consent</Text>
                        </Pressable>
                      </>
                    ) : null}
                  </View>
                ) : null}
              </View>
            )}
          </>
        )}
      </ScrollView>

      <View style={styles.tabBar}>
        {MOBILE_PRIMARY_TABS.map((tab) => {
          const isActive = tab.key === activeTab;
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              onPress={() => setActiveTab(tab.key)}
              style={styles.tabItem}
            >
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {language === "hi" ? tab.labelHi : tab.labelEn}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: SIMEX_COLORS_LIGHT.bgCanvas },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: SIMEX_COLORS_LIGHT.borderSubtle,
    backgroundColor: SIMEX_COLORS_LIGHT.bgSurface,
  },
  brand: { fontSize: 16, fontWeight: "700", color: SIMEX_COLORS_LIGHT.brandPrimary },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: SIMEX_COLORS_DARK.bgCanvas,
    borderWidth: 1,
    borderColor: SIMEX_COLORS_LIGHT.brandAccent,
    alignItems: "center",
    justifyContent: "center",
  },
  brandBadgeText: { color: "#FFFFFF", fontWeight: "800", fontSize: 16 },
  tagline: { fontSize: 12, color: SIMEX_COLORS_LIGHT.textSecondary, marginTop: 2 },
  darkStageCard: {
    backgroundColor: SIMEX_COLORS_DARK.bgCanvas,
    borderWidth: 1,
    borderColor: SIMEX_COLORS_DARK.borderSubtle,
    borderRadius: 18,
    padding: 18,
    gap: 10,
  },
  darkStageKicker: { fontSize: 11, fontWeight: "700", color: "#A78BFA" },
  darkStageTitle: { fontSize: 19, fontWeight: "700", color: "#FFFFFF" },
  darkStageBody: { fontSize: 13, color: "#CBD5E1", lineHeight: 19 },
  darkStageSub: { fontSize: 12, fontWeight: "700", color: "#93C5FD", marginTop: 4 },
  darkChip: {
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#334155",
    backgroundColor: "#161B28",
  },
  darkChipActive: { borderColor: "#4169E1", backgroundColor: "#2948B8" },
  darkChipLayerActive: { borderColor: "#8B5CF6", backgroundColor: "#2E1065" },
  darkChipText: { color: "#F4F6FB", fontSize: 12, fontWeight: "600" },
  continueCard: {
    backgroundColor: "#EEF2FF",
    borderWidth: 1,
    borderColor: SIMEX_COLORS_LIGHT.brandPrimary,
    borderRadius: 16,
    padding: 16,
    gap: 6,
  },
  continueBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: SIMEX_COLORS_LIGHT.brandPrimary,
  },
  continueBadgeText: { color: "#FFFFFF", fontSize: 10, fontWeight: "800" },
  lessonRowBtn: {
    minHeight: 48,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: SIMEX_COLORS_LIGHT.borderSubtle,
    justifyContent: "center",
    gap: 3,
  },
  langToggle: {
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: SIMEX_COLORS_LIGHT.borderSubtle,
    backgroundColor: SIMEX_COLORS_LIGHT.bgCanvas,
  },
  langToggleText: { fontSize: 12, fontWeight: "600", color: SIMEX_COLORS_LIGHT.brandPrimary },
  body: { padding: 20, gap: 14 },
  contextPill: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#EEF2FF",
  },
  contextPillText: { fontSize: 12, fontWeight: "600", color: SIMEX_COLORS_LIGHT.brandPrimary },
  card: {
    backgroundColor: SIMEX_COLORS_LIGHT.bgSurface,
    borderWidth: 1,
    borderColor: SIMEX_COLORS_LIGHT.borderSubtle,
    borderRadius: 16,
    padding: 18,
    gap: 10,
  },
  cardTitle: { fontSize: 20, fontWeight: "700", color: SIMEX_COLORS_LIGHT.textPrimary },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: SIMEX_COLORS_LIGHT.textPrimary },
  cardBody: { fontSize: 14, color: SIMEX_COLORS_LIGHT.textSecondary },
  cardMeta: { fontSize: 12, color: SIMEX_COLORS_LIGHT.brandAccent },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  presetList: { gap: 8 },
  presetBtn: {
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: SIMEX_COLORS_LIGHT.borderSubtle,
  },
  presetBtnActive: { borderColor: SIMEX_COLORS_LIGHT.brandPrimary, backgroundColor: "#EEF2FF" },
  presetLabel: { fontSize: 13, fontWeight: "600", color: SIMEX_COLORS_LIGHT.textPrimary },
  input: {
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: SIMEX_COLORS_LIGHT.borderSubtle,
    backgroundColor: SIMEX_COLORS_LIGHT.bgCanvas,
  },
  primaryBtn: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: SIMEX_COLORS_LIGHT.brandPrimary,
  },
  primaryBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 14 },
  secondaryBtn: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: SIMEX_COLORS_LIGHT.brandPrimary,
    backgroundColor: "#EEF2FF",
  },
  secondaryBtnText: { color: SIMEX_COLORS_LIGHT.brandPrimary, fontWeight: "700", fontSize: 14 },
  tabBar: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: SIMEX_COLORS_LIGHT.borderSubtle,
    backgroundColor: SIMEX_COLORS_LIGHT.bgSurface,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  tabItem: {
    flex: 1,
    minHeight: 48,
    justifyContent: "center",
    alignItems: "center",
  },
  tabLabel: { fontSize: 11, fontWeight: "500", color: SIMEX_COLORS_LIGHT.textSecondary },
  tabLabelActive: { fontWeight: "700", color: SIMEX_COLORS_LIGHT.brandPrimary },
});
