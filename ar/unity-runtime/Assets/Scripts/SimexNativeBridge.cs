using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using UnityEngine;

namespace SimexAi.Ar
{
    /// <summary>
    /// Singleton bridge dispatcher between Unity UaaL runtime and React Native native bridge
    /// (SimexArBridgeModule.kt on Android / SimexArBridgeModule.swift on iOS).
    /// </summary>
    public class SimexNativeBridge : MonoBehaviour
    {
        public static SimexNativeBridge Instance { get; private set; }

        [SerializeField] private SimexExperienceLoader experienceLoader;
        [SerializeField] private SimexArPlacementController placementController;

#if UNITY_IOS && !UNITY_EDITOR
        [DllImport("__Internal")]
        private static extern void SimexArOnUnityEvent(string jsonEvent);
#endif

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;
            DontDestroyOnLoad(gameObject);
        }

        /// <summary>Called via UnitySendMessage("SimexNativeBridge", "ReceiveCommand", json).</summary>
        public void ReceiveCommand(string rawJson)
        {
            try
            {
                var env = JsonUtility.FromJson<BridgeCommandEnvelope>(rawJson);
                if (env == null || string.IsNullOrEmpty(env.command))
                {
                    EmitLoadError("INVALID_COMMAND", "Empty bridge command envelope.");
                    return;
                }

                switch (env.command)
                {
                    case "checkCapabilities":
                        EmitTrackingState("SCANNING", "Initializing");
                        break;
                    case "loadExperience":
                        var load = JsonUtility.FromJson<LoadExperiencePayload>(env.payloadJson);
                        if (load != null && experienceLoader != null)
                        {
                            experienceLoader.LoadLocalGlb(load, placementController);
                        }
                        break;
                    case "setLayerVisibility":
                        var layer = JsonUtility.FromJson<SetLayerVisibilityPayload>(env.payloadJson);
                        if (layer != null && experienceLoader != null)
                        {
                            experienceLoader.SetLayerVisibility(layer.layerId, layer.visible);
                        }
                        break;
                    case "selectComponent":
                        var comp = JsonUtility.FromJson<SelectComponentPayload>(env.payloadJson);
                        if (comp != null && experienceLoader != null)
                        {
                            experienceLoader.HighlightComponent(comp.componentId);
                        }
                        break;
                    case "playAnimation":
                        var anim = JsonUtility.FromJson<PlayAnimationPayload>(env.payloadJson);
                        if (anim != null && experienceLoader != null)
                        {
                            experienceLoader.PlayAnimation(anim.clipId, anim.loop, anim.speed);
                        }
                        break;
                    case "resetPlacement":
                        placementController?.ResetPlacement();
                        break;
                    case "pauseSession":
                        placementController?.SetSessionPaused(true);
                        break;
                    case "resumeSession":
                        placementController?.SetSessionPaused(false);
                        break;
                    case "disposeSession":
                        experienceLoader?.UnloadActiveModel();
                        placementController?.ResetPlacement();
                        break;
                    default:
                        EmitLoadError("UNKNOWN_COMMAND", $"Unsupported command: {env.command}");
                        break;
                }
            }
            catch (Exception ex)
            {
                EmitLoadError("BRIDGE_EXCEPTION", ex.Message);
            }
        }

        public void EmitTrackingState(string state, string reason = "")
        {
            var payload = new TrackingStatePayload { state = state, reason = reason };
            SendEvent("onTrackingStateChanged", JsonUtility.ToJson(payload));
        }

        public void EmitPlaneDetected(int count, string surfaceType)
        {
            var payload = new PlaneDetectedPayload { count = count, surfaceType = surfaceType };
            SendEvent("onPlaneDetected", JsonUtility.ToJson(payload));
        }

        public void EmitObjectPlaced(int anchorCount)
        {
            var payload = new ObjectPlacedPayload { anchorCount = anchorCount };
            SendEvent("onObjectPlaced", JsonUtility.ToJson(payload));
        }

        public void EmitComponentSelected(string componentId, string meshName)
        {
            var payload = new ComponentSelectedPayload { componentId = componentId, meshName = meshName };
            SendEvent("onComponentSelected", JsonUtility.ToJson(payload));
        }

        public void EmitLoadError(string code, string message)
        {
            var payload = new LoadErrorPayload { code = code, message = message };
            SendEvent("onExperienceLoadError", JsonUtility.ToJson(payload));
        }

        private void SendEvent(string eventName, string payloadJson)
        {
            var json = $"{{\"event\":\"{eventName}\",\"payload\":{payloadJson}}}";

#if UNITY_ANDROID && !UNITY_EDITOR
            try
            {
                using var unityPlayer = new AndroidJavaClass("com.unity3d.player.UnityPlayer");
                using var activity = unityPlayer.GetStatic<AndroidJavaObject>("currentActivity");
                using var bridgeClass = new AndroidJavaClass("ai.simex.ar.SimexArBridgeModule");
                bridgeClass.CallStatic("emitEventToReactNative", json);
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"[SIMEX AR] Android bridge emit fallback: {ex.Message}");
            }
#elif UNITY_IOS && !UNITY_EDITOR
            SimexArOnUnityEvent(json);
#else
            Debug.Log($"[SIMEX AR Bridge Event] {json}");
#endif
        }
    }
}
