"use client";

import { SimexApiClient, SimexApiError } from "@simex/api-client";
import type { UserProfileSummary } from "@simex/types";
import { useState } from "react";
import { StudioIcon, StudioLogoMark } from "./StudioVisuals";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000/v1";
const CMS_ROLES = new Set(["AUTHOR", "REVIEWER", "ADMIN"]);

function normalizeStaffIdentifier(raw: string): string {
  const trimmed = raw.trim();
  const compactDigits = trimmed.replace(/[\s()-]/g, "");
  if (/^[6-9]\d{9}$/.test(compactDigits)) return `+91${compactDigits}`;
  if (/^0[6-9]\d{9}$/.test(compactDigits)) return `+91${compactDigits.slice(1)}`;
  if (/^91[6-9]\d{9}$/.test(compactDigits)) return `+${compactDigits}`;
  if (/^\+[1-9]\d{7,14}$/.test(compactDigits)) return compactDigits;
  return trimmed.toLowerCase();
}

export interface StudioAuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (payload: { token: string; profile: UserProfileSummary }) => void;
}

export function StudioAuthModal({ open, onClose, onAuthenticated }: StudioAuthModalProps) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const client = new SimexApiClient({ baseUrl: API_BASE });
      const res = await client.login({
        identifier: normalizeStaffIdentifier(identifier),
        password,
      });
      onAuthenticated({ token: res.tokens.accessToken, profile: res.profile });
      onClose();
    } catch (err) {
      setError(err instanceof SimexApiError ? `${err.code}: ${err.message}` : "Sign in failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Studio Staff Session Check"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(6, 9, 15, 0.78)",
        backdropFilter: "blur(8px)",
        display: "grid",
        placeItems: "center",
        padding: 18,
        zIndex: 60,
      }}
    >
      <form
        onSubmit={(e) => void handleSignIn(e)}
        className="studio-card"
        style={{
          width: "100%",
          maxWidth: 420,
          padding: 24,
          display: "grid",
          gap: 14,
          boxShadow: "0 24px 64px -16px rgba(0,0,0,0.75)",
          borderColor: "rgba(99, 102, 241, 0.45)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <StudioLogoMark size={30} />
            <div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>Studio Staff Session Check</div>
              <div style={{ fontSize: 11, color: "#8D99B3" }}>POST /v1/auth/login · RBAC Protected</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            style={{
              background: "#1B2234",
              border: "1px solid #232C42",
              color: "#CBD5E1",
              borderRadius: 8,
              width: 30,
              height: 30,
              cursor: "pointer",
            }}
          >
            ×
          </button>
        </div>

        <p style={{ margin: 0, fontSize: 12.5, color: "#94A3B8", lineHeight: 1.45 }}>
          Sign in with an <strong style={{ color: "#E2E8F0" }}>AUTHOR</strong>,{" "}
          <strong style={{ color: "#E2E8F0" }}>REVIEWER</strong>, or{" "}
          <strong style={{ color: "#E2E8F0" }}>ADMIN</strong> account to edit bilingual copy, inspect 3D bindings, and publish to pgvector RAG.
        </p>

        {error && (
          <div
            style={{
              padding: "9px 11px",
              borderRadius: 9,
              background: "rgba(220, 76, 76, 0.14)",
              border: "1px solid rgba(220, 76, 76, 0.45)",
              color: "#FCA5A5",
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {error}
          </div>
        )}

        <label style={{ display: "grid", gap: 6, fontSize: 12, fontWeight: 600, color: "#CBD5E1" }}>
          Staff Email or Mobile
          <input
            className="studio-input"
            placeholder="author@simex.local or 9876543210"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
          />
        </label>

        <label style={{ display: "grid", gap: 6, fontSize: 12, fontWeight: 600, color: "#CBD5E1" }}>
          Password
          <input
            className="studio-input"
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>

        <button type="submit" disabled={busy} className="studio-btn-primary" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <StudioIcon name="lock" size={15} color="#FFFFFF" />
          <span>{busy ? "Verifying Role..." : "Verify Studio Role"}</span>
        </button>

        <div style={{ fontSize: 11, color: "#64748B", textAlign: "center" }}>
          Learner accounts receive HTTP 403 on CMS endpoints.
        </div>
      </form>
    </div>
  );
}

export function isCmsAuthorizedRole(role: string | undefined): boolean {
  return Boolean(role && CMS_ROLES.has(role));
}
