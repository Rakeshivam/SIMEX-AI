# SIMEX AI — Sprint 7 Standalone Unity AR PoC Checklist

> **Honest Status:** C# AR Foundation scripts, JSON bridge protocol, and stripping config (`link.xml`) are implemented in `ar/unity-runtime/`. **Physical device compilation/testing requires Unity LTS + Android SDK/iOS EAS macOS host + physical phones (not yet run).**

## Required Unity LTS Packages
- `com.unity.xr.arfoundation` (5.x LTS)
- `com.unity.xr.arcore` (Android)
- `com.unity.xr.arkit` (iOS)
- `com.unity.cloud.gltfast` (Draco + KTX2 runtime `.glb` loader)

## Build Constraints
- Android ABI: **`arm64-v8a` only** (play store bundle split to minimize APK size).
- Android ARCore requirement: **`Optional`** (`<meta-data android:name="com.google.ar.core" android:value="optional" />`).
- iOS `UIRequiredDeviceCapabilities`: **Do NOT include `arkit`**.
- Managed Code Stripping: `Medium` with `Assets/link.xml`.

## Standalone Device Acceptance Gate (Before Full App Merge)
1. **Mid-Range ARCore Android:** Detect horizontal desk plane, tap-to-place `human-heart-cutaway.glb` (`0.18m`), pinch scale (`0.4x–2.2x`), rotate, tap `mesh_ventricle_L` -> emits `onComponentSelected("left_ventricle")`, survive background pause/resume.
2. **Non-ARCore Android Fallback:** Installs cleanly from Play/APK without blocking; `checkCapabilities` reports `MISSING_ARCORE` -> switches seamlessly to Interactive 3D fallback.
3. **Physical iPhone (via macOS / EAS Build):** Verify `ARWorldTrackingConfiguration.isSupported`, camera permission dialog, low-light coaching, and 9s relocalization timeout -> `Switch to 3D Mode`.
