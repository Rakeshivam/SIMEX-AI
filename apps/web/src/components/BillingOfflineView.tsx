"use client";

import React, { useCallback, useEffect, useState } from "react";
import { SimexApiClient, SimexApiError } from "@simex/api-client";
import type {
  BillingEntitlementResponse,
  LanguageCode,
  OfflineDownloadManifestResponse,
  PlanSummaryView,
  SubscriptionTier,
} from "@simex/types";
import { SIMEX_COLORS_LIGHT, SIMEX_SHADOWS, SIMEX_SPRINT11_COPY } from "@simex/ui";

const FALLBACK_PLANS: Record<LanguageCode, PlanSummaryView[]> = {
  en: [
    {
      id: "preview-free",
      code: "FREE",
      title: "Free Explorer",
      description: "Start exploring Wave 1 CBSE & Engineering 3D lessons with daily AI Tutor access.",
      priceInrMonthly: 0,
      dailyAiQuota: 20,
      offlineDownloadLimit: 2,
      features: [
        "Selected Wave 1 3D & Desk AR lessons",
        "20 grounded AI Tutor questions / day",
        "Core deterministic Virtual Labs",
        "Up to 2 offline 3D lesson packs",
      ],
    },
    {
      id: "preview-plus",
      code: "PLUS",
      title: "SIMEX Plus",
      description: "Unlock the full Wave 1 library, higher AI Tutor usage, and offline exam prep.",
      priceInrMonthly: 149,
      dailyAiQuota: 100,
      offlineDownloadLimit: 12,
      features: [
        "Full Class 8–10 CBSE & Eng Year 1 3D/AR library",
        "100 grounded AI Tutor questions / day",
        "All 5 deterministic Virtual Labs with saved history",
        "Up to 12 checksummed offline 3D packs",
      ],
    },
    {
      id: "preview-pro",
      code: "PRO",
      title: "SIMEX Pro",
      description: "Maximum AI depth, voice/image priority, and full concept mastery analytics.",
      priceInrMonthly: 299,
      dailyAiQuota: 300,
      offlineDownloadLimit: 50,
      features: [
        "Everything in Plus + priority studio HD 3D assets",
        "300 grounded AI Tutor questions / day",
        "Voice & Image Doubt priority processing",
        "Up to 50 offline 3D & lab bundles",
      ],
    },
  ],
  hi: [
    {
      id: "preview-free",
      code: "FREE",
      title: "निःशुल्क एक्सप्लोरर",
      description: "वेव 1 के प्रमुख त्रिविमीय पाठ और दैनिक ट्यूटर सहायता निःशुल्क शुरू करें।",
      priceInrMonthly: 0,
      dailyAiQuota: 20,
      offlineDownloadLimit: 2,
      features: [
        "चयनित त्रिविमीय और डेस्क एआर पाठ",
        "प्रतिदिन 20 प्रमाणित ट्यूटर प्रश्न",
        "मुख्य वर्चुअल प्रयोगशालाएं",
        "अधिकतम 2 ऑफ़लाइन पाठ पैक",
      ],
    },
    {
      id: "preview-plus",
      code: "PLUS",
      title: "सिमेक्स प्लस",
      description: "संपूर्ण वेव 1 पुस्तकालय, अधिक ट्यूटर सीमा और ऑफ़लाइन अध्ययन पैक।",
      priceInrMonthly: 149,
      dailyAiQuota: 100,
      offlineDownloadLimit: 12,
      features: [
        "कक्षा 8–10 और इंजीनियरिंग प्रथम वर्ष की संपूर्ण सामग्री",
        "प्रतिदिन 100 प्रमाणित ट्यूटर प्रश्न",
        "सभी 5 वर्चुअल प्रयोगशालाएं व सहेजा इतिहास",
        "अधिकतम 12 ऑफ़लाइन पाठ पैक",
      ],
    },
    {
      id: "preview-pro",
      code: "PRO",
      title: "सिमेक्स प्रो",
      description: "अधिकतम ट्यूटर सीमा, वॉयस/चित्र प्राथमिकता और पूर्ण दक्षता विश्लेषण।",
      priceInrMonthly: 299,
      dailyAiQuota: 300,
      offlineDownloadLimit: 50,
      features: [
        "प्लस की सभी सुविधाएं और उच्च गुणवत्ता मॉडल",
        "प्रतिदिन 300 प्रमाणित ट्यूटर प्रश्न",
        "बोलकर व चित्र से पूछने की प्राथमिकता",
        "अधिकतम 50 ऑफ़लाइन पाठ पैक",
      ],
    },
  ],
};

