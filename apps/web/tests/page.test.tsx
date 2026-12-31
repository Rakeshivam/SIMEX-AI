import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SimexApiClient } from "@simex/api-client";
import { AiTutorPanel } from "../src/components/AiTutorPanel";
import { BillingOfflineView } from "../src/components/BillingOfflineView";
import { ProgressMasteryView } from "../src/components/ProgressMasteryView";
import { VirtualLabsWorkspace } from "../src/components/VirtualLabsWorkspace";
import { WebShell } from "../src/components/WebShell";
import { ExperiencePlayer3D } from "../src/components/ExperiencePlayer3D";
import { WAVE_1_HEART_MANIFEST_SAMPLE } from "@simex/content-schema";
import type { ExperienceDetailResponse, LessonDetailResponse } from "@simex/types";

describe("@simex/web Figma W02/W03 & Sprint 4 3D Player", () => {
  it("renders SIMEX AI Figma sidebar, hero spotlight, and Wave 1 catalog CTA in English", () => {
    const html = renderToStaticMarkup(<WebShell language="en" />);
    expect(html).toContain("SIMEX AI");
    expect(html).toContain("Learn anything. Experience everything.");
    expect(html).toContain("School (Classes 8-10 CBSE)");
    expect(html).toContain("College (Eng Year 1)");
    expect(html).toContain("3D Workspace");
    expect(html).toContain("Open 3D Experience");
    expect(html).toContain("Explore Wave 1 Catalog");
  });

  it("renders clean Hindi localized sidebar, hero, and catalog labels without mixed tokens", () => {
    const html = renderToStaticMarkup(<WebShell language="hi" />);
    expect(html).toContain("स्कूल (कक्षा 8-10)");
    expect(html).toContain("त्रिविमीय कार्यक्षेत्र");
    expect(html).toContain("त्रिविमीय अनुभव खोलें");
    expect(html).toContain("प्रमुख पाठ्यक्रम संग्रह");
  });

  it("renders SSR-safe Sprint 4 ExperiencePlayer3D inspector with Component Tree and Layers", () => {
    const exp: ExperienceDetailResponse = {
      id: "exp-heart",
      slug: WAVE_1_HEART_MANIFEST_SAMPLE.slug,
      title: WAVE_1_HEART_MANIFEST_SAMPLE.titleI18n.en,
      description: WAVE_1_HEART_MANIFEST_SAMPLE.descriptionI18n.en,
      primarySubject: "biology",
      recommendedContexts: ["SCHOOL"],
      supportsWeb3d: true,
      supportsMobile3d: true,
      supportsMarkerlessAr: true,
      currentVersion: 1,
      defaultTierAsset: null,
      defaultCameraPreset: WAVE_1_HEART_MANIFEST_SAMPLE.defaultCameraPreset,
      arPlacementConfig: WAVE_1_HEART_MANIFEST_SAMPLE.arPlacementConfig ?? null,
      layers: WAVE_1_HEART_MANIFEST_SAMPLE.layers.map((l) => ({
        layerId: l.layerId,
        label: l.labelI18n.en,
        nodeNames: l.nodeNames,
        defaultVisible: l.defaultVisible,
      })),
      animations: [],
      components: WAVE_1_HEART_MANIFEST_SAMPLE.components.map((c) => ({
        componentId: c.componentId,
        meshName: c.meshName,
        layerId: c.layerId,
        title: c.titleI18n.en,
        summary: c.summaryI18n.en,
        cameraTarget: c.cameraTarget,
        pinOffset: c.pinOffset,
      })),
      assetVariants: [],
    };
    const lesson: LessonDetailResponse = {
      id: "ls-heart",
      slug: "human-heart-chambers",
      courseId: "c-bio",
      courseSlug: "class-10-life-processes-anatomy",
      courseTitle: "Life Processes & Human Anatomy 3D",
      chapterTitle: "Ch 6 · Transportation in Humans",
      subjectSlug: "biology",
      subjectColorHex: "#E11D48",
      contextType: "SCHOOL",
      title: "Human Heart & Double Circulation",
      summary: "Inspect cardiac chambers",
      primaryModality: "MARKERLESS_AR",
      estimatedMinutes: 12,
      supports3d: true,
      supportsAr: true,
      supportsSimulation: false,
      experienceSlug: "human-heart-cutaway",
      simulationSlug: null,
      requiredTier: "FREE",
      curriculumCodes: ["CBSE_CLASS_10"],
      keyTakeaways: ["Left ventricle pumps oxygenated blood into aorta."],
      experience: exp,
      progress: null,
    };

    const html = renderToStaticMarkup(
      <ExperiencePlayer3D
        lesson={lesson}
        experience={exp}
        language="en"
        qualityTier="MEDIUM"
        isSavingProgress={false}
        progressBanner={null}
        onQualityChange={() => undefined}
        onSaveProgress={() => undefined}
      />
    );

    expect(html).toContain("Human Heart &amp; Double Circulation");
    expect(html).toContain("Component Tree");
    expect(html).toContain("Visible Layers");
    expect(html).toContain("Left Ventricle");
    expect(html).toContain("Save State");
    expect(html).toContain("View in Desk AR");
  });

  it("renders Sprint 5 AiTutorPanel cleanly in English and Hindi with local mock gateway notice", () => {
    const client = new SimexApiClient({ baseUrl: "http://localhost:4000/v1" });
    const enHtml = renderToStaticMarkup(
      <AiTutorPanel
        client={client}
        language="en"
        isAuthenticated={false}
        experienceSlug="human-heart-cutaway"
        selectedComponentId="left_ventricle"
        selectedComponentTitle="Left Ventricle"
      />
    );
    expect(enHtml).toContain("SIMEX AI Tutor");
    expect(enHtml).toContain("Local Mock Gateway");
    expect(enHtml).toContain("Generate Practice Quiz");
    expect(enHtml).toContain("Left Ventricle");

    const hiHtml = renderToStaticMarkup(
      <AiTutorPanel
        client={client}
        language="hi"
        isAuthenticated={false}
        experienceSlug="human-heart-cutaway"
      />
    );
    expect(hiHtml).toContain("स्मार्ट ट्यूटर");
    expect(hiHtml).toContain("अभ्यास प्रश्न बनाएं");
    expect(enHtml).toContain("Voice");
    expect(enHtml).toContain("Photo Doubt");
    expect(hiHtml).toContain("चित्र प्रश्न");
  });

  it("renders Sprint 6 ProgressMasteryView and Hindi navigation label cleanly", () => {
    const client = new SimexApiClient({ baseUrl: "http://localhost:4000/v1" });
    const progressHtml = renderToStaticMarkup(
      <ProgressMasteryView
        client={client}
        language="hi"
        isAuthenticated={false}
        onRequestAuth={() => undefined}
        onOpenExperience={() => undefined}
      />
    );
    expect(progressHtml).toContain("दक्षता और उपलब्धियाँ");
    const navHi = renderToStaticMarkup(<WebShell language="hi" />);
    expect(navHi).toContain("प्रगति और दक्षता");
  });

  it("renders Sprint 9 VirtualLabsWorkspace deterministically in English and Hindi", () => {
    const client = new SimexApiClient({ baseUrl: "http://localhost:4000/v1" });
    const enHtml = renderToStaticMarkup(
      <VirtualLabsWorkspace
        client={client}
        language="en"
        isAuthenticated={false}
        onRequestAuth={() => undefined}
      />
    );
    expect(enHtml).toContain("Deterministic Virtual Labs");
    expect(enHtml).toContain("Ohm&#x27;s Law &amp; DC Power Lab");
    expect(enHtml).toContain("Save Run &amp; Ask AI Tutor");

    const hiHtml = renderToStaticMarkup(
      <VirtualLabsWorkspace
        client={client}
        language="hi"
        isAuthenticated={false}
        onRequestAuth={() => undefined}
      />
    );
    expect(hiHtml).toContain("निर्धारित वर्चुअल प्रयोगशालाएं");
  });

  it("renders Sprint 11 BillingOfflineView in English and Hindi with dev sandbox badge", () => {
    const client = new SimexApiClient({ baseUrl: "http://localhost:4000/v1" });
    const enHtml = renderToStaticMarkup(
      <BillingOfflineView
        client={client}
        language="en"
        isAuthenticated={false}
        onRequestAuth={() => undefined}
      />
    );
    expect(enHtml).toContain("Dev Sandbox Verification");
    expect(enHtml).toContain("₹149");
    expect(enHtml).toContain("₹299");
    expect(enHtml).toContain("Checksummed Offline 3D Packs");

    const hiHtml = renderToStaticMarkup(
      <BillingOfflineView
        client={client}
        language="hi"
        isAuthenticated={false}
        onRequestAuth={() => undefined}
      />
    );
    expect(hiHtml).toContain("योजनाएं और सदस्यता अधिकार");
    const navHi = renderToStaticMarkup(<WebShell language="hi" />);
    expect(navHi).toContain("योजनाएं और ऑफ़लाइन");
  });
});
