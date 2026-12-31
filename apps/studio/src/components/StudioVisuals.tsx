"use client";

import React from "react";

export function StudioLogoMark({ size = 36 }: { size?: number }) {
  const gradId = React.useId();
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4169E1" />
          <stop offset="55%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      <rect
        x="8"
        y="8"
        width="32"
        height="32"
        rx="9"
        transform="rotate(14 24 24)"
        fill={`url(#${gradId})`}
      />
      <ellipse
        cx="24"
        cy="24"
        rx="18"
        ry="7"
        transform="rotate(-28 24 24)"
        stroke="#C4B5FD"
        strokeWidth="1.6"
        strokeOpacity="0.9"
      />
      <ellipse
        cx="24"
        cy="24"
        rx="18"
        ry="7"
        transform="rotate(32 24 24)"
        stroke="#93C5FD"
        strokeWidth="1.4"
        strokeOpacity="0.72"
      />
      <path
        d="M24 14.5L26.5 21.5L33.5 24L26.5 26.5L24 33.5L21.5 26.5L14.5 24L21.5 21.5L24 14.5Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export type StudioIconName =
  | "dashboard"
  | "translate"
  | "cube"
  | "flask"
  | "shield"
  | "search"
  | "book"
  | "database"
  | "clock"
  | "check"
  | "lock"
  | "logout"
  | "sparkles"
  | "arrowRight";

export function StudioIcon({
  name,
  size = 18,
  color = "currentColor",
}: {
  name: StudioIconName;
  size?: number;
  color?: string;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color,
    strokeWidth: 1.85,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (name) {
    case "dashboard":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="8" rx="1.8" />
          <rect x="14" y="3" width="7" height="5" rx="1.8" />
          <rect x="14" y="12" width="7" height="9" rx="1.8" />
          <rect x="3" y="15" width="7" height="6" rx="1.8" />
        </svg>
      );
    case "translate":
      return (
        <svg {...common}>
          <path d="M5 8h8" />
          <path d="M9 5v3" />
          <path d="M6 16c2.5-1.5 4.2-4 5-8" />
          <path d="M7 11c1.3 1.7 2.8 3.2 4.5 4.2" />
          <path d="M13 19l4-9 4 9" />
          <path d="M14.6 15.8h4.8" />
        </svg>
      );
    case "cube":
      return (
        <svg {...common}>
          <path d="M12 2.8L20 7.4v9.2L12 21.2 4 16.6V7.4L12 2.8z" />
          <path d="M12 21.2V12" />
          <path d="M20 7.4L12 12 4 7.4" />
        </svg>
      );
    case "flask":
      return (
        <svg {...common}>
          <path d="M9 3h6" />
          <path d="M10 3v6.2L5.1 18a2 2 0 0 0 1.7 3h10.4a2 2 0 0 0 1.7-3L14 9.2V3" />
          <path d="M7.8 14.5h8.4" />
        </svg>
      );
    case "shield":
      return (
        <svg {...common}>
          <path d="M12 3l7.5 3v5.4c0 4.8-3.1 8.8-7.5 9.6-4.4-.8-7.5-4.8-7.5-9.6V6L12 3z" />
          <path d="M9 12.2l2.1 2.1L15.4 10" />
        </svg>
      );
    case "search":
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.8-3.8" />
        </svg>
      );
    case "book":
      return (
        <svg {...common}>
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16z" />
          <path d="M8 7h8" />
          <path d="M8 11h6" />
        </svg>
      );
    case "database":
      return (
        <svg {...common}>
          <ellipse cx="12" cy="5.5" rx="7.5" ry="2.8" />
          <path d="M4.5 5.5v13c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8v-13" />
          <path d="M4.5 12c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8" />
        </svg>
      );
    case "clock":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.2 2" />
        </svg>
      );
    case "check":
      return (
        <svg {...common}>
          <path d="M20 6L9 17l-5-5" />
        </svg>
      );
    case "lock":
      return (
        <svg {...common}>
          <rect x="4.5" y="10.5" width="15" height="10" rx="2" />
          <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
        </svg>
      );
    case "logout":
      return (
        <svg {...common}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="M16 17l5-5-5-5" />
          <path d="M21 12H9" />
        </svg>
      );
    case "sparkles":
      return (
        <svg {...common}>
          <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
          <path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z" />
        </svg>
      );
    case "arrowRight":
      return (
        <svg {...common}>
          <path d="M5 12h14" />
          <path d="M13 6l6 6-6 6" />
        </svg>
      );
  }
}

