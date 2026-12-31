import type { I18nText, LearningContextType } from "@simex/types";

export type SimulationDomain = "PHYSICS" | "CHEMISTRY" | "ENGINEERING";

export interface SimulationInputSpec {
  key: string;
  labelI18n: I18nText;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

export interface SimulationOutputSpec {
  key: string;
  labelI18n: I18nText;
  unit: string;
}

export interface Wave1SimulationBlueprint {
  slug: string;
  version: number;
  domain: SimulationDomain;
  subjectSlug: string;
  recommendedContexts: LearningContextType[];
  titleI18n: I18nText;
  descriptionI18n: I18nText;
  formulaDisplay: string;
  safetyNoteI18n: I18nText;
  observationPromptI18n: I18nText;
  inputs: SimulationInputSpec[];
  outputs: SimulationOutputSpec[];
}

export interface DeterministicSimulationResult {
  slug: string;
  version: number;
  validatedInputs: Record<string, number>;
  computedOutputs: Record<string, number | string>;
  warning: string | null;
}

export const WAVE_1_SIMULATION_BLUEPRINTS: Wave1SimulationBlueprint[] = [
  {
    slug: "dc-ohms-law-lab",
    version: 1,
    domain: "PHYSICS",
    subjectSlug: "physics",
    recommendedContexts: ["COLLEGE", "SCHOOL"],
    titleI18n: { en: "Ohm's Law & DC Power Lab", hi: "ओम का नियम और दिष्ट शक्ति प्रयोगशाला" },
    descriptionI18n: {
      en: "Adjust source voltage and load resistance to measure deterministic current, power, and 10s Joule heating.",
      hi: "विभवांतर और प्रतिरोध बदलकर सटीक धारा, शक्ति और ऊष्मा का मापन करें।",
    },
    formulaDisplay: "I = V / R   |   P = V² / R   |   H = P × t",
    safetyNoteI18n: {
      en: "High current (> 2 A) heats small classroom resistors rapidly. Use rated loads in physical labs.",
      hi: "2 A से अधिक धारा पर छोटे प्रतिरोधक जल्दी गर्म हो जाते हैं।",
    },
    observationPromptI18n: {
      en: "Double the voltage while keeping resistance constant. What happens to current vs power?",
      hi: "प्रतिरोध स्थिर रखकर विभवांतर दोगुना करें — धारा और शक्ति में क्या परिवर्तन होता है?",
    },
    inputs: [
      { key: "voltageV", labelI18n: { en: "Voltage", hi: "विभवांतर" }, unit: "V", min: 1, max: 24, step: 0.5, defaultValue: 12 },
      { key: "resistanceOhm", labelI18n: { en: "Resistance", hi: "प्रतिरोध" }, unit: "Ω", min: 1, max: 100, step: 1, defaultValue: 6 },
    ],
    outputs: [
      { key: "currentA", labelI18n: { en: "Current", hi: "विद्युत धारा" }, unit: "A" },
      { key: "powerW", labelI18n: { en: "Power", hi: "शक्ति" }, unit: "W" },
      { key: "heat10sJ", labelI18n: { en: "Heat (10s)", hi: "ऊष्मा (10 सेकंड)" }, unit: "J" },
    ],
  },
  {
    slug: "thin-lens-optics-lab",
    version: 1,
    domain: "PHYSICS",
    subjectSlug: "physics",
    recommendedContexts: ["SCHOOL", "COLLEGE"],
    titleI18n: { en: "Convex Thin Lens Ray Optics", hi: "उत्तल लेंस किरण प्रकाशिकी प्रयोग" },
    descriptionI18n: {
      en: "Explore image distance, magnification, and real vs virtual image formation using the exact lens formula.",
      hi: "लेंस सूत्र से प्रतिबिंब दूरी, आवर्धन तथा वास्तविक/आभासी प्रकृति देखें।",
    },
    formulaDisplay: "1/f = 1/v − 1/u   |   m = v / u",
    safetyNoteI18n: {
      en: "Never look directly at bright sunlight through a converging lens.",
      hi: "उत्तल लेंस से कभी सीधे सूर्य को न देखें।",
    },
    observationPromptI18n: {
      en: "Move the object closer than the focal length (u < f). How does image nature change?",
      hi: "वस्तु को फोकस दूरी से भीतर लाएं और प्रतिबिंब की प्रकृति देखें।",
    },
    inputs: [
      { key: "focalLengthCm", labelI18n: { en: "Focal Length", hi: "फोकस दूरी" }, unit: "cm", min: 5, max: 40, step: 1, defaultValue: 15 },
      { key: "objectDistanceCm", labelI18n: { en: "Object Distance", hi: "वस्तु दूरी" }, unit: "cm", min: 6, max: 90, step: 1, defaultValue: 35 },
    ],
    outputs: [
      { key: "imageDistanceCm", labelI18n: { en: "Image Distance", hi: "प्रतिबिंब दूरी" }, unit: "cm" },
      { key: "magnification", labelI18n: { en: "Magnification", hi: "आवर्धन" }, unit: "×" },
      { key: "imageNature", labelI18n: { en: "Image Nature", hi: "प्रतिबिंब प्रकृति" }, unit: "" },
    ],
  },
  {
    slug: "projectile-gravity-lab",
    version: 1,
    domain: "PHYSICS",
    subjectSlug: "physics",
    recommendedContexts: ["COLLEGE", "SCHOOL"],
    titleI18n: { en: "Projectile Motion & Gravity Lab", hi: "प्रक्षेप्य गति और गुरुत्वाकर्षण प्रयोग" },
    descriptionI18n: {
      en: "Compute deterministic time of flight, peak height, and horizontal range across Earth, Mars, or Moon gravity.",
      hi: "पृथ्वी, मंगल या चंद्रमा के गुरुत्वाकर्षण पर उड़ान समय, अधिकतम ऊंचाई और परास ज्ञात करें।",
    },
    formulaDisplay: "T = 2v₀sinθ / g   |   H = (v₀sinθ)² / 2g   |   R = v₀²sin2θ / g",
    safetyNoteI18n: {
      en: "Ideal vacuum kinematics ignores aerodynamic drag and wind deflection.",
      hi: "यह आदर्श सूत्र वायु प्रतिरोध को शून्य मानता है।",
    },
    observationPromptI18n: {
      en: "Compare 30° and 60° launch angles at the same speed. Why do both give equal range?",
      hi: "समान गति पर 30° और 60° कोण की परास की तुलना करें।",
    },
    inputs: [
      { key: "speedMs", labelI18n: { en: "Launch Speed", hi: "प्रारंभिक वेग" }, unit: "m/s", min: 5, max: 50, step: 1, defaultValue: 22 },
      { key: "angleDeg", labelI18n: { en: "Launch Angle", hi: "प्रक्षेपण कोण" }, unit: "°", min: 5, max: 85, step: 1, defaultValue: 45 },
      { key: "gravityMs2", labelI18n: { en: "Gravity", hi: "गुरुत्वीय त्वरण" }, unit: "m/s²", min: 1.6, max: 12, step: 0.1, defaultValue: 9.8 },
    ],
    outputs: [
      { key: "flightTimeS", labelI18n: { en: "Flight Time", hi: "उड्डयन काल" }, unit: "s" },
      { key: "maxHeightM", labelI18n: { en: "Max Height", hi: "अधिकतम ऊँचाई" }, unit: "m" },
      { key: "rangeM", labelI18n: { en: "Horizontal Range", hi: "क्षैतिज परास" }, unit: "m" },
    ],
  },
  {
    slug: "acid-base-titration-lab",
    version: 1,
    domain: "CHEMISTRY",
    subjectSlug: "chemistry",
    recommendedContexts: ["SCHOOL", "COLLEGE"],
    titleI18n: { en: "Strong Acid–Base Titration (pH)", hi: "अम्ल–क्षार अनुमापन प्रयोग" },
    descriptionI18n: {
      en: "Titrate 0.1 M HCl with 0.1 M NaOH step by step to track exact pH and phenolphthalein endpoint color.",
      hi: "0.1 M अम्ल और 0.1 M क्षार को मिलाकर सटीक पीएच और सूचक का रंग देखें।",
    },
    formulaDisplay: "pH = −log₁₀[H⁺]   |   pH + pOH = 14",
    safetyNoteI18n: {
      en: "Always wear goggles and gloves when handling acids or bases in physical chemistry labs.",
      hi: "भौतिक प्रयोगशाला में अम्ल व क्षार के साथ हमेशा सुरक्षा चश्मा और दस्ताने पहनें।",
    },
    observationPromptI18n: {
      en: "Set base volume equal to acid volume. What happens to pH at the equivalence point?",
      hi: "क्षार की मात्रा अम्ल के बराबर करें — तुल्यता बिंदु पर पीएच क्या होता है?",
    },
    inputs: [
      { key: "acidVolumeMl", labelI18n: { en: "0.1 M HCl Volume", hi: "अम्ल आयतन" }, unit: "mL", min: 10, max: 50, step: 5, defaultValue: 25 },
      { key: "baseAddedMl", labelI18n: { en: "0.1 M NaOH Added", hi: "क्षार आयतन" }, unit: "mL", min: 0, max: 80, step: 1, defaultValue: 20 },
    ],
    outputs: [
      { key: "pH", labelI18n: { en: "Solution pH", hi: "विलयन पीएच" }, unit: "pH" },
      { key: "indicatorColor", labelI18n: { en: "Phenolphthalein Color", hi: "सूचक रंग" }, unit: "" },
      { key: "state", labelI18n: { en: "Solution Nature", hi: "विलयन प्रकृति" }, unit: "" },
    ],
  },
  {
    slug: "gear-torque-lab",
    version: 1,
    domain: "ENGINEERING",
    subjectSlug: "engineering",
    recommendedContexts: ["COLLEGE", "SCHOOL"],
    titleI18n: { en: "Spur Gear Ratio & Torque Lab", hi: "गियर अनुपात और टॉर्क प्रयोगशाला" },
    descriptionI18n: {
      en: "Adjust pinion and driven gear teeth, RPM, and efficiency to compute exact mechanical output torque.",
      hi: "दांतों की संख्या, गति और दक्षता बदलकर आउटपुट टॉर्क ज्ञात करें।",
    },
    formulaDisplay: "GR = N₂ / N₁   |   ω₂ = ω₁ / GR   |   τ₂ = τ₁ × GR × η",
    safetyNoteI18n: {
      en: "Keep fingers and loose clothing clear of rotating gear meshes on real machinery.",
      hi: "वास्तविक मशीन में घूमते गियर से हाथ और ढीले कपड़े दूर रखें।",
    },
    observationPromptI18n: {
      en: "Increase driven gear teeth to twice the pinion teeth. Notice how RPM drops while torque rises.",
      hi: "चालित गियर के दांत चालक गियर से दोगुने करके गति और टॉर्क देखें।",
    },
    inputs: [
      { key: "drivingTeeth", labelI18n: { en: "Driving Teeth (N₁)", hi: "चालक दांत" }, unit: "T", min: 8, max: 36, step: 1, defaultValue: 12 },
      { key: "drivenTeeth", labelI18n: { en: "Driven Teeth (N₂)", hi: "चालित दांत" }, unit: "T", min: 12, max: 60, step: 1, defaultValue: 24 },
      { key: "inputRpm", labelI18n: { en: "Input RPM", hi: "इनपुट गति" }, unit: "RPM", min: 60, max: 1200, step: 20, defaultValue: 600 },
      { key: "inputTorqueNm", labelI18n: { en: "Input Torque", hi: "इनपुट टॉर्क" }, unit: "Nm", min: 1, max: 20, step: 0.5, defaultValue: 5 },
      { key: "efficiencyPercent", labelI18n: { en: "Efficiency", hi: "दक्षता" }, unit: "%", min: 70, max: 100, step: 1, defaultValue: 92 },
    ],
    outputs: [
      { key: "gearRatio", labelI18n: { en: "Gear Ratio", hi: "गियर अनुपात" }, unit: ":1" },
      { key: "outputRpm", labelI18n: { en: "Output Speed", hi: "आउटपुट गति" }, unit: "RPM" },
      { key: "outputTorqueNm", labelI18n: { en: "Output Torque", hi: "आउटपुट टॉर्क" }, unit: "Nm" },
    ],
  },
];

function clampToSpec(blueprint: Wave1SimulationBlueprint, rawInputs: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const spec of blueprint.inputs) {
    const raw = rawInputs[spec.key];
    const num = typeof raw === "number" && Number.isFinite(raw) ? raw : spec.defaultValue;
    out[spec.key] = Math.min(spec.max, Math.max(spec.min, num));
  }
  return out;
}

