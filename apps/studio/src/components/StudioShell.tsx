import { WAVE_1_HEART_MANIFEST_SAMPLE } from "@simex/content-schema";
import { SIMEX_BRAND, SIMEX_COLORS_DARK } from "@simex/ui";
import { StudioWorkspace } from "./StudioWorkspace";

const STUDIO_ROLES = ["AUTHOR", "REVIEWER", "SME", "ADMIN"] as const;

export function StudioShell() {
  return (
    <main style={{ maxWidth: 1040, margin: "0 auto", padding: "40px 24px" }}>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
          paddingBottom: 18,
          marginBottom: 28,
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: SIMEX_COLORS_DARK.brandAccent }}>
            INTERNAL CMS · {SIMEX_BRAND.name} STUDIO
          </p>
          <h1 style={{ margin: "6px 0 0", fontSize: 28, fontFamily: "var(--font-display), sans-serif" }}>
            Authoring, 3D Inspection & SME Review Pipeline
          </h1>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {STUDIO_ROLES.map((role) => (
            <span
              key={role}
              style={{
                padding: "4px 10px",
                borderRadius: 999,
                backgroundColor: SIMEX_COLORS_DARK.bgSurfaceElevated,
                border: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              {role}
            </span>
          ))}
        </div>
      </header>

      <section
        style={{
          backgroundColor: SIMEX_COLORS_DARK.bgSurface,
          border: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
          borderRadius: 16,
          padding: 20,
        }}
      >
        <p style={{ margin: 0, fontSize: 12, color: SIMEX_COLORS_DARK.textSecondary }}>
          CANONICAL MANIFEST CONTRACT READY (@simex/content-schema)
        </p>
        <h2 style={{ margin: "8px 0 6px", fontSize: 20 }}>
          {WAVE_1_HEART_MANIFEST_SAMPLE.titleI18n.en} · {WAVE_1_HEART_MANIFEST_SAMPLE.titleI18n.hi}
        </h2>
        <p style={{ margin: 0, color: SIMEX_COLORS_DARK.textSecondary }}>
          Target Curricula: {WAVE_1_HEART_MANIFEST_SAMPLE.curriculaCodes.join(", ")} · AR Scale:{" "}
          {WAVE_1_HEART_MANIFEST_SAMPLE.arPlacementConfig?.physicalScaleMeters}m
        </p>
      </section>

      <div style={{ marginTop: 20 }}>
        <StudioWorkspace />
      </div>
    </main>
  );
}
