package ai.simex.ar

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.google.ar.core.ArCoreApk

/**
 * React Native <-> Unity-as-a-Library (UaaL) Android Bridge (Sprint 8).
 *
 * Requires exported Unity LTS `unityLibrary` module + ARCore Optional meta-data.
 * Zero camera frames ever cross this bridge.
 */
class SimexArBridgeModule(
  private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

  init {
    activeContext = reactContext
  }

  override fun getName(): String = "SimexArBridge"

  @ReactMethod
  fun checkCapabilities(promise: Promise) {
    try {
      val availability = ArCoreApk.getInstance().checkAvailability(reactContext)
      val supported = availability.isSupported
      val map = Arguments.createMap().apply {
        putString("platform", "ANDROID")
        putBoolean("supported", supported)
        putString("reasonCode", if (supported) "SUPPORTED" else "MISSING_ARCORE")
        putString("recommendedFallback", if (supported) "UNITY_AR" else "INTERACTIVE_3D")
      }
      promise.resolve(map)
    } catch (ex: Exception) {
      val map = Arguments.createMap().apply {
        putString("platform", "ANDROID")
        putBoolean("supported", false)
        putString("reasonCode", "MISSING_ARCORE")
        putString("recommendedFallback", "INTERACTIVE_3D")
      }
      promise.resolve(map)
    }
  }

  @ReactMethod
  fun sendCommand(commandJson: String) {
    // When Unity library is linked:
    // com.unity3d.player.UnityPlayer.UnitySendMessage("SimexNativeBridge", "ReceiveCommand", commandJson)
  }

  @ReactMethod
  fun addListener(eventName: String) {
    // Required for NativeEventEmitter compatibility.
  }

  @ReactMethod
  fun removeListeners(count: Int) {
    // Required for NativeEventEmitter compatibility.
  }

  companion object {
    @Volatile
    private var activeContext: ReactApplicationContext? = null

    @JvmStatic
    fun emitEventToReactNative(eventJson: String) {
      val ctx = activeContext ?: return
      if (ctx.hasActiveReactInstance()) {
        ctx
          .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          .emit("SimexArUnityEvent", eventJson)
      }
    }
  }
}
