import { describe, it, expect } from "vitest";
import { renderBadge } from "../../src/core/render.js";
import { normalizeBadgeOptions } from "../../src/core/normalize.js";
import { InputValidationError } from "../../src/core/errors.js";

const HOSTILE_LABELS = [
  "<script>alert(1)</script>",
  '"><script>alert(1)</script>',
  "&quot; onload=&quot;alert(1)",
];

const HOSTILE_COLORS = [
  "url(https://attacker.example/x)",
  "javascript:alert(1)",
  "#ff0000;background:red",
];

describe("security", () => {
  for (const label of HOSTILE_LABELS) {
    it(`renders hostile label safely: ${label.slice(0, 20)}`, () => {
      const svg = renderBadge({ idleWatts: 25, ratePerKwh: 0.16, label });
      expect(svg).not.toContain("<script");
      // All text appears in <text> elements, not as attributes
      expect(svg.split("<text").length - 1).toBeGreaterThanOrEqual(1);
    });
  }

  for (const color of HOSTILE_COLORS) {
    it(`rejects hostile color: ${color.slice(0, 20)}`, () => {
      expect(() =>
        normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, color: color as any }),
      ).toThrow(InputValidationError);
    });
  }

  it("rejects label with bidi override", () => {
    expect(() =>
      normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, label: "\u202Eevil" }),
    ).toThrow(InputValidationError);
  });

  it("rejects label with zero-width space", () => {
    expect(() =>
      normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, label: "bad\u200Blabel" }),
    ).toThrow(InputValidationError);
  });

  it("rejects overlong label", () => {
    expect(() =>
      normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, label: "a".repeat(33) }),
    ).toThrow(InputValidationError);
  });

  it("rejects very long non-ASCII label", () => {
    expect(() =>
      normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, label: "\u00e9".repeat(33) }),
    ).toThrow(InputValidationError);
  });
});
