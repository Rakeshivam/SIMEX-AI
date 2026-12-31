using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.XR.ARFoundation;
using UnityEngine.XR.ARSubsystems;

namespace SimexAi.Ar
{
    /// <summary>
    /// Markerless AR Foundation controller (ARCore / ARKit).
    /// Handles plane detection, tap-to-place anchor, pinch scale clamped to manifest bounds,
    /// one-finger rotate, raycast component selection, low-light/motion tracking coaching,
    /// 8-10s relocalization window, and 30 FPS thermal throttle for LOW tier devices.
    /// </summary>
    [RequireComponent(typeof(ARSession))]
    public class SimexArPlacementController : MonoBehaviour
    {
        [SerializeField] private ARSession arSession;
        [SerializeField] private ARRaycastManager raycastManager;
        [SerializeField] private ARPlaneManager planeManager;
        [SerializeField] private Camera arCamera;

        private static readonly List<ARRaycastHit> RaycastHits = new List<ARRaycastHit>();

        private GameObject _activeModel;
        private float _baseScale = 1.0f;
        private float _minScaleFactor = 0.4f;
        private float _maxScaleFactor = 2.2f;
        private int _anchorCount;
        private bool _isPlaced;
        private bool _isPaused;
        private float _trackingLostAt = -1f;
        private string _lastTrackingState = "";
        private string _lastFailureReason = "";
        private int _lastPlaneCount;
        private readonly Dictionary<string, string> _meshToComponentId = new Dictionary<string, string>();

        private void Awake()
        {
            if (arCamera == null) arCamera = Camera.main;
            // Battery & thermal safety: target 30 FPS on low/mid mobile GPUs by default.
            Application.targetFrameRate = 30;
            Screen.sleepTimeout = SleepTimeout.NeverSleep;
        }

        private void OnEnable()
        {
            ARSession.stateChanged += OnArSessionStateChanged;
            if (planeManager != null) planeManager.planesChanged += OnPlanesChanged;
        }

        private void OnDisable()
        {
            ARSession.stateChanged -= OnArSessionStateChanged;
            if (planeManager != null) planeManager.planesChanged -= OnPlanesChanged;
        }

        public void ConfigureModel(
            GameObject modelRoot,
            LoadExperiencePayload manifest,
            Dictionary<string, string> meshToComponentMap)
        {
            _activeModel = modelRoot;
            _minScaleFactor = manifest.minScaleFactor > 0 ? manifest.minScaleFactor : 0.4f;
            _maxScaleFactor = manifest.maxScaleFactor > _minScaleFactor ? manifest.maxScaleFactor : 2.2f;
            _baseScale = manifest.physicalScaleMeters > 0 ? manifest.physicalScaleMeters : 0.18f;
            _meshToComponentId.Clear();
            foreach (var kv in meshToComponentMap)
            {
                _meshToComponentId[kv.Key] = kv.Value;
            }

            // Cap FPS to 30 on LOW/AR_OPTIMIZED tiers; allow 60 FPS only on HIGH tier.
            Application.targetFrameRate = manifest.qualityTier == "HIGH" ? 60 : 30;
            _activeModel.SetActive(false);
            _isPlaced = false;
            _anchorCount = 0;
        }

        public void ResetPlacement()
        {
            _isPlaced = false;
            if (_activeModel != null) _activeModel.SetActive(false);
            _trackingLostAt = -1f;
            SimexNativeBridge.Instance?.EmitTrackingState("SCANNING", "Initializing");
        }

        public void SetSessionPaused(bool paused)
        {
            _isPaused = paused;
            if (arSession != null) arSession.enabled = !paused;
        }

