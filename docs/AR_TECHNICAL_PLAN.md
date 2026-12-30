# SIMEX AI — Markerless AR Technical Plan

> **Status:** Draft v1.0 (Planning Phase)  
> **Scope:** Mobile Markerless AR (`ar/unity-runtime` + `ar/native-bridge`) integrated with `apps/mobile` (React Native + Expo Development Builds).  
> **Core Rule:** Zero marker dependencies. Never load Unity for ordinary 3D lessons. Never transmit camera frames to the backend.

---

## 1. Engine & Runtime Selection

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **AR Engine** | **Unity LTS** + **AR Foundation** | Unified C# AR abstraction over **ARCore XR Plugin** (Android) and **ARKit XR Plugin** (iOS) with reliable runtime glTF loading (`glTFast`) |
| **Mobile Host** | **React Native + Expo Development Builds (`expo prebuild`)** | Expo Go cannot host custom native/Unity binaries; Expo Dev Builds retain fast JS iteration while unlocking full native module bridging |
| **Native Bridge** | `ar/native-bridge` (Expo Config Plugin + Kotlin + Swift) | Embeds Unity as a Library (UaaL) (`unityLibrary` on Android, `UnityFramework.framework` on iOS) and exposes typed JS commands/events |
| **3D Asset Loader** | `com.unity.cloud.gltfast` (or verified Unity glTFast LTS) + Draco/KTX2 decoders | Loads the exact same compressed `.glb` files used by Three.js/R3F on Web |

---

## 2. End-to-End Learner AR Flow

```mermaid
flowchart TD
    A[User taps 'View in AR'] --> B[Pre-Permission AR Intro Sheet]
    B --> C{Camera Permission Granted?}
    C -- No --> D[Permission Denied State + OS Settings + 'Use 3D Mode']
    C -- Yes --> E[On-Device AR Capability Check]
    E -- Unsupported / Missing ARCore APK --> F[Graceful 3D Interactive Fallback]
    E -- Supported --> G[Boot/Resume Unity AR Session]
    G --> H[Surface Scanning & Plane Detection]
    H -- Timeout / Low Light Coaching --> I[Relocalization Help or 'Switch to 3D']
    H -- Plane Detected --> J[Tap to Place 3D Object]
    J --> K[Rotate / Pinch Scale / Select Component]
    K --> L[RN Overlay Sheet + Contextual SIMEX AI Tutor]
    L --> M[Completion / Save Telemetry to /v1/ar-sessions]
```

---

## 3. Unity-as-a-Library (UaaL) Integration Architecture

### 3.1 Why UaaL Is High-Risk (and How We Contain It)
Integrating Unity inside React Native is the **highest-complexity native engineering risk** in SIMEX AI. Common production failure modes include:
- **Android Activity / Back-Button Conflicts:** Unity's `UnityPlayerActivity` intercepts `onBackPressed` or kills the host process on `Application.Quit()`.
- **iOS Framework Singleton Lifecycle:** `UnityFramework` runs in-process as a singleton; unloading and cold-restarting Unity repeatedly can cause Metal texture leaks or crashes if not carefully managed (`unloadApplication()` vs pausing the Unity view cleanly).
- **APK/IPA Binary Size Bloat:** Including x86/ARMv7 ABIs or unused Unity engine modules bloats mobile downloads.
- **Gradle / AGP / NDK Version Skew:** Expo SDK updates bump Android Gradle Plugin (AGP) and Kotlin versions, which must match Unity's exported `unityLibrary` Gradle/NDK targets.

### 3.2 Containment Rules
1. **UI Stays in React Native:** Keep Localization (Hindi/Devanagari), AI Tutor streaming, and quiz sheets in React Native overlays above the native Unity viewport. Unity renders **only** the AR camera feed, plane visualizer, 3D GLB, selection outline, and simple 3D pins.
2. **Isolate via Config Plugin:** All Android `settings.gradle` / `build.gradle` / `AndroidManifest.xml` and iOS `Podfile` / `Info.plist` / `Build Phases` mutations live inside a deterministic Expo Config Plugin under `ar/native-bridge`, never hand-edited in ephemeral `android/` or `ios/` folders without versioned automation.
3. **Optional AR Capability Declaration:**
   - **Android:** `<meta-data android:name="com.google.ar.core" android:value="optional" />` (NOT `required`, so non-ARCore devices on Google Play can still install SIMEX AI and use 3D + Lab + AI!).
   - **iOS:** Do **NOT** put `arkit` in `UIRequiredDeviceCapabilities` inside `Info.plist`. Set `NSCameraUsageDescription` cleanly; check `ARWorldTrackingConfiguration.isSupported` at runtime.
4. **ABI & Stripping:** Target `arm64-v8a` only for production Android AR builds (with Play App Bundle splits), enable Managed Code Stripping (`Medium`/`High` with `link.xml` preserving `glTFast` & bridge JSON types).

---

