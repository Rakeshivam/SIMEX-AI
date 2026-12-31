using System;

namespace SimexAi.Ar
{
    /// <summary>
    /// Serializable DTOs matching @simex/content-schema unityBridgeCommandSchema & unityBridgeEventSchema.
    /// Zero camera frames ever cross this bridge.
    /// </summary>
    [Serializable]
    public class BridgeCommandEnvelope
    {
        public string command;
        public string payloadJson;
    }

    [Serializable]
    public class LoadExperiencePayload
    {
        public string experienceId;
        public string localGlbPath;
        public string qualityTier; // LOW | MEDIUM | HIGH | AR_OPTIMIZED
        public string language;    // en | hi
        public float physicalScaleMeters = 0.18f;
        public float minScaleFactor = 0.4f;
        public float maxScaleFactor = 2.2f;
        public string anchorPivot = "BOTTOM_CENTER";
        public string[] supportedSurfaces;
        public LayerConfigDto[] layers;
        public ComponentAnnotationDto[] components;
    }

    [Serializable]
    public class LayerConfigDto
    {
        public string layerId;
        public string[] nodeNames;
        public bool defaultVisible = true;
    }

    [Serializable]
    public class ComponentAnnotationDto
    {
        public string componentId;
        public string meshName;
        public string layerId;
    }

    [Serializable]
    public class SetLayerVisibilityPayload
    {
        public string layerId;
        public bool visible;
    }

    [Serializable]
    public class SelectComponentPayload
    {
        public string componentId;
    }

    [Serializable]
    public class PlayAnimationPayload
    {
        public string clipId;
        public bool loop = true;
        public float speed = 1.0f;
    }

    [Serializable]
    public class BridgeEventEnvelope
    {
        public string @event;
        public string payloadJson;
    }

    [Serializable]
    public class TrackingStatePayload
    {
        public string state;  // SCANNING | TRACKING | LIMITED | LOST
        public string reason; // InsufficientLight | ExcessiveMotion | InsufficientFeatures | Initializing
    }

    [Serializable]
    public class PlaneDetectedPayload
    {
        public int count;
        public string surfaceType; // HORIZONTAL | VERTICAL
    }

    [Serializable]
    public class ObjectPlacedPayload
    {
        public int anchorCount;
    }

    [Serializable]
    public class ComponentSelectedPayload
    {
        public string componentId;
        public string meshName;
    }

    [Serializable]
    public class LoadErrorPayload
    {
        public string code;
        public string message;
    }
}
