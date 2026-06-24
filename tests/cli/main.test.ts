import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { runCli, showHelp, getVersion, atomicWrite } from "../../src/cli/main.js";

describe("runCli (direct import)", () => {
  it("--help returns help text and exit 0", async () => {
    const out = await runCli(["node", "cli", "--help"]);
    expect(out.exitCode).toBe(0);
    expect(out.stdout).toContain("Usage:");
    expect(out.stdout).toContain("--watts");
  });

  it("--version returns version and exit 0", async () => {
    const out = await runCli(["node", "cli", "--version"]);
    expect(out.exitCode).toBe(0);
    expect(out.stdout).toMatch(/v\d+\.\d+\.\d+/);
  });

  it("missing --watts returns exit 2", async () => {
    const out = await runCli(["node", "cli", "--rate", "0.16"]);
    expect(out.exitCode).toBe(2);
    expect(out.stderr).toContain("Error");
  });

  it("missing --rate returns exit 2", async () => {
    const out = await runCli(["node", "cli", "--watts", "25"]);
    expect(out.exitCode).toBe(2);
    expect(out.stderr).toContain("Error");
  });

  it("canonical SVG output", async () => {
    const out = await runCli(["node", "cli", "--watts", "25", "--rate", "0.16"]);
    expect(out.exitCode).toBe(0);
    expect(out.stdout).toContain("<svg");
    expect(out.stdout).toContain("homelab idle");
    expect(out.stdout).toContain("USD 35.04/yr");
    expect(out.stderr).toBe("");
  });

  it("JSON format", async () => {
    const out = await runCli([
      "node",
      "cli",
      "--watts",
      "25",
      "--rate",
      "0.16",
      "--format",
      "json",
    ]);
    expect(out.exitCode).toBe(0);
    const parsed = JSON.parse(out.stdout);
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.result.message).toBe("USD 35.04/yr");
    expect(parsed.svg).toContain("<svg");
  });

  it("Markdown with default link", async () => {
    const out = await runCli([
      "node",
      "cli",
      "--watts",
      "25",
      "--rate",
      "0.16",
      "--format",
      "markdown",
      "--endpoint",
      "https://badge.example.com",
    ]);
    expect(out.exitCode).toBe(0);
    expect(out.stdout).toContain("![");
    expect(out.stdout).toContain("badge.example.com");
    expect(out.stderr).toContain("minipclab.com");
  });

  it("Markdown with --no-link", async () => {
    const out = await runCli([
      "node",
      "cli",
      "--watts",
      "25",
      "--rate",
      "0.16",
      "--format",
      "markdown",
      "--endpoint",
      "https://badge.example.com",
      "--no-link",
    ]);
    expect(out.exitCode).toBe(0);
    expect(out.stdout).toMatch(/^!\[.+\]\(https:\/\/badge/);
    expect(out.stderr).toBe("");
  });

  it("Markdown with custom --link", async () => {
    const out = await runCli([
      "node",
      "cli",
      "--watts",
      "25",
      "--rate",
      "0.16",
      "--format",
      "markdown",
      "--endpoint",
      "https://badge.example.com",
      "--link",
      "https://mysite.com",
    ]);
    expect(out.exitCode).toBe(0);
    expect(out.stdout).toContain("mysite.com");
    expect(out.stderr).toBe("");
  });

  it("HTML format with --no-link", async () => {
    const out = await runCli([
      "node",
      "cli",
      "--watts",
      "25",
      "--rate",
      "0.16",
      "--format",
      "html",
      "--endpoint",
      "https://badge.example.com",
      "--no-link",
    ]);
    expect(out.exitCode).toBe(0);
    expect(out.stdout).toContain("<img");
  });

  it("rejects unknown format", async () => {
    const out = await runCli(["node", "cli", "--watts", "25", "--rate", "0.16", "--format", "pdf"]);
    expect(out.exitCode).toBe(2);
    expect(out.stderr).toContain("Error");
  });

  it("rejects HTTP endpoint", async () => {
    const out = await runCli([
      "node",
      "cli",
      "--watts",
      "25",
      "--rate",
      "0.16",
      "--format",
      "markdown",
      "--endpoint",
      "http://badge.example.com",
    ]);
    expect(out.exitCode).toBe(2);
    expect(out.stderr).toContain("Error");
  });

  it("rejects endpoint with userinfo", async () => {
    const out = await runCli([
      "node",
      "cli",
      "--watts",
      "25",
      "--rate",
      "0.16",
      "--format",
      "markdown",
      "--endpoint",
      "https://user:pass@badge.example.com",
    ]);
    expect(out.exitCode).toBe(2);
    expect(out.stderr).toContain("Error");
  });

  it("rejects --link with userinfo", async () => {
    const out = await runCli([
      "node",
      "cli",
      "--watts",
      "25",
      "--rate",
      "0.16",
      "--format",
      "markdown",
      "--endpoint",
      "https://badge.example.com",
      "--link",
      "https://user:pass@mysite.com",
    ]);
    expect(out.exitCode).toBe(2);
    expect(out.stderr).toContain("Error");
  });

  it("rejects --hours-per-year with markdown", async () => {
    const out = await runCli([
      "node",
      "cli",
      "--watts",
      "25",
      "--rate",
      "0.16",
      "--format",
      "markdown",
      "--endpoint",
      "https://badge.example.com",
      "--hours-per-year",
      "8000",
    ]);
    expect(out.exitCode).toBe(2);
    expect(out.stderr).toContain("hosted endpoint");
  });

  it("rejects --hours-per-year out of range", async () => {
    const out = await runCli([
      "node",
      "cli",
      "--watts",
      "25",
      "--rate",
      "0.16",
      "--hours-per-year",
      "9999",
    ]);
    expect(out.exitCode).toBe(2);
    expect(out.stderr).toContain("Error");
  });

  it("rejects non-numeric --watts", async () => {
    const out = await runCli(["node", "cli", "--watts", "abc", "--rate", "0.16"]);
    expect(out.exitCode).toBe(2);
    expect(out.stderr).toContain("Error");
  });

  it("rejects non-numeric --rate", async () => {
    const out = await runCli(["node", "cli", "--watts", "25", "--rate", "xyz"]);
    expect(out.exitCode).toBe(2);
    expect(out.stderr).toContain("Error");
  });

  it("handles InputValidationError from normalize", async () => {
    const out = await runCli([
      "node",
      "cli",
      "--watts",
      "25",
      "--rate",
      "0.16",
      "--color",
      "notacolor",
    ]);
    expect(out.exitCode).toBe(2);
    expect(out.stderr).toContain("Error");
  });

  it("custom label and color", async () => {
    const out = await runCli([
      "node",
      "cli",
      "--watts",
      "25",
      "--rate",
      "0.16",
      "--label",
      "my lab",
      "--color",
      "blue",
    ]);
    expect(out.exitCode).toBe(0);
    expect(out.stdout).toContain("my lab");
  });

  it("custom currency and hours", async () => {
    const out = await runCli([
      "node",
      "cli",
      "--watts",
      "100",
      "--rate",
      "0.10",
      "--currency",
      "EUR",
      "--hours-per-year",
      "8000",
    ]);
    expect(out.exitCode).toBe(0);
    expect(out.stdout).toContain("EUR");
  });

  it("markdown format requires --endpoint", async () => {
    const out = await runCli([
      "node",
      "cli",
      "--watts",
      "25",
      "--rate",
      "0.16",
      "--format",
      "markdown",
    ]);
    expect(out.exitCode).toBe(2);
    expect(out.stderr).toContain("required");
  });
});