## 4. Typed React Native ↔ Unity Bridge Contract

All messages cross the native bridge as strict JSON payloads validated against `@simex/content-schema`:

### 4.1 Commands (React Native → Unity)
| Command | Payload | Behavior |
| :--- | :--- | :--- |
| `checkCapabilities()` | `{}` | Checks `ArCoreApk.checkAvailability` (Android) / `ARWorldTrackingConfiguration.isSupported` (iOS) **before** starting heavy Unity AR loop if possible via lightweight native check |
| `loadExperience(payload)` | `{ experienceId, localGlbPath, manifestJson, qualityTier, language }` | Loads locally cached GLB via `glTFast`, applies initial scale/ground offset, indexes `componentId` colliders |
| `setLayerVisibility(payload)` | `{ layerId, visible }` | Toggles named GLB hierarchy visibility |
| `selectComponent(payload)` | `{ componentId }` | Highlights mesh node and focuses indicator |
| `playAnimation(payload)` | `{ clipId, loop, speed }` | Controls embedded glTF animation clips |
| `resetPlacement()` | `{}` | Clears current spatial anchor and returns to surface scan |
| `pauseSession()` / `resumeSession()` / `disposeSession()` | `{}` | Pauses AR camera/tracking cleanly when AI drawer opens or screen blurs |

### 4.2 Events (Unity → React Native)
| Event | Payload | RN Handling |
| :--- | :--- | :--- |
| `onTrackingStateChanged` | `{ state: "SCANNING" \| "TRACKING" \| "LIMITED" \| "LOST", reason }` | Shows lighting/motion guidance banner or fallback prompt |
| `onPlaneDetected` | `{ count, surfaceType: "HORIZONTAL" \| "VERTICAL" }` | Enables *"Tap to place"* reticle state |
| `onObjectPlaced` | `{ anchorCount }` | Logs telemetry; locks initial placement and shows component hints |
| `onComponentSelected` | `{ componentId, meshName }` | Opens RN bilingual info card + sets `selectedComponentId` for AI Tutor |
| `onExperienceLoadError` | `{ code, message }` | Triggers clean fallback to Interactive 3D Viewer |

---

## 5. Tracking Loss, Lighting, Relocalization & Fallback

- **Limited Tracking Reasons:** Map ARCore `TrackingFailureReason` and ARKit `ARCamera.TrackingState.Reason` (`InsufficientLight`, `ExcessiveMotion`, `InsufficientFeatures`, `Initializing`) into calm, non-technical Hindi & English prompts (e.g., *"Thodi roshni badhayein ya phone dheere hilayein"* / *"Move slightly slower or point at a textured, well-lit surface"*).
- **Relocalization:** When returning from background or losing tracking, preserve session metadata while AR Foundation attempts relocalization for `8–10s`, offering one-tap `Reset Position` or `Switch to 3D Mode`.
- **Thermal & Battery Throttling:** Cap AR render loop at `30 FPS` on `LOW` tier devices, disable expensive realtime shadow maps on low-end GPUs (use baked ambient occlusion in GLB), and pause AR tracking when the user opens full-screen AI chat.

---

## 6. Shared Metadata Parity (Web 3D ↔ Mobile AR)

Both Three.js/R3F and Unity `glTFast` read the same `experience.manifest.json` from `@simex/content-schema`:
- Canonical `componentId` mapped to exact GLB mesh/node names (validated in Studio upload pipeline).
- `arConfig`: real-world physical scale in meters (e.g., Human Heart `0.18m`, Solar System tabletop `0.85m`), anchor pivot (`BOTTOM_CENTER`), allowed surface (`HORIZONTAL`, `VERTICAL`).
- `layers`: array of `{ layerId, nodeNames[], defaultVisible }`.
- `animations`: `{ clipId, labelI18n, durationSec }`.

---

## 7. Mandatory Standalone AR PoC Gate (Before Full Integration)

Per project principles, **no production app features will depend on AR until the Standalone PoC passes on real physical hardware**:
1. **Sprint 7 (Standalone Unity AR App):** Build `ar/unity-runtime` as a standalone native APK & iOS IPA loading a Draco/KTX2 GLB from local storage, detecting a plane, placing the model, scaling/rotating, raycasting a named component, and surviving pause/resume + tracking loss.
2. **Sprint 8 (Native Bridge Gate):** Embed inside a minimal `apps/mobile` Expo Dev Build, verify RN ↔ Unity command/event round-trip, test memory/APK delta, and verify **graceful 3D fallback** on at least:
   - One ARCore-supported mid-range Android device
   - One older/non-ARCore Android device (fallback test)
   - One physical iOS device (compiled via macOS / EAS Build)

> **Windows Host Dependency Note:** Because the primary dev workstation runs Windows, iOS/ARKit compilation and signing require either a macOS build machine or **EAS Build** cloud macOS runners + a physical iPhone/iPad (ARCore/ARKit cannot be meaningfully verified on simulators).
