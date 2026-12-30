import { SimexApiError } from "@simex/api-client";
import type {
  CourseDetailResponse,
  CourseSummary,
  HomeRecommendationsResponse,
  LanguageCode,
  LearningContextType,
  SubjectSummary,
  UserProfileSummary,
} from "@simex/types";
import {
  SIMEX_BRAND,
  SIMEX_COLORS_LIGHT,
  SIMEX_SPRINT2_COPY,
  SIMEX_SPRINT3_COPY,
  formatContextBadgeLabel,
} from "@simex/ui";
import { normalizeLearnerIdentifier } from "@simex/validation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { DEFAULT_WAVE_1_CONTEXT, MOBILE_PRIMARY_TABS, type MobileTabKey } from "./navigation/tabConfig";
import {
  createMobileApiClient,
  filterMobileCourses,
  getWave1ContextPresets,
} from "./state/sessionModel";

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

  const visibleCourses = filterMobileCourses(courses, {
    labsOnly: activeTab === "Labs",
    subjectSlug: activeTab === "Explore" ? selectedSubjectSlug : "ALL",
    searchQuery: activeTab === "Explore" || activeTab === "Labs" ? searchQuery : "",
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>{SIMEX_BRAND.name}</Text>
          <Text style={styles.tagline}>{SIMEX_BRAND.tagline}</Text>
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

        {activeTab === "Home" && (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                {sprint3Copy.homeGreetingPrefix}, {profile?.displayName ?? "Learner"}
              </Text>
              <Text style={styles.cardBody}>
                {sprint3Copy.dailyGoalLabel}: {homeFeed?.dailyGoal.completedMinutesToday ?? 0} /{" "}
                {homeFeed?.dailyGoal.targetMinutes ?? 15} min
              </Text>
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
                  void handleOpenCourse(homeFeed.continueLearning!.courseSlug);
                  setActiveTab("Explore");
                }}
                style={styles.primaryBtn}
              >
                <Text style={styles.primaryBtnText}>
                  {sprint3Copy.continueLearningTitle}: {homeFeed.continueLearning.courseTitle}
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
                {activeTab === "Labs" ? "SIMEX AI Virtual Labs" : sprint3Copy.exploreTitle}
              </Text>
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
                      <Text key={ls.id} style={styles.cardBody}>
                        • {ls.title} ({ls.primaryModality})
                      </Text>
                    ))}
                  </View>
                ))}
              </View>
            ) : null}
          </>
        )}

        {activeTab === "AITutor" && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>SIMEX AI Tutor</Text>
            <Text style={styles.cardBody}>
              Context-aware bilingual tutor grounded in approved Wave 1 content ({activeContextType}). Streaming chat, voice & image doubt unlock in Sprint 5-6.
            </Text>
          </View>
        )}

        {activeTab === "Profile" && (
          <>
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
  tagline: { fontSize: 12, color: SIMEX_COLORS_LIGHT.textSecondary, marginTop: 2 },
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
