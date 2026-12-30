import { WAVE_1_CURRICULA } from "@simex/types";
import { describe, expect, it } from "vitest";
import {
  WAVE_1_HEART_MANIFEST_SAMPLE,
  experienceManifestSchema,
  simulationManifestSchema,
  unityBridgeCommandSchema,
  unityBridgeEventSchema,
} from "../src";

describe("@simex/content-schema", () => {
  it("validates the Wave 1 Human Heart 3D/AR manifest fixture", () => {
    const parsed = experienceManifestSchema.parse(WAVE_1_HEART_MANIFEST_SAMPLE);
    expect(parsed.slug).toBe("human-heart-cutaway");
    expect(parsed.components[0]?.componentId).toBe("left_ventricle");
  });

  it("validates deterministic Wave 1 Ohm's Law simulation schema (Class 10 + 1st-Year Eng reuse)", () => {
    const parsed = simulationManifestSchema.parse({
      schemaVersion: "1.0",
      slug: "dc-ohms-law-lab",
      version: 1,
      domain: "PHYSICS",
      engineKey: "physics.dc_ohms_law.v1",
      titleI18n: { en: "Ohm's Law & Power Dissipation", hi: "ओम का नियम और विद्युत शक्ति" },
      recommendedContexts: ["SCHOOL", "COLLEGE"],
      curriculaCodes: [WAVE_1_CURRICULA.SCHOOL_CLASS_10, WAVE_1_CURRICULA.COLLEGE_ENG_YEAR_1],
      inputs: [
        {
          key: "voltageV",
          labelI18n: { en: "Supply Voltage", hi: "वोल्टेज" },
          unit: "V",
          min: 1,
          max: 24,
          step: 0.5,
          defaultValue: 12,
        },
        {
          key: "resistanceOhm",
          labelI18n: { en: "Load Resistance", hi: "प्रतिरोध" },
          unit: "Ω",
          min: 1,
          max: 50,
          step: 0.5,
          defaultValue: 4,
        },
      ],
      outputs: [
        { key: "currentA", labelI18n: { en: "Circuit Current", hi: "विद्युत धारा" }, unit: "A" },
        { key: "powerW", labelI18n: { en: "Power", hi: "शक्ति" }, unit: "W" },
      ],
      observationPromptsI18n: [
        {
          en: "Keep resistance fixed at 4Ω and double voltage from 6V to 12V. Confirm whether current doubles.",
        },
      ],
    });

    expect(parsed.recommendedContexts).toEqual(["SCHOOL", "COLLEGE"]);
  });

  it("enforces typed React Native <-> Unity bridge command and event payloads", () => {
    const cmd = unityBridgeCommandSchema.parse({
      command: "selectComponent",
      payload: { componentId: "left_ventricle" },
    });
    expect(cmd.command).toBe("selectComponent");

    const evt = unityBridgeEventSchema.parse({
      event: "onComponentSelected",
      payload: { componentId: "left_ventricle", meshName: "mesh_ventricle_L" },
    });
    expect(evt.event).toBe("onComponentSelected");
  });
});
