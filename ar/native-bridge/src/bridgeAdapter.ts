import {
  unityBridgeCommandSchema,
  unityBridgeEventSchema,
  type UnityBridgeCommand,
  type UnityBridgeEvent,
} from "@simex/content-schema";
import type { ArCapabilityStatus, ArPlatform } from "@simex/types";

export interface NativeSimexArModule {
  checkCapabilities(): Promise<ArCapabilityStatus>;
  sendCommand(commandJson: string): void;
}

/**
 * Typed wrapper around Android SimexArBridgeModule.kt / iOS SimexArBridgeModule.swift.
 * Falls back safely to INTERACTIVE_3D when Unity library is absent (e.g. simulator, web, non-AR device).
 */
export class SimexArBridgeAdapter {
  constructor(
    private readonly nativeModule: NativeSimexArModule | null,
    private readonly platform: ArPlatform
  ) {}

  async checkCapabilities(): Promise<ArCapabilityStatus> {
    if (!this.nativeModule) {
      return {
        platform: this.platform,
        supported: false,
        reasonCode: this.platform === "WEB_HANDOFF" ? "WEB_NO_NATIVE_AR" : "EMULATOR_ONLY",
        recommendedFallback: "INTERACTIVE_3D",
      };
    }
    return this.nativeModule.checkCapabilities();
  }

  sendValidatedCommand(command: UnityBridgeCommand): void {
    const parsed = unityBridgeCommandSchema.parse(command);
    if (!this.nativeModule) return;
    this.nativeModule.sendCommand(JSON.stringify(parsed));
  }

  parseIncomingEvent(rawJson: string): UnityBridgeEvent | null {
    try {
      const obj: unknown = JSON.parse(rawJson);
      const parsed = unityBridgeEventSchema.safeParse(obj);
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  }
}
