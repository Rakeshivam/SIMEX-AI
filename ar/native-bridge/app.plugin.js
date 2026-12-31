/**
 * SIMEX AI — Expo Config Plugin for optional Markerless AR (Sprint 8).
 *
 * Guarantees non-ARCore Android phones and older iOS devices can still install
 * SIMEX AI and fall back gracefully to Interactive 3D mode.
 *
 * Register inside apps/mobile/app.json plugins array:
 *   ["../../ar/native-bridge/app.plugin.js"]
 */
const { withAndroidManifest, withInfoPlist } = require("@expo/config-plugins");

function withSimexOptionalAr(config) {
  config = withAndroidManifest(config, (modConfig) => {
    const app = modConfig.modResults.manifest.application?.[0];
    if (app) {
      app["meta-data"] = app["meta-data"] ?? [];
      const existing = app["meta-data"].find(
        (m) => m.$?.["android:name"] === "com.google.ar.core"
      );
      if (existing) {
        existing.$["android:value"] = "optional";
      } else {
        app["meta-data"].push({
          $: {
            "android:name": "com.google.ar.core",
            "android:value": "optional",
          },
        });
      }
    }
    return modConfig;
  });

  config = withInfoPlist(config, (modConfig) => {
    // Never force "arkit" in UIRequiredDeviceCapabilities so non-ARKit devices stay supported.
    if (Array.isArray(modConfig.modResults.UIRequiredDeviceCapabilities)) {
      modConfig.modResults.UIRequiredDeviceCapabilities =
        modConfig.modResults.UIRequiredDeviceCapabilities.filter((cap) => cap !== "arkit");
    }
    modConfig.modResults.NSCameraUsageDescription =
      modConfig.modResults.NSCameraUsageDescription ??
      "SIMEX AI uses your camera on-device for markerless AR 3D placement. Camera frames are never uploaded.";
    return modConfig;
  });

  return config;
}

module.exports = withSimexOptionalAr;
