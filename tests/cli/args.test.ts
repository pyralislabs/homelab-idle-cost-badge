import { describe, it, expect } from "vitest";
import { parseArgs } from "../../src/cli/args.js";

describe("parseArgs", () => {
  it("parses --watts and --rate", () => {
    const args = parseArgs(["node", "cli", "--watts", "25", "--rate", "0.16"]);
    expect(args.idleWatts).toBe("25");
    expect(args.ratePerKwh).toBe("0.16");
  });

  it("parses --help", () => {
    const args = parseArgs(["node", "cli", "--help"]);
    expect(args.help).toBe(true);
  });

  it("parses --version", () => {
    const args = parseArgs(["node", "cli", "--version"]);
    expect(args.version).toBe(true);
  });

  it("parses optional flags", () => {
    const args = parseArgs([
      "node",
      "cli",
      "--watts",
      "25",
      "--rate",
      "0.16",
      "--currency",
      "EUR",
      "--label",
      "my lab",
      "--color",
      "blue",
      "--format",
      "json",
      "--output",
      "out.json",
      "--force",
    ]);
    expect(args.currency).toBe("EUR");
    expect(args.label).toBe("my lab");
    expect(args.color).toBe("blue");
    expect(args.format).toBe("json");
    expect(args.output).toBe("out.json");
    expect(args.force).toBe(true);
  });

  it("parses --no-link", () => {
    const args = parseArgs(["node", "cli", "--watts", "25", "--rate", "0.16", "--no-link"]);
    expect(args.noLink).toBe(true);
  });

  it("parses --link and --endpoint", () => {
    const args = parseArgs([
      "node",
      "cli",
      "--watts",
      "25",
      "--rate",
      "0.16",
      "--endpoint",
      "https://badge.example.com",
      "--link",
      "https://example.com",
    ]);
    expect(args.endpoint).toBe("https://badge.example.com");
    expect(args.link).toBe("https://example.com");
  });

  it("parses --hours-per-year", () => {
    const args = parseArgs([
      "node",
      "cli",
      "--watts",
      "25",
      "--rate",
      "0.16",
      "--hours-per-year",
      "8000",
    ]);
    expect(args.hoursPerYear).toBe("8000");
  });

  it("throws on unknown option", () => {
    expect(() => parseArgs(["node", "cli", "--watts", "25", "--rate", "0.16", "--foo"])).toThrow(
      "Unknown option",
    );
  });
});
