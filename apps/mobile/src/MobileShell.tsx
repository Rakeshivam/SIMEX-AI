import type { LanguageCode, LearningContextType } from "@simex/types";
import { SIMEX_BRAND, SIMEX_COLORS_LIGHT, formatContextBadgeLabel } from "@simex/ui";
import { useState } from "react";
import { Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import { DEFAULT_WAVE_1_CONTEXT, MOBILE_PRIMARY_TABS, type MobileTabKey } from "./navigation/tabConfig";

export function MobileShell() {
  const [activeTab, setActiveTab] = useState<MobileTabKey>("Home");
  const [activeContext] = useState<LearningContextType>(DEFAULT_WAVE_1_CONTEXT);
  const [language, setLanguage] = useState<LanguageCode>("en");

  const currentTab = MOBILE_PRIMARY_TABS.find((t) => t.key === activeTab) ?? MOBILE_PRIMARY_TABS[0];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>{SIMEX_BRAND.name}</Text>
          <Text style={styles.tagline}>{SIMEX_BRAND.tagline}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => setLanguage((prev) => (prev === "en" ? "hi" : "en"))}
          style={styles.langToggle}
        >
          <Text style={styles.langToggleText}>{language === "en" ? "EN / हिन्दी" : "हिन्दी / EN"}</Text>
        </Pressable>
      </View>

      <View style={styles.body}>
        <View style={styles.contextPill}>
          <Text style={styles.contextPillText}>{formatContextBadgeLabel(activeContext, language)}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {language === "hi" ? currentTab.labelHi : currentTab.labelEn}
          </Text>
          <Text style={styles.cardBody}>{currentTab.subtitle}</Text>
          <Text style={styles.cardMeta}>Expo Development Build Shell (Markerless AR bridge ready for Sprint 7-8)</Text>
        </View>
      </View>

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
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: SIMEX_COLORS_LIGHT.borderSubtle,
    backgroundColor: SIMEX_COLORS_LIGHT.bgCanvas,
  },
  langToggleText: { fontSize: 12, fontWeight: "600", color: SIMEX_COLORS_LIGHT.brandPrimary },
  body: { flex: 1, padding: 20, gap: 14 },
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
    gap: 8,
  },
  cardTitle: { fontSize: 20, fontWeight: "700", color: SIMEX_COLORS_LIGHT.textPrimary },
  cardBody: { fontSize: 14, color: SIMEX_COLORS_LIGHT.textSecondary },
  cardMeta: { fontSize: 12, color: SIMEX_COLORS_LIGHT.brandAccent, marginTop: 4 },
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
