import { describe, it, expect } from "vitest";
import { formatMarkdown, formatHtml, formatJson } from "../../src/cli/format.js";

const normalized: any = {
  idleWatts: 25,
  ratePerKwh: 0.16,
  hoursPerYear: 8760,
  currency: "USD",
  label: "homelab idle",
  color: "#1f7a3d",
};

const result: any = {
  idleWatts: 25,
  ratePerKwh: 0.16,
  hoursPerYear: 8760,
  currency: "USD",
  annualEnergyKwh: 219,
  annualCost: 35.04,
  message: "USD 35.04/yr",
};

const SVG = "<svg>...</svg>";

describe("CLI format", () => {
  it("formatMarkdown with link", () => {
    const md = formatMarkdown(
      normalized,
      result,
      "https://badge.example.com",
      "https://example.com",
    );
    expect(md).toContain("![");
    expect(md).toContain("example.com");
  });

  it("formatMarkdown without link", () => {
    const md = formatMarkdown(normalized, result, "https://badge.example.com");
    expect(md).toContain("![");
    expect(md).toMatch(/^!\[.+\]\(https:/);
  });

  it("formatHtml with link", () => {
    const html = formatHtml(normalized, result, "https://badge.example.com", "https://example.com");
    expect(html).toContain("<img");
    expect(html).toContain("<a href");
  });

  it("formatHtml without link", () => {
    const html = formatHtml(normalized, result, "https://badge.example.com");
    expect(html).toContain("<img");
    expect(html).not.toContain("<a ");
  });

  it("formatJson has correct envelope", () => {
    const json = formatJson(normalized, result, SVG);
    const parsed = JSON.parse(json);
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.input.idleWatts).toBe(25);
    expect(parsed.result.message).toBe("USD 35.04/yr");
    expect(parsed.svg).toBe(SVG);
  });
});
