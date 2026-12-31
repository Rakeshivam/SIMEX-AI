import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { StudioShell } from "../src/components/StudioShell";

describe("@simex/studio", () => {
  it("renders SIMEX AI Studio CMS shell with role gates, manifest, and staff session bar", () => {
    const html = renderToStaticMarkup(<StudioShell />);
    expect(html).toContain("SIMEX AI STUDIO");
    expect(html).toContain("AUTHOR");
    expect(html).toContain("REVIEWER");
    expect(html).toContain("Human Heart");
    expect(html).toContain("CBSE_CLASS_10");
    expect(html).toContain("Studio Staff Session Check");
    expect(html).toContain("Overview KPIs");
    expect(html).toContain("EN / HI Lesson Editor");
    expect(html).toContain("3D Component Binder");
    expect(html).toContain("SME Review &amp; Publish");
    expect(html).toContain("Staff Sign In");
    expect(html).toContain("CONTENT PIPELINE");
    expect(html).toContain("mesh_aorta");
    expect(html).toContain("SME Gate Active");
  });
});
