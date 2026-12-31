import type {
  ArCapabilityStatus,
  ArPlatform,
  ArSessionOutcome,
  ArTrackingState,
  LanguageCode,
} from "@simex/types";
import { SIMEX_SPRINT7_8_COPY } from "@simex/ui";

export type ArFlowStep =
  | "IDLE"
  | "INTRO"
  | "PERMISSION_DENIED"
  | "UNSUPPORTED_3D_FALLBACK"
  | "SCANNING"
  | "LIMITED_TRACKING"
  | "READY_TO_PLACE"
  | "PLACED"
  | "COMPLETED";

export interface ArFlowState {
  step: ArFlowStep;
  experienceSlug: string;
  platform: ArPlatform;
  arSupported: boolean;
  fallbackTo3d: boolean;
  trackingState: ArTrackingState;
  failureReason: string | null;
  planesDetected: number;
  selectedComponentId: string | null;
  componentsSelectedCount: number;
  scaleFactor: number;
  rotationDeg: number;
  outcome: ArSessionOutcome;
}

export function createInitialArFlowState(
  experienceSlug: string,
  platform: ArPlatform = "ANDROID"
): ArFlowState {
  return {
    step: "INTRO",
    experienceSlug,
    platform,
    arSupported: false,
    fallbackTo3d: false,
    trackingState: "SCANNING",
    failureReason: null,
    planesDetected: 0,
    selectedComponentId: null,
    componentsSelectedCount: 0,
    scaleFactor: 1,
    rotationDeg: 0,
    outcome: "ACTIVE",
  };
}

export function mapTrackingReasonToCoaching(
  reason: string | null | undefined,
  language: LanguageCode
): string {
  const copy = SIMEX_SPRINT7_8_COPY[language];
  switch (reason) {
    case "InsufficientLight":
      return copy.lowLightCoaching;
    case "ExcessiveMotion":
      return copy.motionCoaching;
    case "InsufficientFeatures":
      return copy.featuresCoaching;
    case "RelocalizationTimeout":
      return copy.trackingLostPrompt;
    default:
      return copy.scanningPrompt;
  }
}

export function transitionCameraPermission(
  state: ArFlowState,
  granted: boolean,
  capability: ArCapabilityStatus
): ArFlowState {
  if (!granted) {
    return {
      ...state,
      step: "PERMISSION_DENIED",
      arSupported: false,
      fallbackTo3d: true,
      outcome: "PERMISSION_DENIED",
    };
  }
  if (!capability.supported) {
    return {
      ...state,
      step: "UNSUPPORTED_3D_FALLBACK",
      arSupported: false,
      fallbackTo3d: true,
      outcome: "UNSUPPORTED",
    };
  }
  return {
    ...state,
    step: "SCANNING",
    arSupported: true,
    fallbackTo3d: false,
    trackingState: "SCANNING",
    outcome: "ACTIVE",
  };
}

export function transitionPlaneDetected(state: ArFlowState, count: number): ArFlowState {
  if (count <= 0) return state;
  return {
    ...state,
    planesDetected: Math.max(state.planesDetected, count),
    trackingState: "TRACKING",
    failureReason: null,
    step: state.step === "PLACED" ? "PLACED" : "READY_TO_PLACE",
  };
}

export function transitionTrackingState(
  state: ArFlowState,
  trackingState: ArTrackingState,
  reason?: string
): ArFlowState {
  if (trackingState === "LIMITED" || trackingState === "LOST") {
    return {
      ...state,
      trackingState,
      failureReason: reason ?? "InsufficientFeatures",
      step: "LIMITED_TRACKING",
    };
  }
  return {
    ...state,
    trackingState,
    failureReason: null,
    step: state.planesDetected > 0 ? (state.step === "PLACED" ? "PLACED" : "READY_TO_PLACE") : "SCANNING",
  };
}

export function transitionObjectPlaced(state: ArFlowState): ArFlowState {
  return {
    ...state,
    step: "PLACED",
    trackingState: "TRACKING",
    failureReason: null,
  };
}

export function transitionSelectComponent(state: ArFlowState, componentId: string): ArFlowState {
  return {
    ...state,
    selectedComponentId: componentId,
    componentsSelectedCount: state.componentsSelectedCount + 1,
  };
}

export function transitionScaleAndRotate(
  state: ArFlowState,
  deltaScale: number,
  deltaDeg: number,
  bounds = { min: 0.4, max: 2.2 }
): ArFlowState {
  const nextScale = Math.min(bounds.max, Math.max(bounds.min, Number((state.scaleFactor + deltaScale).toFixed(2))));
  return {
    ...state,
    scaleFactor: nextScale,
    rotationDeg: (state.rotationDeg + deltaDeg) % 360,
  };
}

export function transitionFallbackTo3d(state: ArFlowState): ArFlowState {
  return {
    ...state,
    step: "UNSUPPORTED_3D_FALLBACK",
    fallbackTo3d: true,
    outcome: "FALLBACK_3D",
  };
}

export function transitionResetPlacement(state: ArFlowState): ArFlowState {
  return {
    ...state,
    step: state.planesDetected > 0 ? "READY_TO_PLACE" : "SCANNING",
    scaleFactor: 1,
    rotationDeg: 0,
    failureReason: null,
    trackingState: "SCANNING",
  };
}

export function transitionCompleteAr(state: ArFlowState): ArFlowState {
  return {
    ...state,
    step: "COMPLETED",
    outcome: state.fallbackTo3d ? "FALLBACK_3D" : "COMPLETED",
  };
}
