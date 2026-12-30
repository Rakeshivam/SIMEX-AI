import { SimexApiError } from "@simex/api-client";
import type { LanguageCode, LearningContextType, UserProfileSummary } from "@simex/types";
import { SIMEX_BRAND, SIMEX_COLORS_LIGHT, SIMEX_SPRINT2_COPY, formatContextBadgeLabel } from "@simex/ui";
import { normalizeLearnerIdentifier } from "@simex/validation";
import { useMemo, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { DEFAULT_WAVE_1_CONTEXT, MOBILE_PRIMARY_TABS, type MobileTabKey } from "./navigation/tabConfig";
import { createMobileApiClient, getWave1ContextPresets } from "./state/sessionModel";

export function MobileShell() {
  const [activeTab, setActiveTab] = useState<MobileTabKey>("Home");
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [accessToken, setAccessToken] = useState<string | undefined>(undefined);
  const [profile, setProfile] = useState<UserProfileSummary | null>(null);
  const [identifier, setIdentifier] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [birthYear, setBirthYear] = useState("2011");
  const [guardianContact, setGuardianContact] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const client = useMemo(
    () =>
      createMobileApiClient(
        () => accessToken,
        () => profile?.activeContext?.id
      ),
    [accessToken, profile?.activeContext?.id]
  );

  const copy = SIMEX_SPRINT2_COPY[language];
  const currentTab = MOBILE_PRIMARY_TABS.find((t) => t.key === activeTab) ?? MOBILE_PRIMARY_TABS[0];
  const activeContextType: LearningContextType =
    profile?.activeContext?.contextType ?? DEFAULT_WAVE_1_CONTEXT;
  const presets = getWave1ContextPresets(language);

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
      setFeedback(`Sign in first to persist ${contextType} context.`);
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

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {language === "hi" ? currentTab.labelHi : currentTab.labelEn}
          </Text>
          <Text style={styles.cardBody}>{currentTab.subtitle}</Text>
          {feedback ? <Text style={styles.cardMeta}>{feedback}</Text> : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{copy.contextSwitcherTitle}</Text>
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
            <Text style={styles.cardMeta}>{copy.professionalEarlyAccess}</Text>
          ) : null}
        </View>

        {!profile ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{copy.otpTab}</Text>
            <TextInput
              placeholder="+919876543210 or email"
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
                    ? copy.guardianRequiredBanner
                    : copy.guardianVerifiedBanner}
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
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: SIMEX_COLORS_LIGHT.brandPrimary,
  },
  primaryBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 14 },
  secondaryBtn: {
    minHeight: 48,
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
