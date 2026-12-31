import { describe, expect, it } from "vitest";
import {
  createInitialArFlowState,
  mapTrackingReasonToCoaching,
  transitionCameraPermission,
  transitionCompleteAr,
  transitionFallbackTo3d,
  transitionObjectPlaced,
  transitionPlaneDetected,
  transitionResetPlacement,
  transitionScaleAndRotate,
  transitionSelectComponent,
  transitionTrackingState,
} from "../src/state/arFlowModel";

describe("@simex/mobile Sprint 7-8 Markerless AR Flow & Fallback", () => {
  it("handles permission denied and unsupported device fallback without blocking learners", () => {
    const start = createInitialArFlowState("human-heart-cutaway", "ANDROID");
    expect(start.step).toBe("INTRO");

    const denied = transitionCameraPermission(start, false, {
      platform: "ANDROID",
      supported: true,
      reasonCode: "SUPPORTED",
      recommendedFallback: "UNITY_AR",
    });
    expect(denied.step).toBe("PERMISSION_DENIED");
    expect(denied.fallbackTo3d).toBe(true);
    expect(denied.outcome).toBe("PERMISSION_DENIED");

    const unsupported = transitionCameraPermission(start, true, {
      platform: "ANDROID",
      supported: false,
      reasonCode: "MISSING_ARCORE",
      recommendedFallback: "INTERACTIVE_3D",
    });
    expect(unsupported.step).toBe("UNSUPPORTED_3D_FALLBACK");
    expect(unsupported.outcome).toBe("UNSUPPORTED");
  });

  it("completes full ARCore/ARKit flow with coaching, placement, scale clamp, component selection & reset", () => {
    let state = createInitialArFlowState("human-heart-cutaway", "IOS");
    state = transitionCameraPermission(state, true, {
      platform: "IOS",
      supported: true,
      reasonCode: "SUPPORTED",
      recommendedFallback: "UNITY_AR",
    });
    expect(state.step).toBe("SCANNING");

    state = transitionTrackingState(state, "LIMITED", "InsufficientLight");
    expect(state.step).toBe("LIMITED_TRACKING");
    expect(mapTrackingReasonToCoaching(state.failureReason, "hi")).toContain("रोशनी");

    state = transitionPlaneDetected(state, 2);
    expect(state.step).toBe("READY_TO_PLACE");

    state = transitionObjectPlaced(state);
    expect(state.step).toBe("PLACED");

    state = transitionScaleAndRotate(state, 5, 90);
    expect(state.scaleFactor).toBe(2.2);
    expect(state.rotationDeg).toBe(90);

    state = transitionSelectComponent(state, "left_ventricle");
    expect(state.selectedComponentId).toBe("left_ventricle");
    expect(state.componentsSelectedCount).toBe(1);

    state = transitionResetPlacement(state);
    expect(state.step).toBe("READY_TO_PLACE");
    expect(state.scaleFactor).toBe(1);

    state = transitionCompleteAr(state);
    expect(state.outcome).toBe("COMPLETED");

    const fallback = transitionFallbackTo3d(state);
    expect(fallback.fallbackTo3d).toBe(true);
  });
});
