import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/noto-sans-devanagari/600.css";
import { SIMEX_BRAND, SIMEX_COLORS_DARK } from "@simex/ui";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: `${SIMEX_BRAND.name} Studio — Content & Curriculum CMS`,
  description: "Internal content authoring, GLB/AR mapping, bilingual EN/HI translation, and SME review CMS for SIMEX AI.",
};

export default function StudioRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          backgroundColor: SIMEX_COLORS_DARK.bgCanvas,
          color: SIMEX_COLORS_DARK.textPrimary,
          fontFamily: "var(--font-body), var(--font-indic), sans-serif",
        }}
      >
        {children}
      </body>
    </html>
  );
}
