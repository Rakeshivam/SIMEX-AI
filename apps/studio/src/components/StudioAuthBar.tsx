"use client";

import { SimexApiClient, SimexApiError } from "@simex/api-client";
import type { UserProfileSummary } from "@simex/types";
import { SIMEX_COLORS_DARK } from "@simex/ui";
import { useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000/v1";
const CMS_ROLES = new Set(["AUTHOR", "REVIEWER", "ADMIN"]);

export interface StudioAuthBarProps {
  onAuthenticated?: (payload: { token: string; profile: UserProfileSummary }) => void;
}

export function StudioAuthBar({ onAuthenticated }: StudioAuthBarProps = {}) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [profile, setProfile] = useState<UserProfileSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSignIn() {
    setError(null);
    try {
      const client = new SimexApiClient({ baseUrl: API_BASE });
      const res = await client.login({ identifier: identifier.trim(), password });
      setProfile(res.profile);
      onAuthenticated?.({ token: res.tokens.accessToken, profile: res.profile });
    } catch (err) {
      setError(err instanceof SimexApiError ? `${err.code}: ${err.message}` : "Sign in failed.");
    }
  }

  return (
    <section
      style={{
        marginTop: 20,
        backgroundColor: SIMEX_COLORS_DARK.bgSurface,
        border: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
        borderRadius: 16,
        padding: 20,
      }}
    >
      <h3 style={{ marginTop: 0, fontSize: 16 }}>Studio Staff Session Check (/v1/auth/login)</h3>
      {error && <p style={{ color: SIMEX_COLORS_DARK.semanticError }}>{error}</p>}
      {!profile ? (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input
            placeholder="Staff Email"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            style={{
              minHeight: 40,
              padding: "6px 12px",
              borderRadius: 8,
              border: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
              backgroundColor: SIMEX_COLORS_DARK.bgCanvas,
              color: SIMEX_COLORS_DARK.textPrimary,
            }}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{
              minHeight: 40,
              padding: "6px 12px",
              borderRadius: 8,
              border: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
              backgroundColor: SIMEX_COLORS_DARK.bgCanvas,
              color: SIMEX_COLORS_DARK.textPrimary,
            }}
          />
          <button
            type="button"
            onClick={handleSignIn}
            style={{
              minHeight: 40,
              padding: "6px 16px",
              borderRadius: 8,
              border: "none",
              backgroundColor: SIMEX_COLORS_DARK.brandPrimary,
              color: "#FFF",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Verify Studio Role
          </button>
        </div>
      ) : (
        <p style={{ margin: 0, color: CMS_ROLES.has(profile.role) ? SIMEX_COLORS_DARK.semanticSuccess : SIMEX_COLORS_DARK.semanticWarning }}>
          Signed in as {profile.displayName} · Role: <strong>{profile.role}</strong>{" "}
          {CMS_ROLES.has(profile.role)
            ? "(CMS Authoring Access Verified)"
            : "(Learner account — requires AUTHOR, REVIEWER, or ADMIN role for publishing)"}
        </p>
      )}
    </section>
  );
}