export function runDeterministicSimulation(
  slug: string,
  rawInputs: Record<string, number> = {}
): DeterministicSimulationResult {
  const blueprint = WAVE_1_SIMULATION_BLUEPRINTS.find((b) => b.slug === slug);
  if (!blueprint) {
    throw new Error(`Unknown simulation slug: ${slug}`);
  }
  const v = clampToSpec(blueprint, rawInputs);

  switch (slug) {
    case "dc-ohms-law-lab": {
      const voltageV = v.voltageV!;
      const resistanceOhm = v.resistanceOhm!;
      const currentA = voltageV / resistanceOhm;
      const powerW = (voltageV * voltageV) / resistanceOhm;
      const heat10sJ = powerW * 10;
      return {
        slug,
        version: blueprint.version,
        validatedInputs: v,
        computedOutputs: {
          currentA: Number(currentA.toFixed(3)),
          powerW: Number(powerW.toFixed(2)),
          heat10sJ: Number(heat10sJ.toFixed(1)),
        },
        warning: currentA > 2 ? "Current exceeds 2 A — resistor heating warning." : null,
      };
    }

    case "thin-lens-optics-lab": {
      const f = v.focalLengthCm!;
      const u = v.objectDistanceCm!;
      const denom = 1 / f - 1 / u;
      if (Math.abs(denom) < 0.0005) {
        return {
          slug,
          version: blueprint.version,
          validatedInputs: v,
          computedOutputs: {
            imageDistanceCm: "Infinity",
            magnification: "Infinity",
            imageNature: "Parallel rays (image at infinity)",
          },
          warning: "Object placed right at focal point F — rays emerge parallel.",
        };
      }
      const vImg = 1 / denom;
      const magnification = vImg / -u;
      const nature = vImg > 0 ? "Real & Inverted" : "Virtual & Erect";
      return {
        slug,
        version: blueprint.version,
        validatedInputs: v,
        computedOutputs: {
          imageDistanceCm: Number(vImg.toFixed(2)),
          magnification: Number(magnification.toFixed(2)),
          imageNature: nature,
        },
        warning: null,
      };
    }

    case "projectile-gravity-lab": {
      const speed = v.speedMs!;
      const angleRad = (v.angleDeg! * Math.PI) / 180;
      const g = v.gravityMs2!;
      const vy = speed * Math.sin(angleRad);
      const flightTimeS = (2 * vy) / g;
      const maxHeightM = (vy * vy) / (2 * g);
      const rangeM = (speed * speed * Math.sin(2 * angleRad)) / g;
      return {
        slug,
        version: blueprint.version,
        validatedInputs: v,
        computedOutputs: {
          flightTimeS: Number(flightTimeS.toFixed(2)),
          maxHeightM: Number(maxHeightM.toFixed(2)),
          rangeM: Number(rangeM.toFixed(2)),
        },
        warning: null,
      };
    }

    case "acid-base-titration-lab": {
      const acidMl = v.acidVolumeMl!;
      const baseMl = v.baseAddedMl!;
      const molesAcid = (0.1 * acidMl) / 1000;
      const molesBase = (0.1 * baseMl) / 1000;
      const totalL = (acidMl + baseMl) / 1000;
      const diff = molesAcid - molesBase;

      let pH = 7.0;
      let state = "Neutral (Equivalence Point)";
      if (diff > 1e-7) {
        pH = -Math.log10(diff / totalL);
        state = "Acidic";
      } else if (diff < -1e-7) {
        const pOH = -Math.log10((-diff) / totalL);
        pH = 14 - pOH;
        state = "Basic";
      }
      pH = Math.min(14, Math.max(0, pH));
      const indicatorColor = pH < 8.2 ? "Colorless" : pH <= 10 ? "Pale Pink" : "Bright Pink";
      return {
        slug,
        version: blueprint.version,
        validatedInputs: v,
        computedOutputs: {
          pH: Number(pH.toFixed(2)),
          indicatorColor,
          state,
        },
        warning: Math.abs(acidMl - baseMl) < 0.01 ? "Equivalence point reached (pH 7.00)." : null,
      };
    }

    case "gear-torque-lab": {
      const n1 = v.drivingTeeth!;
      const n2 = v.drivenTeeth!;
      const rpm1 = v.inputRpm!;
      const t1 = v.inputTorqueNm!;
      const eff = v.efficiencyPercent! / 100;
      const gearRatio = n2 / n1;
      const outputRpm = rpm1 / gearRatio;
      const outputTorqueNm = t1 * gearRatio * eff;
      return {
        slug,
        version: blueprint.version,
        validatedInputs: v,
        computedOutputs: {
          gearRatio: Number(gearRatio.toFixed(2)),
          outputRpm: Number(outputRpm.toFixed(1)),
          outputTorqueNm: Number(outputTorqueNm.toFixed(2)),
        },
        warning: null,
      };
    }

    default:
      throw new Error(`Simulation formula not implemented: ${slug}`);
  }
}
