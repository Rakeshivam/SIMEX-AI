import { WAVE_1_CURRICULA } from "@simex/types";
import {
  i18nTextSchema,
  languageCodeSchema,
  learningContextTypeSchema,
  qualityTierSchema,
  simulationDomainSchema,
} from "@simex/validation";
import { z } from "zod";
export * from "./simulations";

export const vec3Schema = z.tuple([z.number(), z.number(), z.number()]);

export const assetVariantSchema = z.object({
  qualityTier: qualityTierSchema,
  cdnUrl: z.string().url(),
  compression: z.enum(["NONE", "DRACO", "KTX2", "DRACO_KTX2"]),
  triangleCount: z.number().int().positive(),
  byteSize: z.number().int().positive().max(25 * 1024 * 1024),
  sha256: z.string().regex(/^[a-f0-9]{64}$/i, "Valid SHA-256 hex digest required"),
});

export const componentAnnotationSchema = z.object({
  componentId: z.string().regex(/^[a-z0-9_]+$/),
  meshName: z.string().min(1),
  layerId: z.string().min(1),
  titleI18n: i18nTextSchema,
  summaryI18n: i18nTextSchema,
  cameraTarget: vec3Schema,
  pinOffset: vec3Schema,
});

export const experienceLayerSchema = z.object({
  layerId: z.string().min(1),
  labelI18n: i18nTextSchema,
  nodeNames: z.array(z.string().min(1)).min(1),
  defaultVisible: z.boolean().default(true),
});

export const experienceAnimationSchema = z.object({
  clipId: z.string().min(1),
  labelI18n: i18nTextSchema,
  durationSec: z.number().positive(),
  defaultLoop: z.boolean().default(true),
});

export const arPlacementConfigSchema = z.object({
  supportedSurfaces: z.array(z.enum(["HORIZONTAL", "VERTICAL"])).min(1),
  physicalScaleMeters: z.number().positive().max(10),
  anchorPivot: z.enum(["BOTTOM_CENTER", "CENTER"]).default("BOTTOM_CENTER"),
  allowUserScale: z.boolean().default(true),
  minScaleFactor: z.number().positive().default(0.35),
  maxScaleFactor: z.number().positive().default(2.5),
});

/**
 * Canonical experience manifest shared between Web R3F, Mobile 3D,
 * Mobile Unity AR (via native bridge), SIMEX AI Studio, and AI Tutor context tools.
 */
export const experienceManifestSchema = z.object({
  schemaVersion: z.literal("1.0"),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  version: z.number().int().positive(),
  titleI18n: i18nTextSchema,
  descriptionI18n: i18nTextSchema,
  primarySubject: z.string().min(2),
  recommendedContexts: z.array(learningContextTypeSchema).min(1),
  curriculaCodes: z.array(z.string().min(2)).min(1),
  supportsWeb3d: z.boolean(),
  supportsMobile3d: z.boolean(),
  supportsMarkerlessAr: z.boolean(),
  defaultCameraPreset: z.object({
    position: vec3Schema,
    target: vec3Schema,
    fovDeg: z.number().min(20).max(90).default(45),
  }),
  arPlacementConfig: arPlacementConfigSchema.optional(),
  assetVariants: z.array(assetVariantSchema).min(1),
  layers: z.array(experienceLayerSchema).min(1),
  animations: z.array(experienceAnimationSchema).default([]),
  components: z.array(componentAnnotationSchema).min(1),
});

export const simulationParameterSchema = z.object({
  key: z.string().regex(/^[a-zA-Z0-9_]+$/),
  labelI18n: i18nTextSchema,
  unit: z.string().max(16),
  min: z.number(),
  max: z.number(),
  step: z.number().positive(),
  defaultValue: z.number(),
});

export const simulationManifestSchema = z.object({
  schemaVersion: z.literal("1.0"),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  version: z.number().int().positive(),
  domain: simulationDomainSchema,
  engineKey: z.string().min(2),
  titleI18n: i18nTextSchema,
  recommendedContexts: z.array(learningContextTypeSchema).min(1),
  curriculaCodes: z.array(z.string().min(2)).min(1),
  inputs: z.array(simulationParameterSchema).min(1),
  outputs: z
    .array(
      z.object({
        key: z.string().min(1),
        labelI18n: i18nTextSchema,
        unit: z.string().max(16),
      })
    )
    .min(1),
  observationPromptsI18n: z.array(i18nTextSchema).min(1),
});

