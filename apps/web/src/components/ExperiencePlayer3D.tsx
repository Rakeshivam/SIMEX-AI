"use client";

import React, { Component, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import type { Group } from "three";
import {
  SIMEX_COLORS_DARK,
  SIMEX_COLORS_LIGHT,
  SIMEX_SHADOWS,
  SIMEX_SPRINT4_COPY,
  SIMEX_SPRINT7_8_COPY,
} from "@simex/ui";
import type { SimexApiClient } from "@simex/api-client";
import type {
  ExperienceDetailResponse,
  LanguageCode,
  LessonDetailResponse,
  LessonProgressState,
  QualityTier,
} from "@simex/types";
import { AiTutorPanel } from "./AiTutorPanel";
import { AssessmentQuizPanel } from "./AssessmentQuizPanel";
import { SimexIcon } from "./SimexBrandVisuals";

class WebGlErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface SceneProps {
  experience: ExperienceDetailResponse;
  selectedComponentId: string | null;
  visibleLayerIds: string[];
  isPlaying: boolean;
  speedMultiplier: number;
  showPins: boolean;
  resetCounter: number;
  onSelectComponent: (componentId: string) => void;
}

function CameraController({
  preset,
  resetCounter,
}: {
  preset: ExperienceDetailResponse["defaultCameraPreset"];
  resetCounter: number;
}) {
  const controlsRef = useRef<{ target: { set: (x: number, y: number, z: number) => void }; update: () => void } | null>(null);
  const { camera } = useThree();

  useEffect(() => {
    camera.position.set(preset.position[0] * 3.1, preset.position[1] * 3.1 + 0.35, preset.position[2] * 3.1);
    if (controlsRef.current) {
      controlsRef.current.target.set(preset.target[0], preset.target[1], preset.target[2]);
      controlsRef.current.update();
    }
  }, [camera, preset, resetCounter]);

  return (
    <OrbitControls
      ref={controlsRef as never}
      enableDamping
      dampingFactor={0.08}
      minDistance={1.1}
      maxDistance={5.5}
    />
  );
}

function HighlightColor(selected: boolean, baseHex: string): string {
  return selected ? "#A78BFA" : baseHex;
}

function HumanHeartAssembly({
  selectedComponentId,
  visibleLayerIds,
  isPlaying,
  speedMultiplier,
  onSelectComponent,
}: Omit<SceneProps, "experience" | "showPins" | "resetCounter">) {
  const heartRef = useRef<Group>(null);
  const showChambers = visibleLayerIds.includes("chambers");
  const showVessels = visibleLayerIds.includes("vessels");

  useFrame((state) => {
    if (!heartRef.current) return;
    if (isPlaying) {
      const t = state.clock.getElapsedTime() * speedMultiplier;
      const lubDub = 1 + 0.045 * Math.pow(Math.sin(t * 3.8), 6);
      heartRef.current.scale.set(lubDub, lubDub, lubDub);
      heartRef.current.rotation.y += 0.003 * speedMultiplier;
    }
  });

  return (
    <group ref={heartRef} position={[0, -0.05, 0]}>
      {showChambers && (
        <group>
          {/* Left Ventricle (thick muscular oxygenated chamber) */}
          <mesh
            position={[0.32, -0.18, 0.08]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectComponent("left_ventricle");
            }}
          >
            <sphereGeometry args={[0.48, 32, 32]} />
            <meshStandardMaterial
              color={HighlightColor(selectedComponentId === "left_ventricle", "#DC2626")}
              emissive={selectedComponentId === "left_ventricle" ? "#4169E1" : "#3B0712"}
              emissiveIntensity={selectedComponentId === "left_ventricle" ? 0.5 : 0.15}
              roughness={0.35}
              metalness={0.12}
            />
          </mesh>

          {/* Right Ventricle (deoxygenated venous chamber) */}
          <mesh
            position={[-0.34, -0.22, 0.1]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectComponent("right_ventricle");
            }}
          >
            <sphereGeometry args={[0.44, 32, 32]} />
            <meshStandardMaterial
              color={HighlightColor(selectedComponentId === "right_ventricle", "#3B82F6")}
              emissive={selectedComponentId === "right_ventricle" ? "#8B5CF6" : "#172554"}
              emissiveIntensity={selectedComponentId === "right_ventricle" ? 0.5 : 0.15}
              roughness={0.4}
              metalness={0.1}
            />
          </mesh>

          {/* Upper Left & Right Atria */}
          <mesh position={[0.26, 0.36, -0.04]}>
            <sphereGeometry args={[0.3, 24, 24]} />
            <meshStandardMaterial color="#B91C1C" roughness={0.45} />
          </mesh>
          <mesh position={[-0.3, 0.34, -0.04]}>
            <sphereGeometry args={[0.29, 24, 24]} />
            <meshStandardMaterial color="#2563EB" roughness={0.45} />
          </mesh>

          {/* Bicuspid / Mitral Valve ring */}
          <mesh
            position={[0.28, 0.14, 0.24]}
            rotation={[Math.PI / 2.2, 0.2, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectComponent("bicuspid_valve");
            }}
          >
            <torusGeometry args={[0.16, 0.045, 16, 32]} />
            <meshStandardMaterial
              color={HighlightColor(selectedComponentId === "bicuspid_valve", "#FDE047")}
              emissive={selectedComponentId === "bicuspid_valve" ? "#8B5CF6" : "#713F12"}
              emissiveIntensity={0.45}
              roughness={0.28}
            />
          </mesh>
        </group>
      )}

      {showVessels && (
        <group>
          {/* Aortic Arch */}
          <mesh
            position={[0.04, 0.68, 0.05]}
            rotation={[0, 0, Math.PI * 0.18]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectComponent("aorta");
            }}
          >
            <torusGeometry args={[0.34, 0.11, 20, 36, Math.PI * 1.1]} />
            <meshStandardMaterial
              color={HighlightColor(selectedComponentId === "aorta", "#EF4444")}
              emissive={selectedComponentId === "aorta" ? "#4169E1" : "#450A0A"}
              emissiveIntensity={selectedComponentId === "aorta" ? 0.55 : 0.15}
              roughness={0.3}
            />
          </mesh>

          {/* Superior Vena Cava & Pulmonary trunk */}
          <mesh position={[-0.32, 0.72, -0.05]}>
            <cylinderGeometry args={[0.09, 0.1, 0.55, 20]} />
            <meshStandardMaterial color="#3B82F6" roughness={0.38} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function EukaryoticCellAssembly({
  selectedComponentId,
  visibleLayerIds,
  isPlaying,
  speedMultiplier,
  onSelectComponent,
}: Omit<SceneProps, "experience" | "showPins" | "resetCounter">) {
  const cellRef = useRef<Group>(null);
  const showMembrane = visibleLayerIds.includes("membrane");
  const showOrganelles = visibleLayerIds.includes("organelles");

  useFrame((_, delta) => {
    if (cellRef.current && isPlaying) {
      cellRef.current.rotation.y += delta * 0.35 * speedMultiplier;
    }
  });

  return (
    <group ref={cellRef}>
      {showMembrane && (
        <mesh>
          <sphereGeometry args={[0.92, 32, 24, 0, Math.PI * 1.45]} />
          <meshStandardMaterial color="#16A36A" transparent opacity={0.34} roughness={0.3} side={2} />
        </mesh>
      )}
      {showOrganelles && (
        <group>
          <mesh
            position={[0, 0.08, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectComponent("nucleus");
            }}
          >
            <sphereGeometry args={[0.32, 28, 28]} />
            <meshStandardMaterial
              color={HighlightColor(selectedComponentId === "nucleus", "#8B5CF6")}
              emissive="#4169E1"
              emissiveIntensity={selectedComponentId === "nucleus" ? 0.55 : 0.15}
              roughness={0.25}
            />
          </mesh>
          <mesh
            position={[0.45, -0.1, 0.25]}
            rotation={[0.4, 0.2, 0.8]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectComponent("mitochondria");
            }}
          >
            <capsuleGeometry args={[0.1, 0.24, 12, 20]} />
            <meshStandardMaterial
              color={HighlightColor(selectedComponentId === "mitochondria", "#F97316")}
              roughness={0.32}
            />
          </mesh>
          <mesh
            position={[-0.48, 0.05, 0.22]}
            rotation={[0.2, -0.4, 0.3]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectComponent("chloroplast");
            }}
          >
            <capsuleGeometry args={[0.11, 0.22, 12, 20]} />
            <meshStandardMaterial
              color={HighlightColor(selectedComponentId === "chloroplast", "#22C55E")}
              roughness={0.32}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}

function ElectricMotorAssembly({
  selectedComponentId,
  visibleLayerIds,
  isPlaying,
  speedMultiplier,
  onSelectComponent,
}: Omit<SceneProps, "experience" | "showPins" | "resetCounter">) {
  const rotorRef = useRef<Group>(null);
  const showStator = visibleLayerIds.includes("stator_magnets");
  const showRotor = visibleLayerIds.includes("rotor_commutator");

  useFrame((_, delta) => {
    if (rotorRef.current && isPlaying) {
      rotorRef.current.rotation.x += delta * 2.2 * speedMultiplier;
    }
  });

  return (
    <group>
      {showStator && (
        <group>
          <mesh position={[0, 0, -0.78]}>
            <boxGeometry args={[1.1, 0.72, 0.26]} />
            <meshStandardMaterial color="#DC2626" roughness={0.4} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.78]}>
            <boxGeometry args={[1.1, 0.72, 0.26]} />
            <meshStandardMaterial color="#2563EB" roughness={0.4} metalness={0.35} />
          </mesh>
        </group>
      )}
      {showRotor && (
        <group ref={rotorRef}>
          {/* Copper Armature Frame */}
          <mesh
            position={[0, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectComponent("armature_coil");
            }}
          >
            <torusGeometry args={[0.42, 0.055, 16, 4]} />
            <meshStandardMaterial
              color={HighlightColor(selectedComponentId === "armature_coil", "#D97706")}
              metalness={0.75}
              roughness={0.22}
            />
          </mesh>
          {/* Central axle */}
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.045, 0.045, 1.8, 16]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.2} />
          </mesh>
          {/* Split-Ring Commutator */}
          <mesh
            position={[0.68, 0, 0]}
            rotation={[0, 0, Math.PI / 2]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectComponent("split_ring_commutator");
            }}
          >
            <cylinderGeometry args={[0.14, 0.14, 0.22, 24, 1, false, 0, Math.PI * 1.75]} />
            <meshStandardMaterial
              color={HighlightColor(selectedComponentId === "split_ring_commutator", "#4169E1")}
              metalness={0.7}
              roughness={0.22}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}

function MensurationSolidsAssembly({
  selectedComponentId,
  visibleLayerIds,
  isPlaying,
  speedMultiplier,
  onSelectComponent,
}: Omit<SceneProps, "experience" | "showPins" | "resetCounter">) {
  const groupRef = useRef<Group>(null);
  const visible = visibleLayerIds.includes("curvilinear");

  useFrame((_, delta) => {
    if (groupRef.current && isPlaying) {
      groupRef.current.rotation.y += delta * 0.45 * speedMultiplier;
    }
  });

  if (!visible) return null;

  return (
    <group ref={groupRef}>
      <mesh
        position={[-0.62, 0.05, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectComponent("right_circular_cone");
        }}
      >
        <coneGeometry args={[0.38, 0.85, 32]} />
        <meshStandardMaterial
          color={HighlightColor(selectedComponentId === "right_circular_cone", "#8B5CF6")}
          roughness={0.25}
          metalness={0.18}
        />
      </mesh>
      <mesh
        position={[0.62, 0.05, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectComponent("cylinder_solid");
        }}
      >
        <cylinderGeometry args={[0.38, 0.38, 0.85, 32]} />
        <meshStandardMaterial
          color={HighlightColor(selectedComponentId === "cylinder_solid", "#4169E1")}
          roughness={0.25}
          metalness={0.18}
        />
      </mesh>
      <mesh position={[0, -0.1, -0.45]}>
        <sphereGeometry args={[0.34, 28, 28]} />
        <meshStandardMaterial color="#16A36A" roughness={0.28} />
      </mesh>
    </group>
  );
}

function GearTrainAssembly({
  selectedComponentId,
  visibleLayerIds,
  isPlaying,
  speedMultiplier,
  onSelectComponent,
}: Omit<SceneProps, "experience" | "showPins" | "resetCounter">) {
  const pinionRef = useRef<Group>(null);
  const drivenRef = useRef<Group>(null);
  const visible = visibleLayerIds.includes("geartrain");

  useFrame((_, delta) => {
    if (!isPlaying) return;
    const step = delta * 1.15 * speedMultiplier;
    if (pinionRef.current) pinionRef.current.rotation.z -= step * 2;
    if (drivenRef.current) drivenRef.current.rotation.z += step;
  });

  if (!visible) return null;

  return (
    <group>
      {/* Driving 12-tooth Pinion */}
      <group
        ref={pinionRef}
        position={[-0.44, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectComponent("driving_pinion");
        }}
      >
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.32, 0.32, 0.16, 12]} />
          <meshStandardMaterial
            color={HighlightColor(selectedComponentId === "driving_pinion", "#4169E1")}
            metalness={0.68}
            roughness={0.25}
          />
        </mesh>
        {Array.from({ length: 12 }).map((_, i) => {
          const angle = (i / 12) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(angle) * 0.35, Math.sin(angle) * 0.35, 0]}
              rotation={[0, 0, angle]}
            >
              <boxGeometry args={[0.1, 0.06, 0.14]} />
              <meshStandardMaterial color="#93C5FD" metalness={0.7} roughness={0.2} />
            </mesh>
          );
        })}
      </group>

      {/* Driven 24-tooth Spur Gear */}
      <group
        ref={drivenRef}
        position={[0.48, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectComponent("driven_spur_gear");
        }}
      >
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.56, 0.56, 0.16, 24]} />
          <meshStandardMaterial
            color={HighlightColor(selectedComponentId === "driven_spur_gear", "#8B5CF6")}
            metalness={0.65}
            roughness={0.25}
          />
        </mesh>
        {Array.from({ length: 24 }).map((_, i) => {
          const angle = (i / 24) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(angle) * 0.59, Math.sin(angle) * 0.59, 0]}
              rotation={[0, 0, angle]}
            >
              <boxGeometry args={[0.11, 0.055, 0.14]} />
              <meshStandardMaterial color="#DDD6FE" metalness={0.7} roughness={0.2} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

function InteractiveScene(props: SceneProps) {
  const { experience, showPins, selectedComponentId, onSelectComponent, resetCounter } = props;

  const renderModel = () => {
    switch (experience.slug) {
      case "human-heart-cutaway":
        return <HumanHeartAssembly {...props} />;
      case "eukaryotic-cell-compare":
        return <EukaryoticCellAssembly {...props} />;
      case "electric-motor-cutaway":
        return <ElectricMotorAssembly {...props} />;
      case "mensuration-solids-3d":
        return <MensurationSolidsAssembly {...props} />;
      case "gear-train-assembly":
        return <GearTrainAssembly {...props} />;
      default:
        return <MensurationSolidsAssembly {...props} />;
    }
  };

  return (
    <>
      <ambientLight intensity={0.65} />
      <directionalLight position={[4, 6, 5]} intensity={1.3} color="#FFFFFF" />
      <pointLight position={[-3, -2, -3]} intensity={0.9} color="#8B5CF6" />
      <pointLight position={[3, 2, -2]} intensity={0.75} color="#4169E1" />
      <gridHelper args={[6, 16, "#334155", "#1E293B"]} position={[0, -0.82, 0]} />

      {renderModel()}

      {showPins &&
        experience.components.map((comp) => {
          const active = comp.componentId === selectedComponentId;
          return (
            <Html
              key={comp.componentId}
              position={[comp.pinOffset[0] * 2.2, comp.pinOffset[1] * 2.2 + 0.12, comp.pinOffset[2] * 2.2]}
              center
              distanceFactor={6}
            >
              <button
                type="button"
                onClick={() => onSelectComponent(comp.componentId)}
                style={{
                  background: active ? "#4169E1" : "rgba(14, 17, 26, 0.86)",
                  color: "#FFFFFF",
                  border: active ? "1.5px solid #A78BFA" : "1px solid rgba(255,255,255,0.28)",
                  borderRadius: 999,
                  padding: "4px 10px",
                  fontSize: 11,
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                  cursor: "pointer",
                  boxShadow: "0 4px 14px rgba(0,0,0,0.4)",
                }}
              >
                {comp.title}
              </button>
            </Html>
          );
        })}

      <CameraController preset={experience.defaultCameraPreset} resetCounter={resetCounter} />
    </>
  );
}

export interface ExperiencePlayer3DProps {
  lesson: LessonDetailResponse;
  experience: ExperienceDetailResponse;
  language: LanguageCode;
  qualityTier: QualityTier;
  isSavingProgress: boolean;
  progressBanner: string | null;
  apiClient?: SimexApiClient;
  isAuthenticated?: boolean;
  onRequestAuth?: () => void;
  onQualityChange: (tier: QualityTier) => void;
  onSaveProgress: (payload: {
    status: "IN_PROGRESS" | "COMPLETED";
    percentComplete: number;
    timeSpentDeltaSeconds: number;
    lastPositionState: LessonProgressState;
  }) => Promise<void> | void;
  onClose?: () => void;
}

export function ExperiencePlayer3D({
  lesson,
  experience,
  language,
  qualityTier,
  isSavingProgress,
  progressBanner,
  apiClient,
  isAuthenticated = false,
  onRequestAuth,
  onQualityChange,
  onSaveProgress,
  onClose,
}: ExperiencePlayer3DProps) {
  const copy = SIMEX_SPRINT4_COPY[language];
  const arCopy = SIMEX_SPRINT7_8_COPY[language];
  const savedState = lesson.progress?.lastPositionState ?? null;
  const [showArHandoff, setShowArHandoff] = useState(false);

  const [mounted, setMounted] = useState(false);
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(
    savedState?.selectedComponentId ?? experience.components[0]?.componentId ?? null
  );
  const [visibleLayerIds, setVisibleLayerIds] = useState<string[]>(
    savedState?.visibleLayerIds && savedState.visibleLayerIds.length > 0
      ? savedState.visibleLayerIds
      : experience.layers.filter((l) => l.defaultVisible).map((l) => l.layerId)
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(savedState?.animationPlaying ?? true);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [showPins, setShowPins] = useState<boolean>(true);
  const [resetCounter, setResetCounter] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<"explain" | "experiment" | "quiz" | "ai">("explain");
  const [percentComplete, setPercentComplete] = useState<number>(lesson.progress?.percentComplete ?? 25);
  const [exploredSet, setExploredSet] = useState<Record<string, boolean>>({});
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [heartBpm, setHeartBpm] = useState<number>(72);
  const [resistors, setResistors] = useState<number>(12);
  const [voltage, setVoltage] = useState<number>(6);
  const sessionStartRef = useRef<number>(Date.now());

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setSelectedComponentId(
      lesson.progress?.lastPositionState?.selectedComponentId ?? experience.components[0]?.componentId ?? null
    );
    setVisibleLayerIds(
      lesson.progress?.lastPositionState?.visibleLayerIds &&
        lesson.progress.lastPositionState.visibleLayerIds.length > 0
        ? lesson.progress.lastPositionState.visibleLayerIds
        : experience.layers.filter((l) => l.defaultVisible).map((l) => l.layerId)
    );
    setPercentComplete(lesson.progress?.percentComplete ?? 25);
    setQuizAnswer(null);
    sessionStartRef.current = Date.now();
  }, [experience.slug, experience.components, experience.layers, lesson.id, lesson.progress]);

  const selectedComponent = useMemo(
    () => experience.components.find((c) => c.componentId === selectedComponentId) ?? experience.components[0] ?? null,
    [experience.components, selectedComponentId]
  );

  const handleSelectComponent = (componentId: string) => {
    setSelectedComponentId(componentId);
    const nextExplored = { ...exploredSet, [componentId]: true };
    setExploredSet(nextExplored);
    const ratio = Math.min(
      90,
      Math.round((Object.keys(nextExplored).length / Math.max(1, experience.components.length)) * 85)
    );
    setPercentComplete((prev) => Math.max(prev, ratio));
  };

  const toggleLayer = (layerId: string) => {
    setVisibleLayerIds((prev) =>
      prev.includes(layerId) ? prev.filter((id) => id !== layerId) : [...prev, layerId]
    );
  };

  const triggerSave = (overridePercent?: number, status: "IN_PROGRESS" | "COMPLETED" = "IN_PROGRESS") => {
    const elapsedSec = Math.max(5, Math.min(1800, Math.round((Date.now() - sessionStartRef.current) / 1000)));
    sessionStartRef.current = Date.now();
    const nextPct = overridePercent ?? percentComplete;
    setPercentComplete(nextPct);
    void onSaveProgress({
      status: nextPct >= 100 ? "COMPLETED" : status,
      percentComplete: nextPct,
      timeSpentDeltaSeconds: elapsedSec,
      lastPositionState: {
        activeStep: activeTab === "explain" ? 1 : activeTab === "experiment" ? 2 : 3,
        selectedComponentId,
        visibleLayerIds,
        animationPlaying: isPlaying,
      },
    });
  };

  const webglFallback = (
    <div
      style={{
        height: 440,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        textAlign: "center",
        color: SIMEX_COLORS_DARK.textPrimary,
      }}
    >
      <SimexIcon name="cube" size={44} color="#8B5CF6" />
      <h3 style={{ margin: "12px 0 6px" }}>{experience.title}</h3>
      <p style={{ margin: 0, maxWidth: 420, fontSize: 13, color: SIMEX_COLORS_DARK.textSecondary }}>
        {experience.description}
      </p>
      <div style={{ marginTop: 12, fontSize: 12, color: "#93C5FD" }}>
        {selectedComponent ? `${selectedComponent.title}: ${selectedComponent.summary}` : ""}
      </div>
    </div>
  );

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {/* Top W03 Split-Pane Workspace Header */}
      <div
        className="simex-card"
        style={{
          padding: "14px 18px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "grid", gap: 3 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span
              style={{
                background: "#EEF2FF",
                color: SIMEX_COLORS_LIGHT.brandPrimaryDark,
                padding: "3px 10px",
                borderRadius: 999,
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              {lesson.courseTitle}
            </span>
            <span style={{ fontSize: 12, color: SIMEX_COLORS_LIGHT.textSecondary }}>{lesson.chapterTitle}</span>
          </div>
          <h2 style={{ margin: 0, fontSize: 20, fontFamily: "var(--font-display)" }}>{lesson.title}</h2>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <label style={{ fontSize: 12, color: SIMEX_COLORS_LIGHT.textSecondary, display: "flex", alignItems: "center", gap: 6 }}>
            <span>3D LOD:</span>
            <select
              value={qualityTier}
              onChange={(e) => onQualityChange(e.target.value as QualityTier)}
              style={{
                padding: "6px 10px",
                borderRadius: 8,
                border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
                background: "#FFFFFF",
                fontWeight: 600,
                fontSize: 12,
              }}
            >
              <option value="LOW">LOW (Draco Lite)</option>
              <option value="MEDIUM">MEDIUM (Balanced)</option>
              <option value="HIGH">HIGH (Studio)</option>
            </select>
          </label>

          <button
            type="button"
            disabled={isSavingProgress}
            onClick={() => triggerSave()}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 14px",
              borderRadius: 10,
              border: "none",
              background: SIMEX_COLORS_LIGHT.brandPrimary,
              color: "#FFFFFF",
              fontWeight: 600,
              cursor: isSavingProgress ? "wait" : "pointer",
              boxShadow: SIMEX_SHADOWS.glowBlue,
            }}
          >
            <SimexIcon name="check" size={15} color="#FFFFFF" />
            <span>{copy.saveProgress}</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: "8px 12px",
                borderRadius: 10,
                border: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`,
                background: "#FFFFFF",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              ← {copy.navHome}
            </button>
          )}
        </div>
      </div>

      {progressBanner && (
        <div
          style={{
            padding: "9px 14px",
            borderRadius: 10,
            background: "#ECFDF5",
            border: "1px solid #A7F3D0",
            color: SIMEX_COLORS_LIGHT.semanticSuccess,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {progressBanner}
        </div>
      )}

      {/* Main Split-Pane: Left/Center Dark 3D Stage + Right Contextual Inspector */}
      <div
        className="simex-split-player"
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.55fr) minmax(320px, 1fr)",
          gap: 16,
          alignItems: "start",
        }}
      >
        {/* 3D Interactive Stage */}
        <div
          className="simex-dark-stage"
          style={{
            borderRadius: 18,
            border: `1px solid ${SIMEX_COLORS_DARK.borderSubtle}`,
            overflow: "hidden",
            boxShadow: SIMEX_SHADOWS.glowViolet,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Stage Top Meta Bar */}
          <div
            style={{
              padding: "10px 14px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 8,
              borderBottom: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span
                style={{
                  background: "rgba(139, 92, 246, 0.25)",
                  border: "1px solid rgba(167, 139, 250, 0.4)",
                  color: "#DDD6FE",
                  padding: "3px 9px",
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <SimexIcon name="cube" size={13} color="#DDD6FE" />
                Web 3D · v{experience.currentVersion}
              </span>
              {experience.defaultTierAsset && (
                <span style={{ fontSize: 11, color: SIMEX_COLORS_DARK.textSecondary }}>
                  {experience.defaultTierAsset.compression} ·{" "}
                  {(experience.defaultTierAsset.byteSize / 1000000).toFixed(2)} MB
                </span>
              )}
            </div>

            {lesson.supportsAr && (
              <button
                type="button"
                onClick={() => setShowArHandoff((prev) => !prev)}
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#DBEAFE",
                  background: "rgba(65, 105, 225, 0.25)",
                  border: "1px solid rgba(147, 197, 253, 0.4)",
                  borderRadius: 999,
                  padding: "4px 10px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <SimexIcon name="ar" size={14} color="#93C5FD" />
                <span>{arCopy.viewInArButton}</span>
              </button>
            )}
          </div>

          {showArHandoff && lesson.supportsAr && (
            <div
              style={{
                padding: "12px 14px",
                background: "rgba(30, 41, 59, 0.94)",
                borderBottom: "1px solid rgba(147, 197, 253, 0.25)",
                color: "#F1F5F9",
                fontSize: 12,
                display: "grid",
                gap: 6,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>{arCopy.webHandoffTitle}</strong>
                <button
                  type="button"
                  onClick={() => setShowArHandoff(false)}
                  style={{ border: "none", background: "transparent", color: "#93C5FD", cursor: "pointer", fontWeight: 700 }}
                >
                  ✕
                </button>
              </div>
              <div style={{ color: "#CBD5E1", lineHeight: 1.45 }}>{arCopy.webHandoffBody}</div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", fontSize: 11, color: "#93C5FD" }}>
                <span>Scale: {experience.arPlacementConfig?.physicalScaleMeters ?? 0.18}m</span>
                <span>Surface: {(experience.arPlacementConfig?.supportedSurfaces ?? ["HORIZONTAL"]).join(", ")}</span>
                <span>{arCopy.arPrivacyBadge}</span>
              </div>
            </div>
          )}

          {/* Real R3F / Three.js Viewport */}
          <div style={{ position: "relative", height: 440, width: "100%" }}>
            {mounted ? (
              <WebGlErrorBoundary fallback={webglFallback}>
                <Canvas
                  shadows
                  camera={{
                    position: [
                      experience.defaultCameraPreset.position[0] * 3.1,
                      experience.defaultCameraPreset.position[1] * 3.1 + 0.35,
                      experience.defaultCameraPreset.position[2] * 3.1,
                    ],
                    fov: experience.defaultCameraPreset.fovDeg,
                  }}
                >
                  <InteractiveScene
                    experience={experience}
                    selectedComponentId={selectedComponentId}
                    visibleLayerIds={visibleLayerIds}
                    isPlaying={isPlaying}
                    speedMultiplier={speedMultiplier}
                    showPins={showPins}
                    resetCounter={resetCounter}
                    onSelectComponent={handleSelectComponent}
                  />
                </Canvas>
              </WebGlErrorBoundary>
            ) : (
              webglFallback
            )}

            {/* Floating Component Callout Pill over canvas bottom-left */}
            {selectedComponent && (
              <div
                style={{
                  position: "absolute",
                  left: 14,
                  bottom: 14,
                  right: 14,
                  maxWidth: 440,
                  background: "rgba(14, 17, 26, 0.88)",
                  backdropFilter: "blur(8px)",
                  border: "1px solid rgba(167, 139, 250, 0.38)",
                  borderRadius: 12,
                  padding: "10px 12px",
                  color: "#F4F6FB",
                  pointerEvents: "none",
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, color: "#A78BFA", textTransform: "uppercase" }}>
                  Selected 3D Component
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>{selectedComponent.title}</div>
                <div style={{ fontSize: 12, color: "#CBD5E1", lineHeight: 1.45, marginTop: 2 }}>
                  {selectedComponent.summary}
                </div>
              </div>
            )}
          </div>

          {/* Stage Control Dock */}
          <div
            style={{
              padding: "10px 14px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 8,
              background: "rgba(22, 27, 40, 0.92)",
              borderTop: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "7px 12px",
                  borderRadius: 8,
                  border: "1px solid rgba(255,255,255,0.18)",
                  background: isPlaying ? "#4169E1" : "#1F2638",
                  color: "#FFFFFF",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <SimexIcon name={isPlaying ? "pause" : "play"} size={13} color="#FFFFFF" />
                <span>{isPlaying ? copy.pauseAnimation : copy.playAnimation}</span>
              </button>

              {[0.5, 1, 1.5].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setSpeedMultiplier(spd)}
                  style={{
                    padding: "6px 9px",
                    borderRadius: 8,
                    border: "1px solid rgba(255,255,255,0.14)",
                    background: speedMultiplier === spd ? "#8B5CF6" : "#1F2638",
                    color: "#F4F6FB",
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button
                type="button"
                onClick={() => setShowPins((p) => !p)}
                style={{
                  padding: "7px 10px",
                  borderRadius: 8,
                  border: "1px solid rgba(255,255,255,0.16)",
                  background: showPins ? "#1E293B" : "#0F172A",
                  color: "#CBD5E1",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {showPins ? "Pins On" : "Pins Off"}
              </button>

              <button
                type="button"
                onClick={() => setResetCounter((c) => c + 1)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  padding: "7px 10px",
                  borderRadius: 8,
                  border: "1px solid rgba(255,255,255,0.16)",
                  background: "#1F2638",
                  color: "#F4F6FB",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <SimexIcon name="reset" size={13} color="#F4F6FB" />
                <span>{copy.resetView}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Inspector Panel (Figma W03 Inspector) */}
        <aside className="simex-card" style={{ padding: 18, display: "grid", gap: 16 }}>
          {/* Progress Meter */}
          <div style={{ display: "grid", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700 }}>
              <span style={{ color: SIMEX_COLORS_LIGHT.textSecondary }}>Lesson Mastery Progress</span>
              <span style={{ color: SIMEX_COLORS_LIGHT.brandPrimaryDark }}>{percentComplete}%</span>
            </div>
            <div style={{ height: 8, borderRadius: 999, background: "#E5E8F0", overflow: "hidden" }}>
              <div
                style={{
                  height: "100%",
                  width: `${percentComplete}%`,
                  borderRadius: 999,
                  background: `linear-gradient(90deg, ${SIMEX_COLORS_LIGHT.brandPrimary}, ${SIMEX_COLORS_LIGHT.brandAccent})`,
                  transition: "width 0.25s ease",
                }}
              />
            </div>
          </div>

          {/* Synchronized WCAG Component Outline */}
          <div style={{ display: "grid", gap: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
              <SimexIcon name="cube" size={15} color={SIMEX_COLORS_LIGHT.brandPrimary} />
              <span>{copy.componentOutlineTitle}</span>
            </div>
            <div style={{ display: "grid", gap: 6 }}>
              {experience.components.map((comp) => {
                const active = comp.componentId === selectedComponentId;
                return (
                  <button
                    key={comp.componentId}
                    type="button"
                    onClick={() => handleSelectComponent(comp.componentId)}
                    style={{
                      textAlign: "left",
                      padding: "9px 11px",
                      borderRadius: 10,
                      border: `1px solid ${active ? SIMEX_COLORS_LIGHT.brandPrimary : SIMEX_COLORS_LIGHT.borderSubtle}`,
                      background: active ? "#EEF2FF" : "#FFFFFF",
                      color: SIMEX_COLORS_LIGHT.textPrimary,
                      fontWeight: active ? 700 : 500,
                      fontSize: 13,
                      cursor: "pointer",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span>{comp.title}</span>
                    {active && <SimexIcon name="chevron" size={14} color={SIMEX_COLORS_LIGHT.brandPrimary} />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Layer Visibility Controls */}
          <div style={{ display: "grid", gap: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
              <SimexIcon name="layers" size={15} color={SIMEX_COLORS_LIGHT.brandAccent} />
              <span>{copy.layersTitle}</span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {experience.layers.map((layer) => {
                const checked = visibleLayerIds.includes(layer.layerId);
                return (
                  <label
                    key={layer.layerId}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "6px 10px",
                      borderRadius: 999,
                      border: `1px solid ${checked ? "#C4B5FD" : SIMEX_COLORS_LIGHT.borderSubtle}`,
                      background: checked ? "#F5F3FF" : "#FFFFFF",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleLayer(layer.layerId)}
                    />
                    <span>{layer.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Explain / Experiment / Quiz / AI Context Tabs */}
          <div style={{ display: "grid", gap: 10, borderTop: `1px solid ${SIMEX_COLORS_LIGHT.borderSubtle}`, paddingTop: 12 }}>
            <div style={{ display: "flex", gap: 6 }}>
              {(
                [
                  { id: "explain", label: copy.tabExplain },
                  { id: "experiment", label: copy.tabExperiment },
                  { id: "quiz", label: copy.tabQuiz },
                  ...(apiClient ? [{ id: "ai" as const, label: copy.navAiTutor }] : []),
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    flex: 1,
                    padding: "8px 10px",
                    borderRadius: 9,
                    border: `1px solid ${activeTab === tab.id ? SIMEX_COLORS_LIGHT.brandPrimary : SIMEX_COLORS_LIGHT.borderSubtle}`,
                    background: activeTab === tab.id ? SIMEX_COLORS_LIGHT.brandPrimary : "#FFFFFF",
                    color: activeTab === tab.id ? "#FFFFFF" : SIMEX_COLORS_LIGHT.textPrimary,
                    fontWeight: 600,
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === "explain" && (
              <div style={{ display: "grid", gap: 8, fontSize: 13 }}>
                {lesson.keyTakeaways.map((point, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: "8px 10px",
                      borderRadius: 9,
                      background: SIMEX_COLORS_LIGHT.bgSurfaceElevated,
                      lineHeight: 1.45,
                    }}
                  >
                    {point}
                  </div>
                ))}
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {lesson.curriculumCodes.map((code) => (
                    <span
                      key={code}
                      style={{
                        fontSize: 11,
                        padding: "3px 8px",
                        borderRadius: 999,
                        background: "#F1F3F9",
                        color: SIMEX_COLORS_LIGHT.textSecondary,
                        fontWeight: 600,
                      }}
                    >
                      {code}
                    </span>
                  ))}
                </div>
                {apiClient && selectedComponent && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("ai")}
                    style={{
                      padding: "8px 12px",
                      borderRadius: 9,
                      border: "none",
                      background: `linear-gradient(90deg, ${SIMEX_COLORS_LIGHT.brandPrimary}, ${SIMEX_COLORS_LIGHT.brandAccent})`,
                      color: "#FFFFFF",
                      fontWeight: 700,
                      fontSize: 12,
                      cursor: "pointer",
                    }}
                  >
                    Ask AI about {selectedComponent.title} →
                  </button>
                )}
              </div>
            )}

            {activeTab === "ai" && apiClient && (
              <AiTutorPanel
                client={apiClient}
                language={language}
                isAuthenticated={isAuthenticated}
                experienceSlug={experience.slug}
                experienceTitle={experience.title}
                selectedComponentId={selectedComponent?.componentId ?? null}
                selectedComponentTitle={selectedComponent?.title ?? null}
                experimentState={
                  experience.slug === "human-heart-cutaway"
                    ? {
                        simulationSlug: "cardiac-output-preview",
                        inputs: { heartRateBpm: heartBpm, strokeVolMl: 70 },
                        computedOutputs: { cardiacOutputLpm: Number(((heartBpm * 70) / 1000).toFixed(2)) },
                      }
                    : {
                        simulationSlug: "dc-ohms-law-preview",
                        inputs: { voltageV: voltage, resistanceOhm: resistors },
                        computedOutputs: {
                          currentA: Number((voltage / resistors).toFixed(2)),
                          powerW: Number(((voltage * voltage) / resistors).toFixed(2)),
                        },
                      }
                }
                compact
                onRequestAuth={onRequestAuth}
              />
            )}

            {activeTab === "experiment" && (
              <div style={{ display: "grid", gap: 10, fontSize: 13 }}>
                {experience.slug === "human-heart-cutaway" ? (
                  <>
                    <div style={{ fontWeight: 700 }}>Cardiac Output Calculator (Stroke Vol = 70 mL)</div>
                    <label style={{ display: "grid", gap: 4 }}>
                      <span>Heart Rate: {heartBpm} BPM</span>
                      <input
                        type="range"
                        min={50}
                        max={160}
                        value={heartBpm}
                        onChange={(e) => setHeartBpm(Number(e.target.value))}
                      />
                    </label>
                    <div style={{ padding: 10, borderRadius: 10, background: "#EEF2FF", fontWeight: 700 }}>
                      Cardiac Output = {((heartBpm * 70) / 1000).toFixed(2)} L/min
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ fontWeight: 700 }}>Deterministic Ohm & Power Check</div>
                    <label style={{ display: "grid", gap: 4 }}>
                      <span>Voltage V: {voltage} V | Resistance R: {resistors} Ω</span>
                      <input
                        type="range"
                        min={2}
                        max={24}
                        value={voltage}
                        onChange={(e) => setVoltage(Number(e.target.value))}
                      />
                      <input
                        type="range"
                        min={2}
                        max={30}
                        value={resistors}
                        onChange={(e) => setResistors(Number(e.target.value))}
                      />
                    </label>
                    <div style={{ padding: 10, borderRadius: 10, background: "#EEF2FF", fontWeight: 700 }}>
                      Current I = {(voltage / resistors).toFixed(2)} A · Power P = {((voltage * voltage) / resistors).toFixed(2)} W
                    </div>
                  </>
                )}
              </div>
            )}

            {activeTab === "quiz" && (
              apiClient ? (
                <AssessmentQuizPanel
                  client={apiClient}
                  language={language}
                  isAuthenticated={isAuthenticated}
                  lessonSlug={lesson.slug}
                  experienceSlug={experience.slug}
                  onRequestAuth={onRequestAuth}
                  onCompleted={(res) => {
                    if (res.passed) {
                      setPercentComplete(100);
                    }
                  }}
                />
              ) : (
                <div style={{ display: "grid", gap: 8, fontSize: 13 }}>
                  <div style={{ fontWeight: 700 }}>
                    Quick Concept Check: {selectedComponent?.title ?? experience.title}
                  </div>
                  <div style={{ color: SIMEX_COLORS_LIGHT.textSecondary }}>
                    {experience.slug === "human-heart-cutaway"
                      ? "Which chamber receives oxygenated blood and pumps it at high pressure into the Aortic Arch?"
                      : `Which statement best describes ${selectedComponent?.title ?? "this 3D assembly"}?`}
                  </div>
                  {[
                    selectedComponent?.summary ?? "Core functional component highlighted in the 3D scene.",
                    "Only serves as passive outer protective insulation with no active role.",
                  ].map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setQuizAnswer(idx);
                        if (idx === 0) triggerSave(100, "COMPLETED");
                      }}
                      style={{
                        textAlign: "left",
                        padding: "8px 10px",
                        borderRadius: 9,
                        border: `1px solid ${
                          quizAnswer === idx
                            ? idx === 0
                              ? SIMEX_COLORS_LIGHT.semanticSuccess
                              : SIMEX_COLORS_LIGHT.semanticError
                            : SIMEX_COLORS_LIGHT.borderSubtle
                        }`,
                        background: quizAnswer === idx ? (idx === 0 ? "#ECFDF5" : "#FEF2F2") : "#FFFFFF",
                        fontSize: 12,
                        cursor: "pointer",
                      }}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
