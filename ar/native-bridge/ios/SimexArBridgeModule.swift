import Foundation
import ARKit
import React

/**
 * React Native <-> UnityFramework (UaaL) iOS Bridge (Sprint 8).
 *
 * Requires macOS / EAS Build cloud runner + embedded UnityFramework.framework.
 * Never add "arkit" to UIRequiredDeviceCapabilities in Info.plist.
 */
@objc(SimexArBridge)
class SimexArBridgeModule: RCTEventEmitter {

  override static func requiresMainQueueSetup() -> Bool {
    return true
  }

  override func supportedEvents() -> [String]! {
    return ["SimexArUnityEvent"]
  }

  @objc(checkCapabilities:rejecter:)
  func checkCapabilities(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    let supported = ARWorldTrackingConfiguration.isSupported
    resolve([
      "platform": "IOS",
      "supported": supported,
      "reasonCode": supported ? "SUPPORTED" : "ARKIT_UNSUPPORTED",
      "recommendedFallback": supported ? "UNITY_AR" : "INTERACTIVE_3D"
    ])
  }

  @objc(sendCommand:)
  func sendCommand(_ commandJson: String) {
    // When UnityFramework is embedded:
    // UnityFramework.getInstance().sendMessageToGO(withName: "SimexNativeBridge", functionName: "ReceiveCommand", message: commandJson)
  }

  @objc func handleUnityEvent(_ eventJson: String) {
    sendEvent(withName: "SimexArUnityEvent", body: eventJson)
  }
}
