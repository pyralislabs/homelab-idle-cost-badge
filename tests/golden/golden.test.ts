import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { renderBadge } from "../../src/core/render.js";

function readFixture(name: string): string {
  return readFileSync(new URL(`${name}.svg`, import.meta.url), "utf-8");
}

describe("golden SVGs", () => {
  it("default-usd.svg", () => {
    const svg = renderBadge({ idleWatts: 25, ratePerKwh: 0.16 });
    expect(svg).toBe(readFixture("default-usd"));
  });

  it("escaped-label.svg", () => {
    const svg = renderBadge({ idleWatts: 25, ratePerKwh: 0.16, label: "AT&T <3" });
    expect(svg).toBe(readFixture("escaped-label"));
  });

  it("free-power.svg", () => {
    const svg = renderBadge({ idleWatts: 100, ratePerKwh: 0 });
    expect(svg).toBe(readFixture("free-power"));
  });

  it("unicode-label.svg", () => {
    const svg = renderBadge({ idleWatts: 25, ratePerKwh: 0.16, label: "caf\u00e9" });
    expect(svg).toBe(readFixture("unicode-label"));
  });
});
