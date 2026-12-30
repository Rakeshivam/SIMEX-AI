import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WebShell } from "../src/components/WebShell";

describe("@simex/web", () => {
  it("renders SIMEX AI branding and Wave 1 School/College pilot foundations", () => {
    const html = renderToStaticMarkup(<WebShell language="en" />);
    expect(html).toContain("SIMEX AI");
    expect(html).toContain("Learn anything. Experience everything.");
    expect(html).toContain("School (Classes 8-10 CBSE)");
    expect(html).toContain("College (Eng Year 1)");
  });

  it("renders Hindi localized context pill without losing structure", () => {
    const html = renderToStaticMarkup(<WebShell language="hi" />);
    expect(html).toContain("स्कूल (कक्षा 8-10)");
  });
});
