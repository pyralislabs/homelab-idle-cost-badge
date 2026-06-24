import { describe, it, expect } from "vitest";
import { spawnSync } from "child_process";
import { readFileSync, mkdtempSync, writeFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { tmpdir } from "os";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CLI = join(__dirname, "..", "..", "dist", "cli", "main.js");
const distExists = existsSync(CLI);

function run(args: string[]): { stdout: string; stderr: string; exitCode: number } {
  const result = spawnSync("node", [CLI, ...args], {
    encoding: "utf-8",
    timeout: 10000,
  });
  return {
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
    exitCode: result.status ?? 1,
  };
}

describe("CLI (spawned process)", { skip: !distExists }, () => {
  it("--help prints help and exits 0", () => {
    const { stdout, exitCode } = run(["--help"]);
    expect(exitCode).toBe(0);
    expect(stdout).toContain("Usage:");
    expect(stdout).toContain("--watts");
  });

  it("--version prints version and exits 0", () => {
    const { stdout, exitCode } = run(["--version"]);
    expect(exitCode).toBe(0);
    expect(stdout).toMatch(/v\d+\.\d+\.\d+/);
  });

  it("missing --watts exits 2", () => {
    const { stderr, exitCode } = run(["--rate", "0.16"]);
    expect(exitCode).toBe(2);
    expect(stderr).toContain("Error");
  });

  it("missing --rate exits 2", () => {
    const { stderr, exitCode } = run(["--watts", "25"]);
    expect(exitCode).toBe(2);
    expect(stderr).toContain("Error");
  });

  it("canonical SVG to stdout", () => {
    const { stdout, stderr, exitCode } = run(["--watts", "25", "--rate", "0.16"]);
    expect(exitCode).toBe(0);
    expect(stdout).toContain("<svg");
    expect(stdout).toContain("homelab idle");
    expect(stdout).toContain("USD 35.04/yr");
    expect(stderr).toBe("");
  });

  it("JSON format to stdout", () => {
    const { stdout, exitCode } = run(["--watts", "25", "--rate", "0.16", "--format", "json"]);
    expect(exitCode).toBe(0);
    const parsed = JSON.parse(stdout);
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.result.message).toBe("USD 35.04/yr");
    expect(parsed.svg).toContain("<svg");
    expect(typeof parsed.result.annualCost).toBe("number");
  });

  it("Markdown format", () => {
    const { stdout, stderr, exitCode } = run([
      "--watts",
      "25",
      "--rate",
      "0.16",
      "--format",
      "markdown",
      "--endpoint",
      "https://badge.example.com",
    ]);
    expect(exitCode).toBe(0);
    expect(stdout).toContain("![");
    expect(stdout).toContain("badge.example.com");
    expect(stderr).toContain("minipclab.com");
  });

  it("Markdown with --no-link", () => {
    const { stdout, stderr, exitCode } = run([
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
    expect(exitCode).toBe(0);
    expect(stdout).toContain("![");
    expect(stdout).toMatch(/^!\[.+\]\(https:\/\/badge/);
    expect(stderr).toBe("");
  });

  it("HTML format", () => {
    const { stdout, exitCode } = run([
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
    expect(exitCode).toBe(0);
    expect(stdout).toContain("<img");
  });

  it("rejects unknown format", () => {
    const { stderr, exitCode } = run(["--watts", "25", "--rate", "0.16", "--format", "pdf"]);
    expect(exitCode).toBe(2);
    expect(stderr).toContain("Error");
  });

  it("--endpoint must be HTTPS", () => {
    const { stderr, exitCode } = run([
      "--watts",
      "25",
      "--rate",
      "0.16",
      "--format",
      "markdown",
      "--endpoint",
      "http://badge.example.com",
    ]);
    expect(exitCode).toBe(2);
    expect(stderr).toContain("Error");
  });

  it("rejects --hours-per-year with markdown", () => {
    const { stderr, exitCode } = run([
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
    expect(exitCode).toBe(2);
    expect(stderr).toContain("hosted endpoint");
  });

  it("atomic write to output file", () => {
    const tmpDir = mkdtempSync(join(tmpdir(), "hcb-test-"));
    const outPath = join(tmpDir, "badge.svg");
    const { exitCode } = run(["--watts", "25", "--rate", "0.16", "--output", outPath]);
    expect(exitCode).toBe(0);
    const content = readFileSync(outPath, "utf-8");
    expect(content).toContain("<svg");
    writeFileSync(outPath, "");
  });
});
