import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/noto-sans-devanagari/600.css";
import { SIMEX_BRAND, SIMEX_COLORS_LIGHT } from "@simex/ui";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: `${SIMEX_BRAND.name} — ${SIMEX_BRAND.tagline}`,
  description: "AI-powered interactive 3D, markerless AR, and deterministic virtual laboratory learning platform.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          backgroundColor: SIMEX_COLORS_LIGHT.bgCanvas,
          color: SIMEX_COLORS_LIGHT.textPrimary,
          fontFamily: "var(--font-body), var(--font-indic), sans-serif",
        }}
      >
        {children}
      </body>
    </html>
  );
}
