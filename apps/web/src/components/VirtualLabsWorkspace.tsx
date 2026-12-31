"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import type { SimexApiClient } from "@simex/api-client";
import { SimexApiError } from "@simex/api-client";
import {
  WAVE_1_SIMULATION_BLUEPRINTS,
  runDeterministicSimulation,
} from "@simex/content-schema";
import type { LanguageCode, SimulationSessionView } from "@simex/types";
import {
  SIMEX_COLORS_DARK,
  SIMEX_COLORS_LIGHT,
  SIMEX_SHADOWS,
  SIMEX_SPRINT9_COPY,
} from "@simex/ui";
import { AiTutorPanel } from "./AiTutorPanel";
import { SimexIcon } from "./SimexBrandVisuals";

export interface VirtualLabsWorkspaceProps {
  client: SimexApiClient;
  language: LanguageCode;
  isAuthenticated: boolean;
  onRequestAuth: () => void;
}

function defaultInputsFor(slug: string): Record<string, number> {
  const bp = WAVE_1_SIMULATION_BLUEPRINTS.find((b) => b.slug === slug) ?? WAVE_1_SIMULATION_BLUEPRINTS[0]!;
  const out: Record<string, number> = {};
  for (const inp of bp.inputs) out[inp.key] = inp.defaultValue;
  return out;
}

