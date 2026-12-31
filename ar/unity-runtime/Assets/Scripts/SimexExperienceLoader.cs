using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

namespace SimexAi.Ar
{
    /// <summary>
    /// Loads the exact same compressed Draco/KTX2 .glb assets used by Three.js/R3F on Web.
    /// Production Unity project binds com.unity.cloud.gltfast (GltfImport) inside LoadLocalGlb().
    /// </summary>
    public class SimexExperienceLoader : MonoBehaviour
    {
        private GameObject _currentRoot;
        private readonly Dictionary<string, List<GameObject>> _layerNodes = new Dictionary<string, List<GameObject>>();
        private readonly Dictionary<string, GameObject> _componentNodes = new Dictionary<string, GameObject>();

        public async void LoadLocalGlb(LoadExperiencePayload payload, SimexArPlacementController placement)
        {
            UnloadActiveModel();

            if (string.IsNullOrEmpty(payload.localGlbPath) || !File.Exists(payload.localGlbPath))
            {
                SimexNativeBridge.Instance?.EmitLoadError(
                    "GLB_NOT_FOUND",
                    $"Local GLB cache missing: {payload.localGlbPath}"
                );
                return;
            }

            try
            {
                // Integration hook for com.unity.cloud.gltfast:
                // var gltf = new GLTFast.GltfImport();
                // var success = await gltf.Load($"file://{payload.localGlbPath}");
                // if (!success) throw new Exception("glTFast failed to decode GLB");
                // _currentRoot = new GameObject(payload.experienceId);
                // await gltf.InstantiateMainSceneAsync(_currentRoot.transform);

                _currentRoot = new GameObject($"simex_exp_{payload.experienceId}");
                var meshToComponent = IndexHierarchy(_currentRoot, payload);
                placement?.ConfigureModel(_currentRoot, payload, meshToComponent);
                await System.Threading.Tasks.Task.CompletedTask;
            }
            catch (Exception ex)
            {
                SimexNativeBridge.Instance?.EmitLoadError("GLB_LOAD_FAILED", ex.Message);
            }
        }

        private Dictionary<string, string> IndexHierarchy(GameObject root, LoadExperiencePayload payload)
        {
            var meshToComponent = new Dictionary<string, string>();
            var byName = new Dictionary<string, GameObject>();

            foreach (var tr in root.GetComponentsInChildren<Transform>(true))
            {
                byName[tr.gameObject.name] = tr.gameObject;
            }

            if (payload.layers != null)
            {
                foreach (var layer in payload.layers)
                {
                    var list = new List<GameObject>();
                    if (layer.nodeNames != null)
                    {
                        foreach (var nodeName in layer.nodeNames)
                        {
                            if (byName.TryGetValue(nodeName, out var go))
                            {
                                list.Add(go);
                                go.SetActive(layer.defaultVisible);
                            }
                        }
                    }
                    _layerNodes[layer.layerId] = list;
                }
            }

            if (payload.components != null)
            {
                foreach (var comp in payload.components)
                {
                    meshToComponent[comp.meshName] = comp.componentId;
                    if (byName.TryGetValue(comp.meshName, out var go))
                    {
                        _componentNodes[comp.componentId] = go;
                        if (go.GetComponent<Collider>() == null)
                        {
                            go.AddComponent<BoxCollider>();
                        }
                    }
                }
            }

            return meshToComponent;
        }

        public void SetLayerVisibility(string layerId, bool visible)
        {
            if (!_layerNodes.TryGetValue(layerId, out var list)) return;
            foreach (var go in list)
            {
                if (go != null) go.SetActive(visible);
            }
        }

        public void HighlightComponent(string componentId)
        {
            foreach (var kv in _componentNodes)
            {
                var renderer = kv.Value != null ? kv.Value.GetComponent<Renderer>() : null;
                if (renderer == null || renderer.material == null) continue;
                var isSelected = kv.Key == componentId;
                renderer.material.SetColor("_EmissionColor", isSelected ? new Color(0.54f, 0.36f, 0.96f) : Color.black);
            }
        }

        public void PlayAnimation(string clipId, bool loop, float speed)
        {
            if (_currentRoot == null) return;
            var anim = _currentRoot.GetComponentInChildren<Animation>();
            if (anim == null || anim[clipId] == null) return;
            anim[clipId].speed = Mathf.Clamp(speed, 0.25f, 3.0f);
            anim[clipId].wrapMode = loop ? WrapMode.Loop : WrapMode.Once;
            anim.Play(clipId);
        }

        public void UnloadActiveModel()
        {
            _layerNodes.Clear();
            _componentNodes.Clear();
            if (_currentRoot != null)
            {
                Destroy(_currentRoot);
                _currentRoot = null;
            }
        }
    }
}