/** Typed React Native -> Unity UaaL bridge command contract (docs/AR_TECHNICAL_PLAN.md). */
export const unityBridgeCommandSchema = z.discriminatedUnion("command", [
  z.object({ command: z.literal("checkCapabilities") }),
  z.object({
    command: z.literal("loadExperience"),
    payload: z.object({
      experienceId: z.string().uuid(),
      localGlbPath: z.string().min(1),
      qualityTier: qualityTierSchema,
      language: languageCodeSchema,
      manifest: experienceManifestSchema,
    }),
  }),
  z.object({
    command: z.literal("setLayerVisibility"),
    payload: z.object({ layerId: z.string().min(1), visible: z.boolean() }),
  }),
  z.object({
    command: z.literal("selectComponent"),
    payload: z.object({ componentId: z.string().min(1) }),
  }),
  z.object({
    command: z.literal("playAnimation"),
    payload: z.object({
      clipId: z.string().min(1),
      loop: z.boolean().default(true),
      speed: z.number().min(0.25).max(3).default(1),
    }),
  }),
  z.object({ command: z.literal("resetPlacement") }),
  z.object({ command: z.literal("pauseSession") }),
  z.object({ command: z.literal("resumeSession") }),
  z.object({ command: z.literal("disposeSession") }),
]);

/** Typed Unity -> React Native event contract. */
export const unityBridgeEventSchema = z.discriminatedUnion("event", [
  z.object({
    event: z.literal("onTrackingStateChanged"),
    payload: z.object({
      state: z.enum(["SCANNING", "TRACKING", "LIMITED", "LOST"]),
      reason: z.string().optional(),
    }),
  }),
  z.object({
    event: z.literal("onPlaneDetected"),
    payload: z.object({
      count: z.number().int().nonnegative(),
      surfaceType: z.enum(["HORIZONTAL", "VERTICAL"]),
    }),
  }),
  z.object({
    event: z.literal("onObjectPlaced"),
    payload: z.object({ anchorCount: z.number().int().positive() }),
  }),
  z.object({
    event: z.literal("onComponentSelected"),
    payload: z.object({ componentId: z.string().min(1), meshName: z.string().min(1) }),
  }),
  z.object({
    event: z.literal("onExperienceLoadError"),
    payload: z.object({ code: z.string().min(1), message: z.string().min(1) }),
  }),
]);

export type ExperienceManifest = z.infer<typeof experienceManifestSchema>;
export type SimulationManifest = z.infer<typeof simulationManifestSchema>;
export type UnityBridgeCommand = z.infer<typeof unityBridgeCommandSchema>;
export type UnityBridgeEvent = z.infer<typeof unityBridgeEventSchema>;