export function StudioBlueprintArt({
  activeComponentId,
}: {
  activeComponentId?: string | null;
}) {
  const glowId = React.useId();
  return (
    <div
      style={{
        borderRadius: 16,
        background:
          "radial-gradient(circle at 50% 45%, rgba(99, 102, 241, 0.24), rgba(11, 14, 23, 0.92) 72%)",
        border: "1px solid rgba(139, 92, 246, 0.28)",
        padding: 16,
        display: "grid",
        placeItems: "center",
        minHeight: 190,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <svg width="100%" height="170" viewBox="0 0 280 170" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#4169E1" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Subtle calibration grid */}
        {[35, 70, 105, 140].map((y) => (
          <line key={y} x1="16" y1={y} x2="264" y2={y} stroke="#2A3550" strokeWidth="0.6" strokeDasharray="3 5" />
        ))}
        {[60, 110, 160, 210].map((x) => (
          <line key={x} x1={x} y1="12" x2={x} y2="158" stroke="#2A3550" strokeWidth="0.6" strokeDasharray="3 5" />
        ))}
        <circle cx="140" cy="88" r="64" fill={`url(#${glowId})`} />

        {/* Stylized cutaway anatomical heart wireframe */}
        <path
          d="M126 52C122 30 144 22 154 38C159 46 158 55 154 62"
          stroke="#93C5FD"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M114 68C96 66 86 84 94 106C101 125 123 142 140 150C157 142 179 125 186 106C194 84 182 64 162 66C151 67 145 73 140 80C134 72 125 69 114 68Z"
          fill="rgba(225, 29, 72, 0.24)"
          stroke="#FB7185"
          strokeWidth="2.2"
        />
        <path d="M140 80C138 102 140 128 140 150" stroke="#FCA5A5" strokeWidth="1.5" strokeDasharray="4 3" />
        <path d="M98 96C122 92 158 92 182 98" stroke="#A78BFA" strokeWidth="1.4" strokeDasharray="3 3" />

        {/* Canonical Mesh Pins */}
        <circle
          cx="148"
          cy="34"
          r={activeComponentId === "aorta" ? 7 : 5}
          fill={activeComponentId === "aorta" ? "#FFFFFF" : "#38BDF8"}
          stroke="#4169E1"
          strokeWidth="2"
        />
        <circle
          cx="159"
          cy="115"
          r={activeComponentId === "left_ventricle" ? 7 : 5}
          fill={activeComponentId === "left_ventricle" ? "#FFFFFF" : "#F43F5E"}
          stroke="#8B5CF6"
          strokeWidth="2"
        />
        <circle
          cx="118"
          cy="112"
          r={activeComponentId === "right_ventricle" ? 7 : 5}
          fill={activeComponentId === "right_ventricle" ? "#FFFFFF" : "#60A5FA"}
          stroke="#4169E1"
          strokeWidth="2"
        />
        <text x="164" y="37" fill="#BAE6FD" fontSize="9.5" fontFamily="monospace">
          mesh_aorta
        </text>
        <text x="168" y="119" fill="#FECDD3" fontSize="9.5" fontFamily="monospace">
          mesh_ventricle_L
        </text>
        <text x="26" y="115" fill="#93C5FD" fontSize="9.5" fontFamily="monospace">
          mesh_ventricle_R
        </text>
      </svg>
      <div
        style={{
          position: "absolute",
          bottom: 8,
          right: 12,
          fontSize: 10,
          fontWeight: 700,
          color: "#A78BFA",
          letterSpacing: "0.06em",
        }}
      >
        GLB SCHEMA · DRACO / KTX2
      </div>
    </div>
  );
}
