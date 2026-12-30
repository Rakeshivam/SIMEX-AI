"use client";

import { SimexApiClient, SimexApiError } from "@simex/api-client";
import type { LanguageCode, LearningContextType, UserProfileSummary } from "@simex/types";
import { SIMEX_COLORS_LIGHT, SIMEX_SPRINT2_COPY, formatContextBadgeLabel } from "@simex/ui";
import { normalizeLearnerIdentifier } from "@simex/validation";
import { useMemo, useState } from "react";
import { CatalogDiscoverySection } from "./CatalogDiscoverySection";

type AuthTab = "login" | "register" | "otp";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000/v1";

export function IdentityWorkspace({ initialLanguage = "en" }: { initialLanguage?: LanguageCode }) {
  const [language, setLanguage] = useState<LanguageCode>(initialLanguage);
  const [tab, setTab] = useState<AuthTab>("register");
  const [accessToken, setAccessToken] = useState<string | undefined>(undefined);
  const [refreshToken, setRefreshToken] = useState<string | undefined>(undefined);
  const [profile, setProfile] = useState<UserProfileSummary | null>(null);

  // Form inputs
  const [identifier, setIdentifier] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [birthYear, setBirthYear] = useState("2011");
  const [guardianContact, setGuardianContact] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpPreview, setOtpPreview] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const client = useMemo(
    () =>
      new SimexApiClient({
        baseUrl: API_BASE,
        getAccessToken: () => accessToken,
        getActiveContextId: () => profile?.activeContext?.id,
      }),
    [accessToken, profile?.activeContext?.id]
  );

  const copy = SIMEX_SPRINT2_COPY[language];
  const parsedBirthYear = Number(birthYear);
  const isMinorInput = Number.isInteger(parsedBirthYear) && new Date().getFullYear() - parsedBirthYear < 18;

  async function handleToggleLanguage() {
    const next: LanguageCode = language === "en" ? "hi" : "en";
    setLanguage(next);
    if (accessToken && profile) {
      try {
        const updated = await client.updateProfileMe({ preferredLanguage: next });
        setProfile(updated);
      } catch {
        // Keep local language selection responsive even if token expired
      }
    }
  }

  function applyError(err: unknown) {
    if (err instanceof SimexApiError) {
      setErrorMessage(`${err.code}: ${err.message}`);
    } else if (err instanceof TypeError && err.message.toLowerCase().includes("fetch")) {
      setErrorMessage(
        `Cannot reach SIMEX AI API (${API_BASE}). Make sure apps/api is running or restarted: pnpm --filter @simex/api run dev`
      );
    } else if (err instanceof Error) {
      setErrorMessage(err.message);
    } else {
      setErrorMessage("Unexpected error occurred.");
    }
  }

  async function handleRegister() {
    setErrorMessage(null);
    setStatusMessage(null);
    if (displayName.trim().length < 2) {
      setErrorMessage("Please enter your Full Name (minimum 2 characters).");
      return;
    }
    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters.");
      return;
    }

    setBusy(true);
    try {
      const normalized = normalizeLearnerIdentifier(identifier);
      const isPhone = normalized.startsWith("+");
      const session = await client.register({
        ...(isPhone ? { phoneE164: normalized } : { email: normalized }),
        password,
        displayName: displayName.trim(),
        preferredLanguage: language,
        dateOfBirthYear: Number.isInteger(parsedBirthYear) ? parsedBirthYear : undefined,
        acceptTermsVersion: "2026.1",
        acceptPrivacyVersion: "2026.1",
        ...(guardianContact.trim() ? { guardianContact: guardianContact.trim() } : {}),
      });
      setAccessToken(session.tokens.accessToken);
      setRefreshToken(session.tokens.refreshToken);
      setProfile(session.profile);
      setLanguage(session.profile.preferredLanguage);
      setStatusMessage("Account created. Choose your Wave 1 learning context below.");
    } catch (err) {
      applyError(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleLogin() {
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const session = await client.login({
        identifier: normalizeLearnerIdentifier(identifier),
        password,
      });
      setAccessToken(session.tokens.accessToken);
      setRefreshToken(session.tokens.refreshToken);
      setProfile(session.profile);
      setLanguage(session.profile.preferredLanguage);
      setStatusMessage("Signed in cleanly.");
    } catch (err) {
      applyError(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleRequestOtp() {
    setBusy(true);
    setErrorMessage(null);
    try {
      const res = await client.requestOtp({
        identifier: normalizeLearnerIdentifier(identifier),
        purpose: "LOGIN",
      });
      setOtpPreview(res.devOtpPreview ?? null);
      setStatusMessage(`OTP sent via ${res.channel} (expires in ${res.expiresInSeconds}s).`);
    } catch (err) {
      applyError(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp() {
    setBusy(true);
    setErrorMessage(null);
    try {
      const session = await client.verifyOtp({
        identifier: normalizeLearnerIdentifier(identifier),
        purpose: "LOGIN",
        code: otpCode.trim(),
        ...(displayName.trim() ? { displayName: displayName.trim() } : {}),
        preferredLanguage: language,
      });
      setAccessToken(session.tokens.accessToken);
      setRefreshToken(session.tokens.refreshToken);
      setProfile(session.profile);
      setOtpPreview(null);
    } catch (err) {
      applyError(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleAddContext(contextType: LearningContextType) {
    if (!accessToken) return;
    setBusy(true);
    setErrorMessage(null);
    try {
      const presets: Record<
        LearningContextType,
        { label: string; boardOrUniversity: string; gradeOrSemester: string; streamOrRole: string }
      > = {
        SCHOOL: {
          label: "Class 10 CBSE",
          boardOrUniversity: "CBSE / NCERT",
          gradeOrSemester: "Class 10",
          streamOrRole: "Science & Math",
        },
        COLLEGE: {
          label: "Engineering Year 1",
          boardOrUniversity: "B.Tech Foundation",
          gradeOrSemester: "Semester 1",
          streamOrRole: "Engineering Physics",
        },
        PROFESSIONAL: {
          label: "Industry & Safety",
          boardOrUniversity: "SIMEX Wave 2+",
          gradeOrSemester: "Preview",
          streamOrRole: "Engineering Procedures",
        },
      };

      const created = await client.createContext({
        contextType,
        ...presets[contextType],
        preferredLanguage: language,
        isDefault: true,
      });
      const updated = await client.activateContext(created.id);
      setProfile(updated);
      setStatusMessage(`Active context switched to ${created.label}.`);
    } catch (err) {
      applyError(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleActivateContext(contextId: string) {
    setBusy(true);
    setErrorMessage(null);
    try {
      const updated = await client.activateContext(contextId);
      setProfile(updated);
      setLanguage(updated.preferredLanguage);
    } catch (err) {
      applyError(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyGuardianConsent() {
    if (!guardianContact.trim()) {
      setErrorMessage("Enter a parent/guardian email or phone before verifying DPDP consent.");
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    try {
      await client.submitConsent({
        consentType: "MINOR_GUARDIAN",
        version: "2026.1",
        granted: true,
        guardianContact: guardianContact.trim(),
      });
      const refreshed = await client.getProfileMe();
      setProfile(refreshed);
      setStatusMessage("Guardian consent verified.");
    } catch (err) {
      applyError(err);
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    try {
      if (accessToken) {
        await client.logout(refreshToken);
      }
    } finally {
      setAccessToken(undefined);
      setRefreshToken(undefined);
      setProfile(null);
      setStatusMessage("Logged out cleanly.");
    }
  }

  return (
    <>
      <section
      style={{
        marginTop: 28,
        backgroundColor: SIMEX_COLORS_LIGHT.bgSurface,
        border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
        borderRadius: 16,
        padding: 24,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 18,
        }}
      >
        <h2 style={{ margin: 0, fontSize: 20 }}>{copy.accountTitle}</h2>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            type="button"
            onClick={handleToggleLanguage}
            style={{
              minHeight: 40,
              padding: "8px 14px",
              borderRadius: 999,
              border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
              backgroundColor: SIMEX_COLORS_LIGHT.bgCanvas,
              color: SIMEX_COLORS_LIGHT.brandPrimary,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {language === "en" ? "EN / हिन्दी" : "हिन्दी / EN"}
          </button>
          {profile && (
            <button
              type="button"
              onClick={handleLogout}
              style={{
                minHeight: 40,
                padding: "8px 14px",
                borderRadius: 999,
                border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
                backgroundColor: "#FFF",
                color: SIMEX_COLORS_LIGHT.textPrimary,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {copy.signOutButton}
            </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <p style={{ color: SIMEX_COLORS_LIGHT.semanticError, marginTop: 0, fontWeight: 600 }}>{errorMessage}</p>
      )}
      {statusMessage && (
        <p style={{ color: SIMEX_COLORS_LIGHT.semanticSuccess, marginTop: 0, fontWeight: 600 }}>{statusMessage}</p>
      )}

      {!profile ? (
        <div>
          <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
            {(
              [
                ["register", copy.registerTab],
                ["login", copy.signInTab],
                ["otp", copy.otpTab],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                style={{
                  minHeight: 40,
                  padding: "8px 14px",
                  borderRadius: 10,
                  border: `1px solid ${
                    tab === key ? SIMEX_COLORS_LIGHT.brandPrimary : SIMEX_COLORS_LIGHT.borderSubtle
                  }`,
                  backgroundColor: tab === key ? "#EEF2FF" : "#FFF",
                  color: tab === key ? SIMEX_COLORS_LIGHT.brandPrimary : SIMEX_COLORS_LIGHT.textSecondary,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ display: "grid", gap: 10, maxWidth: 460 }}>
            <input
              placeholder="Email or +91 phone (e.g. +919876543210)"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              style={{ minHeight: 42, padding: "8px 12px", borderRadius: 10, border: "1px solid #E5E8F0" }}
            />

            {tab !== "otp" && (
              <input
                type="password"
                placeholder="Password (min 8 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ minHeight: 42, padding: "8px 12px", borderRadius: 10, border: "1px solid #E5E8F0" }}
              />
            )}

            {tab === "register" && (
              <>
                <input
                  placeholder="Full Name (e.g. Aarav Sharma)"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  style={{ minHeight: 42, padding: "8px 12px", borderRadius: 10, border: "1px solid #E5E8F0" }}
                />
                <input
                  placeholder="Birth Year (e.g. 2011)"
                  value={birthYear}
                  onChange={(e) => setBirthYear(e.target.value)}
                  style={{ minHeight: 42, padding: "8px 12px", borderRadius: 10, border: "1px solid #E5E8F0" }}
                />
                {isMinorInput && (
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      backgroundColor: "#FFFBEB",
                      border: "1px solid #FDE68A",
                      display: "grid",
                      gap: 8,
                    }}
                  >
                    <small style={{ color: "#92400E", fontWeight: 600 }}>{copy.guardianRequiredBanner}</small>
                    <input
                      placeholder="Parent/Guardian Email or Phone (optional now, required for minor verify)"
                      value={guardianContact}
                      onChange={(e) => setGuardianContact(e.target.value)}
                      style={{ minHeight: 40, padding: "8px 12px", borderRadius: 8, border: "1px solid #FCD34D" }}
                    />
                  </div>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRegister}
                  style={{
                    minHeight: 44,
                    borderRadius: 12,
                    border: "none",
                    backgroundColor: SIMEX_COLORS_LIGHT.brandPrimary,
                    color: "#FFF",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {copy.registerTab}
                </button>
              </>
            )}

            {tab === "login" && (
              <button
                type="button"
                disabled={busy}
                onClick={handleLogin}
                style={{
                  minHeight: 44,
                  borderRadius: 12,
                  border: "none",
                  backgroundColor: SIMEX_COLORS_LIGHT.brandPrimary,
                  color: "#FFF",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {copy.signInTab}
              </button>
            )}

            {tab === "otp" && (
              <div style={{ display: "grid", gap: 10 }}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRequestOtp}
                  style={{
                    minHeight: 42,
                    borderRadius: 12,
                    border: `1px solid ${SIMEX_COLORS_LIGHT.brandPrimary}`,
                    backgroundColor: "#EEF2FF",
                    color: SIMEX_COLORS_LIGHT.brandPrimary,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Send 6-Digit OTP
                </button>
                {otpPreview && (
                  <small style={{ color: SIMEX_COLORS_LIGHT.brandAccent, fontWeight: 600 }}>
                    Dev OTP Preview: {otpPreview}
                  </small>
                )}
                <input
                  placeholder="Enter 6-digit OTP"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  style={{ minHeight: 42, padding: "8px 12px", borderRadius: 10, border: "1px solid #E5E8F0" }}
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleVerifyOtp}
                  style={{
                    minHeight: 44,
                    borderRadius: 12,
                    border: "none",
                    backgroundColor: SIMEX_COLORS_LIGHT.brandPrimary,
                    color: "#FFF",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Verify & Continue
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 16 }}>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <strong>{profile.displayName}</strong>
            <span
              style={{
                padding: "4px 10px",
                borderRadius: 999,
                backgroundColor: "#EEF2FF",
                color: SIMEX_COLORS_LIGHT.brandPrimary,
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {profile.activeContext
                ? formatContextBadgeLabel(profile.activeContext.contextType, language)
                : "No Context Selected"}
            </span>
          </div>

          {profile.isMinor && (
            <div
              style={{
                padding: 12,
                borderRadius: 12,
                backgroundColor: profile.requiresGuardianConsent ? "#FFFBEB" : "#ECFDF5",
                border: `1px solid ${profile.requiresGuardianConsent ? "#FCD34D" : "#86EFAC"}`,
                display: "grid",
                gap: 8,
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 600 }}>
                {profile.requiresGuardianConsent ? copy.guardianRequiredBanner : copy.guardianVerifiedBanner}
              </span>
              {profile.requiresGuardianConsent && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <input
                    placeholder="Guardian Email / Phone"
                    value={guardianContact}
                    onChange={(e) => setGuardianContact(e.target.value)}
                    style={{ minHeight: 40, padding: "6px 10px", borderRadius: 8, border: "1px solid #D1D5DB" }}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleVerifyGuardianConsent}
                    style={{
                      minHeight: 40,
                      padding: "6px 14px",
                      borderRadius: 8,
                      border: "none",
                      backgroundColor: SIMEX_COLORS_LIGHT.semanticSuccess,
                      color: "#FFF",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Record Guardian Consent
                  </button>
                </div>
              )}
            </div>
          )}

          <div>
            <h3 style={{ margin: "0 0 8px", fontSize: 16 }}>{copy.contextSwitcherTitle}</h3>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
              {profile.contexts.map((ctx) => {
                const isActive = ctx.id === profile.activeContext?.id;
                return (
                  <button
                    key={ctx.id}
                    type="button"
                    onClick={() => handleActivateContext(ctx.id)}
                    style={{
                      minHeight: 40,
                      padding: "6px 14px",
                      borderRadius: 999,
                      border: `1px solid ${
                        isActive ? SIMEX_COLORS_LIGHT.brandPrimary : SIMEX_COLORS_LIGHT.borderSubtle
                      }`,
                      backgroundColor: isActive ? SIMEX_COLORS_LIGHT.brandPrimary : "#FFF",
                      color: isActive ? "#FFF" : SIMEX_COLORS_LIGHT.textPrimary,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {ctx.label} ({ctx.contextType})
                  </button>
                );
              })}
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleAddContext("SCHOOL")}
                style={{ minHeight: 40, padding: "6px 12px", borderRadius: 10, border: "1px solid #E5E8F0", cursor: "pointer" }}
              >
                + Add School (Class 10 CBSE)
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleAddContext("COLLEGE")}
                style={{ minHeight: 40, padding: "6px 12px", borderRadius: 10, border: "1px solid #E5E8F0", cursor: "pointer" }}
              >
                + Add College (Eng Year 1)
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleAddContext("PROFESSIONAL")}
                style={{ minHeight: 40, padding: "6px 12px", borderRadius: 10, border: "1px solid #E5E8F0", cursor: "pointer" }}
              >
                + Add Professional (Wave 2+)
              </button>
            </div>

            {profile.activeContext?.waveStatus === "WAVE_2_UPCOMING" && (
              <p style={{ marginTop: 10, color: SIMEX_COLORS_LIGHT.brandAccent, fontSize: 13 }}>
                {copy.professionalEarlyAccess}
              </p>
            )}
          </div>
        </div>
      )}
      </section>

      <CatalogDiscoverySection client={client} language={language} profile={profile} />
    </>
  );
}
