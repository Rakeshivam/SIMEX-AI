import { SIMEX_BRAND, SIMEX_COLORS_LIGHT, formatContextBadgeLabel } from "@simex/ui";
import type { LanguageCode } from "@simex/types";
import { IdentityWorkspace } from "./IdentityWorkspace";

export interface WebShellProps {
  language?: LanguageCode;
}

export function WebShell({ language = "en" }: WebShellProps) {
  const schoolBadge = formatContextBadgeLabel("SCHOOL", language);
  const collegeBadge = formatContextBadgeLabel("COLLEGE", language);

  return (
    <main
      style={{
        maxWidth: 960,
        margin: "0 auto",
        padding: "48px 24px",
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
          paddingBottom: 20,
          marginBottom: 32,
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <p
            style={{
              margin: 0,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.08em",
              color: SIMEX_COLORS_LIGHT.brandPrimary,
              textTransform: "uppercase",
            }}
          >
            {SIMEX_BRAND.name}
          </p>
          <h1 style={{ margin: "6px 0 0", fontSize: 30, fontFamily: "var(--font-display), sans-serif" }}>
            {SIMEX_BRAND.tagline}
          </h1>
        </div>
        <span
          style={{
            padding: "6px 14px",
            borderRadius: 999,
            backgroundColor: "#EEF2FF",
            color: SIMEX_COLORS_LIGHT.brandPrimary,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          Wave 1 · {schoolBadge}
        </span>
      </header>

      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: 16,
        }}
      >
        <article
          style={{
            backgroundColor: SIMEX_COLORS_LIGHT.bgSurface,
            border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
            borderRadius: 16,
            padding: 20,
          }}
        >
          <h2 style={{ marginTop: 0, fontSize: 18 }}>Primary Pilot · {schoolBadge}</h2>
          <p style={{ color: SIMEX_COLORS_LIGHT.textSecondary, marginBottom: 0 }}>
            Science (Physics, Chemistry, Biology) & Mathematics in 3D, markerless AR, and bilingual English/Hindi.
          </p>
        </article>

        <article
          style={{
            backgroundColor: SIMEX_COLORS_LIGHT.bgSurface,
            border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
            borderRadius: 16,
            padding: 20,
          }}
        >
          <h2 style={{ marginTop: 0, fontSize: 18 }}>Secondary Pilot · {collegeBadge}</h2>
          <p style={{ color: SIMEX_COLORS_LIGHT.textSecondary, marginBottom: 0 }}>
            First-Year Engineering Physics, circuits, optics, and deterministic interactive simulations.
          </p>
        </article>
      </section>

      <IdentityWorkspace initialLanguage={language} />
    </main>
  );
}
