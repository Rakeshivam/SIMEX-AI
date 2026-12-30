import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WebShell } from "../src/components/WebShell";

describe("@simex/web", () => {
  it("renders SIMEX AI branding, Wave 1 pilots, and Sprint 2+3 auth & catalog discovery", () => {
    const html = renderToStaticMarkup(<WebShell language="en" />);
    expect(html).toContain("SIMEX AI");
    expect(html).toContain("Learn anything. Experience everything.");
    expect(html).toContain("School (Classes 8-10 CBSE)");
    expect(html).toContain("College (Eng Year 1)");
    expect(html).toContain("Unified SIMEX AI Account");
    expect(html).toContain("Create Account");
    expect(html).toContain("Explore Wave 1 Catalog");
  });

  it("renders clean Hindi localized context pill, auth, and catalog headings", () => {
    const html = renderToStaticMarkup(<WebShell language="hi" />);
    expect(html).toContain("स्कूल (कक्षा 8-10)");
    expect(html).toContain("एकीकृत शिक्षण खाता");
    expect(html).toContain("प्रमुख पाठ्यक्रम संग्रह");
  });
});
