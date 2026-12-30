# SIMEX AI — React Native ↔ Unity Native Bridge (`ar/native-bridge`)

Scheduled for **Sprint 8** following Sprint 7 standalone PoC sign-off.

- Houses Expo Config Plugin (`unityLibrary` on Android, `UnityFramework.framework` on iOS) plus typed Kotlin/Swift bridge modules enforcing `unityBridgeCommandSchema` and `unityBridgeEventSchema` from `@simex/content-schema`.
- Never declare `ARCore` required on Google Play or `arkit` in `UIRequiredDeviceCapabilities` on iOS so non-AR phones install cleanly and use interactive 3D fallback.
- See [AR Technical Plan](../../docs/AR_TECHNICAL_PLAN.md).
