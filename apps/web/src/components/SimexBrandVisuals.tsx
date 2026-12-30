"use client";

import React from "react";

export function SimexLogoMark({ size = 34 }: { size?: number }) {
  const gradId = React.useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4169E1" />
          <stop offset="55%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      {/* Tilted spatial container prism */}
      <rect
        x="8"
        y="8"
        width="32"
        height="32"
        rx="9"
        transform="rotate(14 24 24)"
        fill={`url(#${gradId})`}
        opacity="0.96"
      />
      {/* Spatial orbital ellipses */}
      <ellipse
        cx="24"
        cy="24"
        rx="18"
        ry="7"
        transform="rotate(-28 24 24)"
        stroke="#C4B5FD"
        strokeWidth="1.6"
        strokeOpacity="0.88"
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
      {/* Core intelligence 4-point spark */}
      <path
        d="M24 14.5L26.5 21.5L33.5 24L26.5 26.5L24 33.5L21.5 26.5L14.5 24L21.5 21.5L24 14.5Z"
        fill="#FFFFFF"
      />
      <circle cx="38.5" cy="14.5" r="2.1" fill="#A78BFA" />
    </svg>
  );
}

export type SimexIconName =
  | "home"
  | "explore"
  | "cube"
  | "labs"
  | "tutor"
  | "profile"
  | "search"
  | "layers"
  | "ar"
  | "flame"
  | "target"
  | "play"
  | "pause"
  | "reset"
  | "check"
  | "book"
  | "sparkles"
  | "chevron";

export function SimexIcon({
  name,
  size = 18,
  color = "currentColor",
}: {
  name: SimexIconName;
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
    case "home":
      return (
        <svg {...common}>
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5.5 9.5V20h13V9.5" />
          <path d="M9.5 20v-6h5v6" />
        </svg>
      );
    case "explore":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <polygon points="15.6 8.4 13.8 13.8 8.4 15.6 10.2 10.2 15.6 8.4" />
        </svg>
      );
    case "cube":
      return (
        <svg {...common}>
          <path d="M12 2.5l8.5 4.9v9.2L12 21.5l-8.5-4.9V7.4L12 2.5z" />
          <path d="M12 12l8.5-4.6" />
          <path d="M12 12v9.5" />
          <path d="M12 12L3.5 7.4" />
        </svg>
      );
    case "labs":
      return (
        <svg {...common}>
          <path d="M9 3h6" />
          <path d="M10 3v5.4L4.8 17.6A2.2 2.2 0 0 0 6.7 20.5h10.6a2.2 2.2 0 0 0 1.9-2.9L14 8.4V3" />
          <path d="M7.5 14.5h9" />
        </svg>
      );
    case "tutor":
    case "sparkles":
      return (
        <svg {...common}>
          <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
          <path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" />
        </svg>
      );
    case "profile":
      return (
        <svg {...common}>
          <circle cx="12" cy="8.5" r="4" />
          <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
        </svg>
      );
    case "search":
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.8-3.8" />
        </svg>
      );
    case "layers":
      return (
        <svg {...common}>
          <path d="M12 3l9 4.5-9 4.5-9-4.5L12 3z" />
          <path d="M3 12l9 4.5 9-4.5" />
          <path d="M3 16.5L12 21l9-4.5" />
        </svg>
      );
    case "ar":
      return (
        <svg {...common}>
          <path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8" />
          <path d="M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8" />
          <path d="M4 16v2.5A1.5 1.5 0 0 0 5.5 20H8" />
          <path d="M16 20h2.5a1.5 1.5 0 0 0 1.5-1.5V16" />
          <path d="M12 7.5l4.2 2.4v4.2L12 16.5l-4.2-2.4V9.9L12 7.5z" />
        </svg>
      );
    case "flame":
      return (
        <svg {...common}>
          <path d="M12.5 3c.5 3.6-2.5 5.2-2.5 8.2a2.5 2.5 0 0 0 5 0c0-1.6-.9-2.8-1.4-4 2.8 1.5 4.9 4.3 4.9 7.3a6.5 6.5 0 1 1-13 0c0-4.2 3.2-7.8 7-11.5z" />
        </svg>
      );
    case "target":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1.5" />
        </svg>
      );
    case "play":
      return (
        <svg {...common}>
          <polygon points="7 5 19 12 7 19 7 5" />
        </svg>
      );
    case "pause":
      return (
        <svg {...common}>
          <rect x="6" y="5" width="4" height="14" rx="1" />
          <rect x="14" y="5" width="4" height="14" rx="1" />
        </svg>
      );
    case "reset":
      return (
        <svg {...common}>
          <path d="M4 11a8 8 0 1 1 2.2 5.6" />
          <path d="M4 6v5h5" />
        </svg>
      );
    case "check":
      return (
        <svg {...common}>
          <path d="M5 12.5l4.2 4.2L19 7" />
        </svg>
      );
    case "book":
      return (
        <svg {...common}>
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5V5.5z" />
          <path d="M8 7h8" />
          <path d="M8 11h6" />
        </svg>
      );
    case "chevron":
      return (
        <svg {...common}>
          <path d="M9 6l6 6-6 6" />
        </svg>
      );
  }
}