describe("showHelp", () => {
  it("contains expected content", () => {
    const help = showHelp();
    expect(help).toContain("Usage:");
    expect(help).toContain("--watts");
    expect(help).toContain("--rate");
    expect(help).toContain("--format");
  });
});

describe("getVersion", () => {
  it("returns a version string", () => {
    const v = getVersion();
    expect(v).toMatch(/^\d+\.\d+\.\d+/);
  });
});

describe("atomicWrite", () => {
  it("rejects path with .. traversal", async () => {
    await expect(atomicWrite("../../etc/evil.svg", "content", false)).rejects.toThrow("..");
  });

  it("rejects path with \\0 character (invalid path)", async () => {
    await expect(atomicWrite("\0bad", "content", false)).rejects.toThrow();
  });

  it("rejects overwriting existing file without --force (EEXIST)", async () => {
    // Write to a temp file once, then try again without force
    const { mkdtempSync, writeFileSync, existsSync } = await import("fs");
    const { join } = await import("path");
    const { tmpdir } = await import("os");
    const tmpDir = mkdtempSync(join(tmpdir(), "hcb-force-test-"));
    const testFile = join(tmpDir, "exists.svg");
    writeFileSync(testFile, "original");

    await expect(atomicWrite(testFile, "new-content", false)).rejects.toThrow("already exists");
  });

  it("overwrites existing file with --force", async () => {
    const { mkdtempSync, writeFileSync, readFileSync } = await import("fs");
    const { join } = await import("path");
    const { tmpdir } = await import("os");
    const tmpDir = mkdtempSync(join(tmpdir(), "hcb-force-ok-"));
    const testFile = join(tmpDir, "overwrite.svg");
    writeFileSync(testFile, "original");

    await atomicWrite(testFile, "new-content", true);
    expect(readFileSync(testFile, "utf-8")).toBe("new-content");
  });

  it("writes new file successfully", async () => {
    const { mkdtempSync, readFileSync } = await import("fs");
    const { join } = await import("path");
    const { tmpdir } = await import("os");
    const tmpDir = mkdtempSync(join(tmpdir(), "hcb-new-file-"));
    const testFile = join(tmpDir, "new.svg");

    await atomicWrite(testFile, "fresh-content", false);
    expect(readFileSync(testFile, "utf-8")).toBe("fresh-content");
  });
});
