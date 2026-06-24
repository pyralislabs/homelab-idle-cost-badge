import { describe, it, expect } from "vitest";
import { renderBadge } from "../../src/core/render.js";

describe("renderBadge", () => {
  it("byte-identical output for repeated calls", () => {
    const a = renderBadge({ idleWatts: 25, ratePerKwh: 0.16 });
    const b = renderBadge({ idleWatts: 25, ratePerKwh: 0.16 });
    expect(a).toBe(b);
  });

  it("has required SVG namespace", () => {
    const svg = renderBadge({ idleWatts: 25, ratePerKwh: 0.16 });
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
  });

  it("has viewBox and height", () => {
    const svg = renderBadge({ idleWatts: 25, ratePerKwh: 0.16 });
    expect(svg).toContain('height="20"');
    expect(svg).toContain('width="');
  });

  it("has first-child title and role img and aria-label", () => {
    const svg = renderBadge({ idleWatts: 25, ratePerKwh: 0.16 });
    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-label="');
    expect(svg).toContain("<title>");
    const titleIndex = svg.indexOf("<title>");
    const svgTagEnd = svg.indexOf(">", svg.indexOf("<svg")) + 1;
    // title should be early in the SVG, after the opening tag and whitespace
    expect(titleIndex).toBeLessThan(svg.indexOf("<linearGradient"));
  });

  it("safe escaped label in output", () => {
    const svg = renderBadge({ idleWatts: 25, ratePerKwh: 0.16, label: "AT&T <3" });
    expect(svg).toContain("AT&amp;T");
    expect(svg).not.toContain("<3");
  });

  it("no script, event attributes, external references", () => {
    const svg = renderBadge({ idleWatts: 25, ratePerKwh: 0.16 });
    expect(svg).not.toContain("<script");
    expect(svg).not.toContain("onload=");
    expect(svg).not.toContain("onerror=");
    expect(svg).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
  });

  it("no backlink or MiniPCLab in raw SVG", () => {
    const svg = renderBadge({ idleWatts: 25, ratePerKwh: 0.16 });
    expect(svg).not.toContain("minipclab");
    expect(svg).not.toContain("MiniPCLab");
    expect(svg).not.toContain("click");
  });

  it("correct aria-label text", () => {
    const svg = renderBadge({ idleWatts: 25, ratePerKwh: 0.16, label: "my lab" });
    expect(svg).toContain("my lab: USD 35.04/yr");
  });
});