function LabSvgVisualizer({
  slug,
  inputs,
  outputs,
}: {
  slug: string;
  inputs: Record<string, number>;
  outputs: Record<string, number | string>;
}) {
  if (slug === "dc-ohms-law-lab") {
    const current = Number(outputs.currentA ?? 1);
    const glow = Math.min(1, current / 4);
    return (
      <svg viewBox="0 0 380 180" style={{ width: "100%", height: 190 }}>
        <rect x="35" y="34" width="310" height="112" rx="14" fill="none" stroke="#60A5FA" strokeWidth="3.5" />
        <rect x="20" y="64" width="30" height="52" rx="6" fill="#1E293B" stroke="#A78BFA" strokeWidth="2" />
        <text x="35" y="95" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">
          {inputs.voltageV}V
        </text>
        <rect x="135" y="18" width="110" height="32" rx="8" fill={`rgba(239, 68, 68, ${0.22 + glow * 0.65})`} stroke="#F87171" strokeWidth="2" />
        <text x="190" y="39" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">
          R = {inputs.resistanceOhm}Ω
        </text>
        <circle cx="345" cy="90" r="24" fill="#0F172A" stroke="#34D399" strokeWidth="2.5" />
        <text x="345" y="94" textAnchor="middle" fill="#6EE7B7" fontSize="11" fontWeight="700">
          {current.toFixed(2)}A
        </text>
        <text x="190" y="114" textAnchor="middle" fill="#CBD5E1" fontSize="13" fontWeight="700">
          P = {String(outputs.powerW)} W · H(10s) = {String(outputs.heat10sJ)} J
        </text>
      </svg>
    );
  }

  if (slug === "thin-lens-optics-lab") {
    const f = inputs.focalLengthCm ?? 15;
    const u = inputs.objectDistanceCm ?? 35;
    const vNum = typeof outputs.imageDistanceCm === "number" ? outputs.imageDistanceCm : null;
    const cx = 190;
    const scale = 2.0;
    const objX = Math.max(24, cx - u * scale);
    const imgX = vNum !== null ? Math.min(356, Math.max(24, cx + vNum * scale)) : 350;
    return (
      <svg viewBox="0 0 380 180" style={{ width: "100%", height: 190 }}>
        <line x1="16" y1="90" x2="364" y2="90" stroke="#475569" strokeWidth="1.5" strokeDasharray="4 4" />
        <ellipse cx={cx} cy="90" rx="9" ry="62" fill="#4169E1" fillOpacity="0.45" stroke="#93C5FD" strokeWidth="2" />
        <circle cx={cx - f * scale} cy="90" r="3" fill="#FDE047" />
        <circle cx={cx + f * scale} cy="90" r="3" fill="#FDE047" />
        {/* Object Arrow */}
        <line x1={objX} y1="90" x2={objX} y2="50" stroke="#34D399" strokeWidth="3" />
        <polygon points={`${objX},42 ${objX - 5},52 ${objX + 5},52`} fill="#34D399" />
        {/* Image Arrow */}
        {vNum !== null && (
          <>
            <line
              x1={imgX}
              y1="90"
              x2={imgX}
              y2={vNum > 0 ? 132 : 46}
              stroke={vNum > 0 ? "#A78BFA" : "#FDE047"}
              strokeWidth="3"
            />
            <line x1={objX} y1="50" x2={cx} y2="50" stroke="#60A5FA" strokeWidth="1.5" />
            <line x1={cx} y1="50" x2={imgX} y2={vNum > 0 ? 132 : 46} stroke="#60A5FA" strokeWidth="1.5" />
          </>
        )}
        <text x="190" y="168" textAnchor="middle" fill="#CBD5E1" fontSize="11" fontWeight="600">
          {String(outputs.imageNature)} · v = {String(outputs.imageDistanceCm)} cm
        </text>
      </svg>
    );
  }

  if (slug === "projectile-gravity-lab") {
    const v0 = inputs.speedMs ?? 22;
    const rad = ((inputs.angleDeg ?? 45) * Math.PI) / 180;
    const g = inputs.gravityMs2 ?? 9.8;
    const totalT = (2 * v0 * Math.sin(rad)) / g;
    const range = Math.max(1, Number(outputs.rangeM ?? 40));
    const maxH = Math.max(1, Number(outputs.maxHeightM ?? 10));
    const pts = Array.from({ length: 21 }).map((_, idx) => {
      const t = (idx / 20) * totalT;
      const x = v0 * Math.cos(rad) * t;
      const y = v0 * Math.sin(rad) * t - 0.5 * g * t * t;
      const sx = 30 + (x / range) * 320;
      const sy = 148 - (Math.max(0, y) / maxH) * 108;
      return `${sx.toFixed(1)},${sy.toFixed(1)}`;
    });
    return (
      <svg viewBox="0 0 380 180" style={{ width: "100%", height: 190 }}>
        <line x1="25" y1="148" x2="360" y2="148" stroke="#64748B" strokeWidth="2" />
        <polyline points={pts.join(" ")} fill="none" stroke="#A78BFA" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="30" cy="148" r="5" fill="#34D399" />
        <circle cx="350" cy="148" r="5" fill="#60A5FA" />
        <text x="190" y="24" textAnchor="middle" fill="#E2E8F0" fontSize="12" fontWeight="700">
          Apex H = {String(outputs.maxHeightM)} m · Range R = {String(outputs.rangeM)} m · T = {String(outputs.flightTimeS)} s
        </text>
      </svg>
    );
  }

  if (slug === "acid-base-titration-lab") {
    const pH = Number(outputs.pH ?? 7);
    const fillHex = pH < 8.2 ? "#BAE6FD" : pH <= 10 ? "#F9A8D4" : "#EC4899";
    return (
      <svg viewBox="0 0 380 180" style={{ width: "100%", height: 190 }}>
        <rect x="145" y="18" width="90" height="32" rx="6" fill="#1E293B" stroke="#93C5FD" strokeWidth="2" />
        <text x="190" y="38" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
          NaOH: {inputs.baseAddedMl} mL
        </text>
        <path d="M168 62 L140 144 H240 L212 62 Z" fill={fillHex} fillOpacity="0.65" stroke="#E2E8F0" strokeWidth="2.5" />
        <text x="190" y="118" textAnchor="middle" fill="#0F172A" fontSize="16" fontWeight="800">
          pH {pH.toFixed(2)}
        </text>
        <text x="190" y="168" textAnchor="middle" fill="#CBD5E1" fontSize="12" fontWeight="700">
          {String(outputs.indicatorColor)} · {String(outputs.state)}
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 380 180" style={{ width: "100%", height: 190 }}>
      <circle cx="140" cy="92" r="34" fill="#4169E1" fillOpacity="0.32" stroke="#60A5FA" strokeWidth="5" strokeDasharray="7 5" />
      <text x="140" y="96" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">
        {inputs.drivingTeeth}T
      </text>
      <circle cx="236" cy="92" r="54" fill="#8B5CF6" fillOpacity="0.32" stroke="#C4B5FD" strokeWidth="6" strokeDasharray="9 5" />
      <text x="236" y="96" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700">
        {inputs.drivenTeeth}T
      </text>
      <text x="190" y="168" textAnchor="middle" fill="#CBD5E1" fontSize="12" fontWeight="700">
        Ratio {String(outputs.gearRatio)}:1 · Out {String(outputs.outputRpm)} RPM · {String(outputs.outputTorqueNm)} Nm
      </text>
    </svg>
  );
}

export function VirtualLabsWorkspace({
  client,
  language,
  isAuthenticated,
  onRequestAuth,
}: VirtualLabsWorkspaceProps) {
  const copy = SIMEX_SPRINT9_COPY[language];
  const [selectedSlug, setSelectedSlug] = useState<string>(WAVE_1_SIMULATION_BLUEPRINTS[0]!.slug);
  const [inputs, setInputs] = useState<Record<string, number>>(() =>
    defaultInputsFor(WAVE_1_SIMULATION_BLUEPRINTS[0]!.slug)
  );
  const [savedRuns, setSavedRuns] = useState<SimulationSessionView[]>([]);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [showAi, setShowAi] = useState(false);

  const blueprint = useMemo(
    () => WAVE_1_SIMULATION_BLUEPRINTS.find((b) => b.slug === selectedSlug) ?? WAVE_1_SIMULATION_BLUEPRINTS[0]!,
    [selectedSlug]
  );

  const computed = useMemo(
    () => runDeterministicSimulation(blueprint.slug, inputs),
    [blueprint.slug, inputs]
  );

  const loadHistory = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const list = await client.getMySimulationSessions();
      setSavedRuns(list);
    } catch {
      // Ignore before Sprint 9 migration 0007
    }
  }, [client, isAuthenticated]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  function handleSelectLab(slug: string) {
    setSelectedSlug(slug);
    setInputs(defaultInputsFor(slug));
    setBanner(null);
  }

  async function handleSaveRun(openAiAfter: boolean) {
    if (!isAuthenticated) {
      onRequestAuth();
      return;
    }
    setSaving(true);
    setBanner(null);
    try {
      const session = await client.runSimulationSession(blueprint.slug, { inputs });
      setSavedRuns((prev) => [session, ...prev.slice(0, 9)]);
      setBanner(`Server verified & saved (${blueprint.slug})!`);
      if (openAiAfter) setShowAi(true);
    } catch (err) {
      setBanner(
        err instanceof SimexApiError
          ? `${err.code}: ${err.message}`
          : "Run Sprint 9 migration 0007 & seed to save sessions to PostgreSQL."
      );
      if (openAiAfter) setShowAi(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <section
        className="simex-dark-stage"
        style={{
          borderRadius: 18,
          padding: "20px 24px",
          color: "#FFFFFF",
          border: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
          display: "grid",
          gap: 6,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <SimexIcon name="labs" size={22} color="#A78BFA" />
            <h1 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: 22 }}>{copy.labsTitle}</h1>
          </div>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              padding: "4px 10px",
              borderRadius: 999,
              background: "rgba(22, 163, 106, 0.22)",
              border: "1px solid rgba(74, 222, 128, 0.45)",
              color: "#BBF7D0",
            }}
          >
            {copy.deterministicBadge}
          </span>
        </div>
        <p style={{ margin: 0, fontSize: 13, color: "#CBD5E1" }}>{copy.labsSubtitle}</p>
      </section>

      {/* Lab Selector Tabs */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {WAVE_1_SIMULATION_BLUEPRINTS.map((lab) => {
          const active = lab.slug === selectedSlug;
          return (
            <button
              key={lab.slug}
              type="button"
              onClick={() => handleSelectLab(lab.slug)}
              style={{
                padding: "9px 14px",
                borderRadius: 999,
                border: `1px solid ${active ? SIMEX_COLORS_LIGHT.brandPrimary : SIMEX_COLORS_LIGHT.borderSubtle}`,
                background: active ? SIMEX_COLORS_LIGHT.brandPrimary : "#FFFFFF",
                color: active ? "#FFFFFF" : SIMEX_COLORS_LIGHT.textPrimary,
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {lab.titleI18n[language] ?? lab.titleI18n.en}
            </button>
          );
        })}
      </div>

      {/* Main Lab Split Pane */}
      <div
        className="simex-split-player"
        style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.35fr) minmax(300px, 1fr)", gap: 16, alignItems: "start" }}
      >
        <div
          className="simex-dark-stage"
          style={{
            borderRadius: 18,
            padding: 18,
            border: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
            boxShadow: SIMEX_SHADOWS.glowViolet,
            display: "grid",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
            <strong style={{ color: "#FFFFFF", fontSize: 16 }}>
              {blueprint.titleI18n[language] ?? blueprint.titleI18n.en}
            </strong>
            <code style={{ color: "#93C5FD", fontSize: 11 }}>{blueprint.formulaDisplay}</code>
          </div>

          <LabSvgVisualizer slug={blueprint.slug} inputs={computed.validatedInputs} outputs={computed.computedOutputs} />

          {/* Verified Numeric Output Tiles */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 8 }}>
            {blueprint.outputs.map((out) => (
              <div
                key={out.key}
                style={{
                  padding: "10px 12px",
                  borderRadius: 12,
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.12)",
                }}
              >
                <div style={{ fontSize: 11, color: "#9CA6BA" }}>{out.labelI18n[language] ?? out.labelI18n.en}</div>
                <div style={{ fontSize: 17, fontWeight: 800, color: "#FFFFFF", marginTop: 2 }}>
                  {String(computed.computedOutputs[out.key] ?? "—")} {out.unit}
                </div>
              </div>
            ))}
          </div>

          {computed.warning && (
            <div style={{ fontSize: 12, fontWeight: 700, color: "#FDE047" }}>{computed.warning}</div>
          )}
        </div>

        {/* Parameter Controls */}
        <aside className="simex-card" style={{ padding: 18, display: "grid", gap: 14 }}>
          {blueprint.inputs.map((inp) => (
            <label key={inp.key} style={{ display: "grid", gap: 4, fontSize: 13 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
                <span>{inp.labelI18n[language] ?? inp.labelI18n.en}</span>
                <span style={{ color: SIMEX_COLORS_LIGHT.brandPrimaryDark }}>
                  {computed.validatedInputs[inp.key]} {inp.unit}
                </span>
              </div>
              <input
                type="range"
                min={inp.min}
                max={inp.max}
                step={inp.step}
                value={computed.validatedInputs[inp.key] ?? inp.defaultValue}
                onChange={(e) => setInputs((prev) => ({ ...prev, [inp.key]: Number(e.target.value) }))}
              />
            </label>
          ))}

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveRun(true)}
              style={{
                flex: 1,
                padding: "9px 12px",
                borderRadius: 10,
                border: "none",
                background: SIMEX_COLORS_LIGHT.brandPrimary,
                color: "#FFFFFF",
                fontWeight: 700,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              {copy.saveAndAskAiButton}
            </button>
            <button
              type="button"
              onClick={() => setInputs(defaultInputsFor(blueprint.slug))}
              style={{
                padding: "9px 12px",
                borderRadius: 10,
                border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
                background: "#FFFFFF",
                fontWeight: 600,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              {copy.resetSlidersButton}
            </button>
          </div>

          {banner && (
            <div style={{ fontSize: 12, fontWeight: 600, color: SIMEX_COLORS_LIGHT.semanticSuccess }}>{banner}</div>
          )}

          <div style={{ padding: 10, borderRadius: 10, background: "#EEF2FF", fontSize: 12, lineHeight: 1.45 }}>
            <strong>{copy.observationTitle}:</strong>{" "}
            {blueprint.observationPromptI18n[language] ?? blueprint.observationPromptI18n.en}
          </div>
          <div style={{ padding: 10, borderRadius: 10, background: "#FFFBEB", fontSize: 11, color: "#92400E" }}>
            <strong>{copy.safetyTitle}:</strong> {blueprint.safetyNoteI18n[language] ?? blueprint.safetyNoteI18n.en}
          </div>
        </aside>
      </div>

      {/* Grounded AI Explanation Hook fed with read-only deterministic readings */}
      {showAi && (
        <AiTutorPanel
          client={client}
          language={language}
          isAuthenticated={isAuthenticated}
          experimentState={{
            simulationSlug: blueprint.slug,
            inputs: computed.validatedInputs,
            computedOutputs: computed.computedOutputs,
          }}
          compact
          onRequestAuth={onRequestAuth}
        />
      )}

      {savedRuns.length > 0 && (
        <section className="simex-card" style={{ padding: 16, display: "grid", gap: 8 }}>
          <strong style={{ fontSize: 14 }}>{copy.savedSessionsTitle}</strong>
          <div style={{ display: "grid", gap: 6 }}>
            {savedRuns.slice(0, 5).map((run) => (
              <div
                key={run.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 6,
                  fontSize: 12,
                  padding: "6px 10px",
                  borderRadius: 8,
                  background: SIMEX_COLORS_LIGHT.bgSurfaceElevated,
                }}
              >
                <strong>{run.simulationSlug}</strong>
                <span>{JSON.stringify(run.computedOutputs)}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
