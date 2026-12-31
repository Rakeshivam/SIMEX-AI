import { describe, expect, it } from "vitest";
import { WAVE_1_SIMULATION_BLUEPRINTS, runDeterministicSimulation } from "../src";

describe("@simex/content-schema Sprint 9 Deterministic Virtual Labs", () => {
  it("contains all 5 Wave 1 bilingual simulation blueprints", () => {
    expect(WAVE_1_SIMULATION_BLUEPRINTS.map((b) => b.slug)).toEqual([
      "dc-ohms-law-lab",
      "thin-lens-optics-lab",
      "projectile-gravity-lab",
      "acid-base-titration-lab",
      "gear-torque-lab",
    ]);
  });

  it("computes Ohm's law, power, and high-current safety warning deterministically", () => {
    const res = runDeterministicSimulation("dc-ohms-law-lab", { voltageV: 12, resistanceOhm: 4 });
    expect(res.computedOutputs.currentA).toBe(3);
    expect(res.computedOutputs.powerW).toBe(36);
    expect(res.warning).toContain("2 A");
  });

  it("handles thin lens real, virtual, and focal-point infinity regimes accurately", () => {
    const real = runDeterministicSimulation("thin-lens-optics-lab", { focalLengthCm: 15, objectDistanceCm: 30 });
    expect(real.computedOutputs.imageDistanceCm).toBe(30);
    expect(real.computedOutputs.imageNature).toBe("Real & Inverted");

    const virtual = runDeterministicSimulation("thin-lens-optics-lab", { focalLengthCm: 15, objectDistanceCm: 10 });
    expect(Number(virtual.computedOutputs.imageDistanceCm)).toBeLessThan(0);
    expect(virtual.computedOutputs.imageNature).toBe("Virtual & Erect");

    const inf = runDeterministicSimulation("thin-lens-optics-lab", { focalLengthCm: 15, objectDistanceCm: 15 });
    expect(inf.computedOutputs.imageDistanceCm).toBe("Infinity");
  });

  it("produces equal projectile ranges for complementary launch angles (30° vs 60°)", () => {
    const r30 = runDeterministicSimulation("projectile-gravity-lab", { speedMs: 20, angleDeg: 30, gravityMs2: 9.8 });
    const r60 = runDeterministicSimulation("projectile-gravity-lab", { speedMs: 20, angleDeg: 60, gravityMs2: 9.8 });
    expect(r30.computedOutputs.rangeM).toBe(r60.computedOutputs.rangeM);
  });

  it("computes exact acid-base titration equivalence pH = 7.00 and gear torque ratio", () => {
    const eq = runDeterministicSimulation("acid-base-titration-lab", { acidVolumeMl: 25, baseAddedMl: 25 });
    expect(eq.computedOutputs.pH).toBe(7);
    expect(eq.computedOutputs.state).toContain("Neutral");

    const base = runDeterministicSimulation("acid-base-titration-lab", { acidVolumeMl: 25, baseAddedMl: 40 });
    expect(Number(base.computedOutputs.pH)).toBeGreaterThan(10);
    expect(base.computedOutputs.indicatorColor).toBe("Bright Pink");

    const gear = runDeterministicSimulation("gear-torque-lab", {
      drivingTeeth: 12,
      drivenTeeth: 24,
      inputRpm: 600,
      inputTorqueNm: 5,
      efficiencyPercent: 100,
    });
    expect(gear.computedOutputs.gearRatio).toBe(2);
    expect(gear.computedOutputs.outputRpm).toBe(300);
    expect(gear.computedOutputs.outputTorqueNm).toBe(10);
  });
});