export function SimexExperienceArtwork({
  artworkKey,
  colorHex,
  compact = false,
}: {
  artworkKey: string | null | undefined;
  colorHex?: string;
  compact?: boolean;
}) {
  const height = compact ? 92 : 126;
  const accent = colorHex ?? "#4169E1";
  const key = (artworkKey ?? "").toLowerCase();

  return (
    <div
      style={{
        height,
        borderRadius: 12,
        background: `linear-gradient(135deg, #0E111A 0%, #192038 72%, ${accent}33 100%)`,
        border: "1px solid rgba(139, 92, 246, 0.25)",
        position: "relative",
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Blueprint coordinate grid */}
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 260 126"
        preserveAspectRatio="none"
        style={{ position: "absolute", inset: 0, opacity: 0.24 }}
        aria-hidden="true"
      >
        <path
          d="M0 32H260 M0 64H260 M0 96H260 M52 0V126 M104 0V126 M156 0V126 M208 0V126"
          stroke="#93C5FD"
          strokeWidth="0.7"
          strokeDasharray="3 3"
        />
      </svg>

      {key.includes("heart") ? (
        <svg width="86" height="86" viewBox="0 0 96 96" fill="none" aria-hidden="true">
          <circle cx="48" cy="48" r="36" fill="#E11D48" fillOpacity="0.16" />
          <path d="M44 26V14M52 24V12M36 30L28 19" stroke="#60A5FA" strokeWidth="4.5" strokeLinecap="round" />
          <path
            d="M48 74C33 65 25 53 25 40C25 31 32 25 40 25C44.5 25 47 28 48 31C49 28 51.5 25 56 25C64 25 71 31 71 40C71 53 63 65 48 74Z"
            fill="#DC2626"
            stroke="#FDA4AF"
            strokeWidth="2"
          />
          <path d="M48 33V71" stroke="#7F1D1D" strokeWidth="2.5" strokeDasharray="3 2" />
          <circle cx="57" cy="47" r="4.5" fill="#FDE047" />
          <circle cx="38" cy="45" r="3.5" fill="#93C5FD" />
        </svg>
      ) : key.includes("cell") || key.includes("bio") ? (
        <svg width="86" height="86" viewBox="0 0 96 96" fill="none" aria-hidden="true">
          <ellipse cx="48" cy="48" rx="34" ry="26" fill="#16A36A" fillOpacity="0.18" stroke="#4ADE80" strokeWidth="2.5" />
          <circle cx="47" cy="47" r="11" fill="#8B5CF6" fillOpacity="0.72" stroke="#DDD6FE" strokeWidth="2" />
          <ellipse cx="29" cy="43" rx="6" ry="3.2" transform="rotate(-25 29 43)" fill="#F97316" />
          <ellipse cx="66" cy="54" rx="6" ry="3.2" transform="rotate(20 66 54)" fill="#F97316" />
          <ellipse cx="62" cy="36" rx="5.5" ry="3.2" transform="rotate(-12 62 36)" fill="#22C55E" />
        </svg>
      ) : key.includes("atom") || key.includes("chem") ? (
        <svg width="86" height="86" viewBox="0 0 96 96" fill="none" aria-hidden="true">
          <ellipse cx="48" cy="48" rx="32" ry="12" transform="rotate(28 48 48)" stroke="#A78BFA" strokeWidth="2" />
          <ellipse cx="48" cy="48" rx="32" ry="12" transform="rotate(-28 48 48)" stroke="#60A5FA" strokeWidth="2" />
          <ellipse cx="48" cy="48" rx="32" ry="12" transform="rotate(90 48 48)" stroke="#818CF8" strokeWidth="1.6" />
          <circle cx="48" cy="48" r="7.5" fill="#4169E1" stroke="#E0E7FF" strokeWidth="1.8" />
          <circle cx="24" cy="35" r="3" fill="#C4B5FD" />
          <circle cx="72" cy="61" r="3" fill="#93C5FD" />
        </svg>
      ) : key.includes("gear") || key.includes("motor") || key.includes("circuit") || key.includes("ohm") ? (
        <svg width="88" height="88" viewBox="0 0 96 96" fill="none" aria-hidden="true">
          <circle cx="38" cy="50" r="18" stroke="#60A5FA" strokeWidth="3.5" strokeDasharray="5 4" />
          <circle cx="38" cy="50" r="9" fill="#4169E1" fillOpacity="0.45" stroke="#BFDBFE" strokeWidth="2" />
          <circle cx="64" cy="38" r="13" stroke="#A78BFA" strokeWidth="3.5" strokeDasharray="4 3.5" />
          <circle cx="64" cy="38" r="6" fill="#8B5CF6" fillOpacity="0.55" stroke="#EDE9FE" strokeWidth="1.6" />
          <path d="M16 74H80" stroke="#16A36A" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ) : key.includes("math") || key.includes("solid") || key.includes("cone") ? (
        <svg width="86" height="86" viewBox="0 0 96 96" fill="none" aria-hidden="true">
          <polygon points="48,16 74,64 22,64" fill="#8B5CF6" fillOpacity="0.28" stroke="#C4B5FD" strokeWidth="2" />
          <ellipse cx="48" cy="64" rx="26" ry="7.5" fill="#4169E1" fillOpacity="0.34" stroke="#93C5FD" strokeWidth="2" />
          <path d="M48 16V64M48 64H74" stroke="#FDE047" strokeWidth="1.6" strokeDasharray="3 3" />
        </svg>
      ) : (
        <svg width="86" height="86" viewBox="0 0 96 96" fill="none" aria-hidden="true">
          <circle cx="48" cy="48" r="24" stroke="#60A5FA" strokeWidth="2.2" />
          <circle cx="48" cy="48" r="12" fill="#8B5CF6" fillOpacity="0.35" stroke="#DDD6FE" strokeWidth="1.8" />
          <ellipse cx="48" cy="48" rx="34" ry="12" transform="rotate(-18 48 48)" stroke="#A78BFA" strokeWidth="1.8" />
        </svg>
      )}
    </div>
  );
}
