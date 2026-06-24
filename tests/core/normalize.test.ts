import { describe, it, expect } from "vitest";
import { normalizeBadgeOptions } from "../../src/core/normalize.js";
import { InputValidationError } from "../../src/core/errors.js";

describe("normalizeBadgeOptions", () => {
  it("canonical defaults", () => {
    const n = normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16 });
    expect(n.label).toBe("homelab idle");
    expect(n.currency).toBe("USD");
    expect(n.color).toBe("#1f7a3d");
    expect(n.hoursPerYear).toBe(8760);
  });

  it("currency normalized to uppercase", () => {
    const n = normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, currency: "eur" });
    expect(n.currency).toBe("EUR");
  });

  it("named color mapping", () => {
    const n = normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, color: "red" });
    expect(n.color).toBe("#b42318");
  });

  it("custom hex normalized lowercase", () => {
    const n = normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, color: "#FFA500" });
    expect(n.color).toBe("#ffa500");
  });

  it("label NFC normalization", () => {
    const n = normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, label: "\u00e9" });
    expect(n.label).toBe("\u00e9");
  });

  it("label trim and collapse", () => {
    const n = normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, label: "  hello   world " });
    expect(n.label).toBe("hello world");
  });

  it("rejects empty label", () => {
    expect(() => normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, label: "" })).toThrow(
      InputValidationError,
    );
  });

  it("rejects overlong label (33+ code points)", () => {
    expect(() =>
      normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, label: "a".repeat(33) }),
    ).toThrow(InputValidationError);
  });

  it("rejects C0 control characters", () => {
    expect(() =>
      normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, label: "bad\x00" }),
    ).toThrow(InputValidationError);
  });

  it("rejects invalid hex color", () => {
    expect(() =>
      normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, color: "#xyz123" }),
    ).toThrow(InputValidationError);
  });

  it("rejects hoursPerYear as non-finite", () => {
    expect(() =>
      normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, hoursPerYear: NaN }),
    ).toThrow(InputValidationError);
  });

  it("rejects hoursPerYear <= 0", () => {
    expect(() =>
      normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, hoursPerYear: 0 }),
    ).toThrow(InputValidationError);
  });

  it("rejects hoursPerYear > 8784", () => {
    expect(() =>
      normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, hoursPerYear: 8785 }),
    ).toThrow(InputValidationError);
  });

  it("rejects ratePerKwh > 1000", () => {
    expect(() => normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 1001 })).toThrow(
      InputValidationError,
    );
  });

  it("rejects label that is not a string", () => {
    expect(() =>
      normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, label: 123 as any }),
    ).toThrow(InputValidationError);
  });

  it("rejects color that is not a string", () => {
    expect(() =>
      normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, color: 456 as any }),
    ).toThrow(InputValidationError);
  });

  it("rejects idleWatts > 100000", () => {
    expect(() => normalizeBadgeOptions({ idleWatts: 100001, ratePerKwh: 0.16 })).toThrow(
      InputValidationError,
    );
  });

  it("rejects idleWatts as non-finite", () => {
    expect(() => normalizeBadgeOptions({ idleWatts: NaN, ratePerKwh: 0.16 })).toThrow(
      InputValidationError,
    );
  });

  it("rejects currency as non-string", () => {
    expect(() =>
      normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, currency: 123 as any }),
    ).toThrow(InputValidationError);
  });

  it("rejects label with Unicode noncharacter", () => {
    expect(() =>
      normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, label: "bad\uFDD0" }),
    ).toThrow(InputValidationError);
  });

  it("rejects label with U+FFFE noncharacter", () => {
    expect(() =>
      normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, label: "bad\uFFFE" }),
    ).toThrow(InputValidationError);
  });

  it("maps named color case-insensitively", () => {
    const n = normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, color: "Green" });
    expect(n.color).toBe("#1f7a3d");
  });

  it("collapses tab in label to single space", () => {
    const n = normalizeBadgeOptions({ idleWatts: 25, ratePerKwh: 0.16, label: "a\t\tb" });
    expect(n.label).toBe("a b");
  });

  it("accepts label with astral code point (32 total)", () => {
    const n = normalizeBadgeOptions({
      idleWatts: 25,
      ratePerKwh: 0.16,
      label: "\u{1F600}".repeat(32),
    });
    expect(n.label.length).toBeGreaterThan(0);
  });

  it("rejects label with astral code point exceeding 32", () => {
    expect(() =>
      normalizeBadgeOptions({
        idleWatts: 25,
        ratePerKwh: 0.16,
        label: "\u{1F600}".repeat(33),
      }),
    ).toThrow(InputValidationError);
  });
});