        private void Update()
        {
            if (_isPaused || _activeModel == null) return;

            CheckRelocalizationTimeout();

            if (Input.touchCount == 1)
            {
                var touch = Input.GetTouch(0);
                if (!_isPlaced && touch.phase == TouchPhase.Ended)
                {
                    TryPlaceAtScreenPoint(touch.position);
                }
                else if (_isPlaced && touch.phase == TouchPhase.Ended)
                {
                    TrySelectComponent(touch.position);
                }
                else if (_isPlaced && touch.phase == TouchPhase.Moved)
                {
                    _activeModel.transform.Rotate(0f, -touch.deltaPosition.x * 0.25f, 0f, Space.World);
                }
            }
            else if (_isPlaced && Input.touchCount == 2)
            {
                HandlePinchScale(Input.GetTouch(0), Input.GetTouch(1));
            }
        }

        private void TryPlaceAtScreenPoint(Vector2 screenPoint)
        {
            if (raycastManager == null) return;
            if (raycastManager.Raycast(screenPoint, RaycastHits, TrackableType.PlaneWithinPolygon))
            {
                var pose = RaycastHits[0].pose;
                _activeModel.transform.position = pose.position;
                _activeModel.transform.rotation = pose.rotation;
                _activeModel.transform.localScale = Vector3.one * _baseScale;
                _activeModel.SetActive(true);
                _isPlaced = true;
                _anchorCount += 1;
                SimexNativeBridge.Instance?.EmitObjectPlaced(_anchorCount);
            }
        }

        private void TrySelectComponent(Vector2 screenPoint)
        {
            if (arCamera == null) return;
            var ray = arCamera.ScreenPointToRay(screenPoint);
            if (Physics.Raycast(ray, out var hit, 10f))
            {
                var hitName = hit.collider.gameObject.name;
                if (_meshToComponentId.TryGetValue(hitName, out var componentId))
                {
                    SimexNativeBridge.Instance?.EmitComponentSelected(componentId, hitName);
                }
            }
        }

        private void HandlePinchScale(Touch t0, Touch t1)
        {
            var prevMag = ((t0.position - t0.deltaPosition) - (t1.position - t1.deltaPosition)).magnitude;
            var curMag = (t0.position - t1.position).magnitude;
            if (prevMag <= 0.01f) return;

            var deltaFactor = curMag / prevMag;
            var desired = _activeModel.transform.localScale.x * deltaFactor;
            var clamped = Mathf.Clamp(desired, _baseScale * _minScaleFactor, _baseScale * _maxScaleFactor);
            _activeModel.transform.localScale = Vector3.one * clamped;
        }

        private void OnPlanesChanged(ARPlanesChangedEventArgs args)
        {
            if (planeManager == null) return;
            var count = planeManager.trackables.count;
            if (count > 0 && count != _lastPlaneCount)
            {
                _lastPlaneCount = count;
                SimexNativeBridge.Instance?.EmitPlaneDetected(count, "HORIZONTAL");
            }
        }

        private void OnArSessionStateChanged(ARSessionStateChangedEventArgs args)
        {
            var reason = ARSession.notTrackingReason.ToString();
            var mappedState = args.state switch
            {
                ARSessionState.SessionTracking => "TRACKING",
                ARSessionState.SessionInitializing => "SCANNING",
                ARSessionState.Unsupported => "LOST",
                _ => "LIMITED",
            };

            if (mappedState == "LIMITED" && _trackingLostAt < 0f)
            {
                _trackingLostAt = Time.realtimeSinceStartup;
            }
            else if (mappedState == "TRACKING")
            {
                _trackingLostAt = -1f;
            }

            if (mappedState != _lastTrackingState || reason != _lastFailureReason)
            {
                _lastTrackingState = mappedState;
                _lastFailureReason = reason;
                SimexNativeBridge.Instance?.EmitTrackingState(mappedState, reason);
            }
        }

        private void CheckRelocalizationTimeout()
        {
            // Give AR Foundation 9 seconds to relocalize before signalling LOST to React Native.
            if (_trackingLostAt > 0f && (Time.realtimeSinceStartup - _trackingLostAt) > 9.0f)
            {
                _trackingLostAt = -1f;
                SimexNativeBridge.Instance?.EmitTrackingState("LOST", "RelocalizationTimeout");
            }
        }
    }
}