/** Sample Wave 1 Blueprint Manifest for Unit Tests & Seed Alignment */
export const WAVE_1_HEART_MANIFEST_SAMPLE: ExperienceManifest = {
  schemaVersion: "1.0",
  slug: "human-heart-cutaway",
  version: 1,
  titleI18n: { en: "Human Heart & Double Circulation", hi: "मानव हृदय और दोहरा परिसंचरण" },
  descriptionI18n: {
    en: "Inspect the four cardiac chambers, valves, and oxygenated blood flow across systemic and pulmonary loops.",
    hi: "हृदय के चारों कक्षों, कपाटों और ऑक्सीजन युक्त रक्त प्रवाह का निरीक्षण करें।",
  },
  primarySubject: "biology",
  recommendedContexts: ["SCHOOL"],
  curriculaCodes: [WAVE_1_CURRICULA.SCHOOL_CLASS_10],
  supportsWeb3d: true,
  supportsMobile3d: true,
  supportsMarkerlessAr: true,
  defaultCameraPreset: { position: [0.4, 0.25, 0.65], target: [0, 0, 0], fovDeg: 42 },
  arPlacementConfig: {
    supportedSurfaces: ["HORIZONTAL"],
    physicalScaleMeters: 0.18,
    anchorPivot: "BOTTOM_CENTER",
    allowUserScale: true,
    minScaleFactor: 0.4,
    maxScaleFactor: 2.2,
  },
  assetVariants: [
    {
      qualityTier: "LOW",
      cdnUrl: "https://cdn.simexai.example/assets/human-heart/v1/heart-low.glb",
      compression: "DRACO_KTX2",
      triangleCount: 24500,
      byteSize: 1850000,
      sha256: "a".repeat(64),
    },
    {
      qualityTier: "MEDIUM",
      cdnUrl: "https://cdn.simexai.example/assets/human-heart/v1/heart-med.glb",
      compression: "DRACO_KTX2",
      triangleCount: 38400,
      byteSize: 2516582,
      sha256: "b".repeat(64),
    },
  ],
  layers: [
    {
      layerId: "chambers",
      labelI18n: { en: "Chambers", hi: "कक्ष" },
      nodeNames: ["mesh_ventricle_L", "mesh_ventricle_R", "mesh_atrium_L", "mesh_atrium_R"],
      defaultVisible: true,
    },
    {
      layerId: "vessels",
      labelI18n: { en: "Major Vessels", hi: "प्रमुख वाहिकाएं" },
      nodeNames: ["mesh_aorta", "mesh_pulmonary_artery"],
      defaultVisible: true,
    },
  ],
  animations: [
    {
      clipId: "cardiac_cycle_72bpm",
      labelI18n: { en: "Cardiac Cycle (72 BPM)", hi: "हृदय चक्र (72 धड़कन/मिनट)" },
      durationSec: 8,
      defaultLoop: true,
    },
  ],
  components: [
    {
      componentId: "left_ventricle",
      meshName: "mesh_ventricle_L",
      layerId: "chambers",
      titleI18n: { en: "Left Ventricle", hi: "बायाँ निलय" },
      summaryI18n: {
        en: "Thickest muscular chamber pumping oxygenated blood into the aorta under high pressure.",
        hi: "सबसे मोटी मांसल दीवार वाला कक्ष जो महाधमनी में उच्च दाब से रक्त पंप करता है।",
      },
      cameraTarget: [0.06, -0.04, 0.02],
      pinOffset: [0.1, -0.02, 0.08],
    },
    {
      componentId: "aorta",
      meshName: "mesh_aorta",
      layerId: "vessels",
      titleI18n: { en: "Aortic Arch", hi: "महाधमनी चाप" },
      summaryI18n: {
        en: "Largest elastic systemic artery carrying oxygenated blood from the left ventricle to all body organs.",
        hi: "बाएँ निलय से शरीर के सभी अंगों तक ऑक्सीजन युक्त रक्त पहुंचाने वाली सबसे बड़ी धमनी।",
      },
      cameraTarget: [0.01, 0.26, 0.03],
      pinOffset: [0.02, 0.34, 0.08],
    },
    {
      componentId: "right_ventricle",
      meshName: "mesh_ventricle_R",
      layerId: "chambers",
      titleI18n: { en: "Right Ventricle", hi: "दायाँ निलय" },
      summaryI18n: {
        en: "Lower-pressure muscular chamber pumping deoxygenated blood into the pulmonary artery toward the lungs.",
        hi: "फेफड़ों की ओर कम दाब पर ऑक्सीजन-रहित रक्त पंप करने वाला कक्ष।",
      },
      cameraTarget: [-0.14, -0.06, 0.04],
      pinOffset: [-0.22, -0.04, 0.1],
    },
    {
      componentId: "bicuspid_valve",
      meshName: "mesh_bicuspid_valve",
      layerId: "chambers",
      titleI18n: { en: "Bicuspid (Mitral) Valve", hi: "द्विवलनी कपाट" },
      summaryI18n: {
        en: "One-way valve preventing backflow from the left ventricle into the left atrium during systole.",
        hi: "हृदय संकुचन के दौरान बाएँ निलय से बाएँ अलिंद में रक्त की उलटी गति रोकने वाला कपाट।",
      },
      cameraTarget: [0.08, 0.1, 0.05],
      pinOffset: [0.22, 0.14, 0.12],
    },
  ],
};