const OFFLINE_EXPERIENCE_SLUGS = [
  { slug: "human-heart-cutaway", labelEn: "Human Heart Cutaway", labelHi: "मानव हृदय" },
  { slug: "eukaryotic-cell-compare", labelEn: "Eukaryotic Cell", labelHi: "यूकैरियोटिक कोशिका" },
  { slug: "electric-motor-cutaway", labelEn: "DC Electric Motor", labelHi: "विद्युत मोटर" },
];

export function BillingOfflineView({
  client,
  language,
  isAuthenticated,
  onRequestAuth,
}: {
  client: SimexApiClient;
  language: LanguageCode;
  isAuthenticated: boolean;
  onRequestAuth: () => void;
}) {
  const copy = SIMEX_SPRINT11_COPY[language];
  const [plans, setPlans] = useState<PlanSummaryView[]>(FALLBACK_PLANS[language]);
  const [entitlements, setEntitlements] = useState<BillingEntitlementResponse | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string>("human-heart-cutaway");
  const [manifest, setManifest] = useState<OfflineDownloadManifestResponse | null>(null);
  const [busyPlan, setBusyPlan] = useState<SubscriptionTier | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setPlans(FALLBACK_PLANS[language]);
  }, [language]);

  const loadBilling = useCallback(async () => {
    try {
      const livePlans = await client.getBillingPlans(language);
      if (livePlans.length > 0) setPlans(livePlans);
    } catch {
      // Retain SSR-safe Wave 1 pricing hypothesis fallback cards
    }
    if (!isAuthenticated) {
      setEntitlements(null);
      return;
    }
    try {
      const me = await client.getMyEntitlements();
      setEntitlements(me);
    } catch {
      // Ignore if migration 0009 isn't applied yet on local DB
    }
  }, [client, language, isAuthenticated]);

  useEffect(() => {
    void loadBilling();
  }, [loadBilling]);

  async function handleActivateSandbox(planCode: SubscriptionTier) {
    if (!isAuthenticated) {
      onRequestAuth();
      return;
    }
    setBusyPlan(planCode);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const idempotencyKey = `sandbox-${planCode.toLowerCase()}-${Date.now()}`;
      const updated = await client.verifyPurchase({
        planCode,
        provider: "MOCK_DEV",
        idempotencyKey,
      });
      setEntitlements(updated);
      setStatusMessage(
        language === "hi"
          ? `${planCode} परीक्षण योजना सक्रिय हो गई (₹0 वास्तविक शुल्क)।`
          : `${planCode} activated via MOCK_DEV sandbox (₹0 real charge).`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof SimexApiError
          ? `${err.code}: ${err.message}`
          : "Run migration 0009 & seed on apps/api before verifying sandbox plans."
      );
    } finally {
      setBusyPlan(null);
    }
  }

  async function handleCancelRenewal() {
    if (!isAuthenticated) {
      onRequestAuth();
      return;
    }
    setBusyAction(true);
    setErrorMessage(null);
    try {
      const updated = await client.cancelSubscription();
      setEntitlements(updated);
      setStatusMessage(
        language === "hi"
          ? "अगले चक्र का नवीनीकरण रोक दिया गया है।"
          : "Auto-renewal disabled at period end."
      );
    } catch (err) {
      setErrorMessage(err instanceof SimexApiError ? err.message : "Could not cancel renewal.");
    } finally {
      setBusyAction(false);
    }
  }

  async function handleInspectManifest() {
    if (!isAuthenticated) {
      onRequestAuth();
      return;
    }
    setBusyAction(true);
    setErrorMessage(null);
    try {
      const res = await client.getOfflineDownloadManifest(selectedSlug);
      setManifest(res);
    } catch (err) {
      setErrorMessage(
        err instanceof SimexApiError
          ? `${err.code}: ${err.message}`
          : "Could not load offline manifest from apps/api."
      );
    } finally {
      setBusyAction(false);
    }
  }

  const activeTier: SubscriptionTier = entitlements?.tier ?? "FREE";

  return (
    <div style={{ display: "grid", gap: 20 }}>
      {/* Header & Dev Sandbox Disclosure */}
      <div
        className="simex-dark-stage"
        style={{
          borderRadius: 20,
          padding: "22px 24px",
          color: "#FFFFFF",
          display: "grid",
          gap: 10,
          boxShadow: SIMEX_SHADOWS.glowViolet,
        }}
      >
        <span
          style={{
            justifySelf: "start",
            padding: "4px 11px",
            borderRadius: 999,
            background: "rgba(233, 162, 59, 0.22)",
            border: "1px solid rgba(233, 162, 59, 0.5)",
            fontSize: 11,
            fontWeight: 700,
            color: "#FDE68A",
          }}
        >
          {copy.sandboxBadge}
        </span>
        <h1 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 25 }}>
          {copy.plansTitle}
        </h1>
        <p style={{ margin: 0, fontSize: 13, color: "#CBD5E1", maxWidth: 680 }}>
          {copy.plansSubtitle}
        </p>

        {entitlements && (
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 12, color: "#DDD6FE" }}>
            <span>
              <strong>Tier:</strong> {entitlements.tier} ({entitlements.status})
            </span>
            <span>
              <strong>AI Quota:</strong> {entitlements.dailyAiQuota}/day
            </span>
            <span>
              <strong>Offline Limit:</strong> {entitlements.offlineDownloadLimit} packs
            </span>
            {entitlements.cancelAtPeriodEnd && (
              <span style={{ color: "#FCA5A5", fontWeight: 700 }}>Renewal canceled at period end</span>
            )}
          </div>
        )}
      </div>

      {statusMessage && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            background: "#ECFDF5",
            border: "1px solid #A7F3D0",
            color: "#065F46",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {statusMessage}
        </div>
      )}
      {errorMessage && (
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
          {errorMessage}
        </div>
      )}

      {/* B2C Plan Cards Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
        {plans.map((plan) => {
          const isCurrent = plan.code === activeTier;
          const isPopular = plan.code === "PLUS";
          return (
            <section
              key={plan.code}
              className="simex-card"
              style={{
                padding: 20,
                display: "grid",
                gap: 12,
                alignContent: "space-between",
                borderColor: isPopular
                  ? SIMEX_COLORS_LIGHT.brandPrimary
                  : isCurrent
                    ? SIMEX_COLORS_LIGHT.semanticSuccess
                    : SIMEX_COLORS_LIGHT.borderSubtle,
                boxShadow: isPopular ? SIMEX_SHADOWS.glowBlue : undefined,
              }}
            >
              <div style={{ display: "grid", gap: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ fontSize: 18, fontFamily: "var(--font-display)" }}>{plan.title}</strong>
                  {isCurrent && (
                    <span
                      style={{
                        padding: "3px 9px",
                        borderRadius: 999,
                        background: "#ECFDF5",
                        color: "#16A36A",
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    >
                      {copy.currentPlanBadge}
                    </span>
                  )}
                </div>

                <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                  <span style={{ fontSize: 30, fontWeight: 800 }}>₹{plan.priceInrMonthly}</span>
                  <span style={{ fontSize: 12, color: SIMEX_COLORS_LIGHT.textSecondary }}>/month</span>
                </div>

                <p style={{ margin: 0, fontSize: 13, color: SIMEX_COLORS_LIGHT.textSecondary, lineHeight: 1.45 }}>
                  {plan.description}
                </p>

                <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 6, fontSize: 12 }}>
                  {plan.features.map((feat) => (
                    <li key={feat}>{feat}</li>
                  ))}
                </ul>
              </div>

              <div style={{ display: "grid", gap: 8 }}>
                <button
                  type="button"
                  disabled={busyPlan !== null || isCurrent}
                  onClick={() => void handleActivateSandbox(plan.code)}
                  style={{
                    padding: "10px 14px",
                    borderRadius: 10,
                    border: "none",
                    background: isCurrent
                      ? SIMEX_COLORS_LIGHT.bgSurfaceElevated
                      : isPopular
                        ? SIMEX_COLORS_LIGHT.brandPrimary
                        : "#171A26",
                    color: isCurrent ? SIMEX_COLORS_LIGHT.textSecondary : "#FFFFFF",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: isCurrent ? "default" : "pointer",
                  }}
                >
                  {isCurrent ? copy.currentPlanBadge : copy.activatePlanButton}
                </button>

                {isCurrent && plan.code !== "FREE" && !entitlements?.cancelAtPeriodEnd && (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void handleCancelRenewal()}
                    style={{
                      padding: "8px 12px",
                      borderRadius: 9,
                      border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
                      background: "#FFFFFF",
                      color: SIMEX_COLORS_LIGHT.semanticError,
                      fontWeight: 600,
                      fontSize: 12,
                      cursor: "pointer",
                    }}
                  >
                    {copy.cancelPlanButton}
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Offline SHA-256 GLB Bundle Inspector */}
      <section className="simex-card" style={{ padding: 20, display: "grid", gap: 14 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontFamily: "var(--font-display)" }}>
            {copy.offlineTitle}
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: SIMEX_COLORS_LIGHT.textSecondary }}>
            {copy.offlineSubtitle}
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <select
            value={selectedSlug}
            onChange={(e) => setSelectedSlug(e.target.value)}
            aria-label="Select 3D experience pack"
            style={{
              padding: "9px 12px",
              borderRadius: 10,
              border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
              fontSize: 13,
              background: "#FFFFFF",
            }}
          >
            {OFFLINE_EXPERIENCE_SLUGS.map((item) => (
              <option key={item.slug} value={item.slug}>
                {language === "hi" ? item.labelHi : item.labelEn} ({item.slug})
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={busyAction}
            onClick={() => void handleInspectManifest()}
            style={{
              padding: "9px 16px",
              borderRadius: 10,
              border: "none",
              background: SIMEX_COLORS_LIGHT.brandAccent,
              color: "#FFFFFF",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            {copy.fetchManifestButton}
          </button>
        </div>

        {manifest && (
          <div
            style={{
              padding: 14,
              borderRadius: 12,
              background: SIMEX_COLORS_LIGHT.bgSurfaceElevated,
              border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
              display: "grid",
              gap: 8,
              fontSize: 12,
            }}
          >
            <div>
              <strong>{manifest.experienceSlug}</strong> · v{manifest.version} ·{" "}
              {(manifest.totalByteSize / 1_000_000).toFixed(2)} MB total · Limit:{" "}
              {manifest.offlineDownloadLimit} packs ({manifest.tier})
            </div>
            <div style={{ fontFamily: "monospace", wordBreak: "break-all" }}>
              bundleSha256: {manifest.bundleSha256}
            </div>
            <div style={{ display: "grid", gap: 4 }}>
              {manifest.assets.map((asset) => (
                <div
                  key={`${asset.qualityTier}-${asset.sha256}`}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 8,
                    paddingTop: 6,
                    borderTop: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
                  }}
                >
                  <span>
                    <strong>{asset.qualityTier}</strong> ({asset.compression}) ·{" "}
                    {(asset.byteSize / 1_000_000).toFixed(2)} MB
                  </span>
                  <span style={{ fontFamily: "monospace", color: SIMEX_COLORS_LIGHT.textSecondary }}>
                    sha256: {asset.sha256.slice(0, 18)}…
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Recent Server-Verified Purchase Ledger */}
      {entitlements && entitlements.recentPurchases.length > 0 && (
        <section className="simex-card" style={{ padding: 18, display: "grid", gap: 10 }}>
          <h3 style={{ margin: 0, fontSize: 15 }}>Recent Verified Ledger (Idempotent)</h3>
          <div style={{ display: "grid", gap: 6, fontSize: 12 }}>
            {entitlements.recentPurchases.map((p) => (
              <div
                key={p.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 8,
                  padding: "8px 10px",
                  borderRadius: 8,
                  background: SIMEX_COLORS_LIGHT.bgSurfaceElevated,
                }}
              >
                <span>
                  <strong>{p.planCode}</strong> · ₹{p.amountInr} · {p.provider} ({p.status})
                </span>
                <span style={{ fontFamily: "monospace", color: SIMEX_COLORS_LIGHT.textSecondary }}>
                  {p.idempotencyKey}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
