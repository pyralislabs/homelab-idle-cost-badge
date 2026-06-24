#!/usr/bin/env node

import { readFileSync, existsSync } from "node:fs";
import { writeFile, rename } from "node:fs/promises";
import { join, dirname, resolve, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import type { BadgeColor } from "../core/types.js";
import { calculateIdleCost } from "../core/calculate.js";
import { normalizeBadgeOptions } from "../core/normalize.js";
import { renderBadge } from "../core/render.js";
import { InputValidationError } from "../core/errors.js";
import { parseArgs } from "./args.js";
import { formatMarkdown, formatHtml, formatJson } from "./format.js";

const PACKAGE_JSON_PATH = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "package.json");

export function getVersion(): string {
  try {
    const pkg = JSON.parse(readFileSync(PACKAGE_JSON_PATH, "utf-8"));
    return pkg.version ?? "0.0.0";
  } catch {
    return "0.0.0";
  }
}

export function showHelp(): string {
  return [
    "Usage: homelab-idle-cost-badge [options]",
    "",
    "Required:",
    "  --watts <number>        Idle wall power in watts",
    "  --rate <number>         Electricity price per kWh",
    "",
    "Optional:",
    "  --currency <code>       Currency code (default: USD)",
    "  --hours-per-year <num>  Hours per year (default: 8760)",
    "  --label <text>          Badge label (default: homelab idle)",
    "  --color <name|hex>      Badge color (default: green)",
    "  --format <format>       Output format: svg, markdown, html, json (default: svg)",
    "  --endpoint <url>        Base URL for markdown/html (required for those formats)",
    "  --link <url>            Wrap output in link",
    "  --no-link               Emit unlinked markdown/html",
    "  --output <path>         Write to file instead of stdout",
    "  --force                 Allow overwriting an existing output file",
    "  --help                  Show this help",
    "  --version               Show version number",
    "",
    "Examples:",
    "  homelab-idle-cost-badge --watts 25 --rate 0.16",
    "  homelab-idle-cost-badge --watts 25 --rate 0.16 --format json",
    "  homelab-idle-cost-badge --watts 25 --rate 0.16 --format markdown --endpoint https://badge.example.com",
    "  homelab-idle-cost-badge --watts 25 --rate 0.16 --output badge.svg",
  ].join("\n");
}

function resolveOutputPath(filePath: string): string {
  const resolved = resolve(normalize(filePath));
  const cwd = process.cwd();
  // Normalize trailing slash for comparison
  const normalizedCwd = normalize(cwd);
  // Block paths that escape the working directory via '..'
  if (
    !resolved.startsWith(normalizedCwd.endsWith("/") ? normalizedCwd : normalizedCwd + "/") &&
    !resolved.startsWith(normalizedCwd)
  ) {
    throw new Error(
      "Output path resolves outside the current working directory. Use an absolute path within the project or a relative path without '..'.",
    );
  }
  return resolved;
}

export async function atomicWrite(
  filePath: string,
  content: string,
  force: boolean,
): Promise<void> {
  const resolvedPath = resolveOutputPath(filePath);

  if (!force && existsSync(resolvedPath)) {
    throw Object.assign(new Error(`File already exists: ${resolvedPath}`), {
      code: "EEXIST",
    });
  }

  const tmp = `${resolvedPath}.tmp.${process.pid}`;
  await writeFile(tmp, content, "utf-8");
  await rename(tmp, resolvedPath);
}

export interface CliOutput {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export async function runCli(argv: string[]): Promise<CliOutput> {
  const stdout: string[] = [];
  const stderr: string[] = [];

  const writeOut = (s: string) => stdout.push(s);
  const writeErr = (s: string) => stderr.push(s);

  try {
    const args = parseArgs(argv);

    if (args.help) {
      writeOut(showHelp() + "\n");
      return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 0 };
    }

    if (args.version) {
      writeOut(`homelab-idle-cost-badge v${getVersion()}\n`);
      return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 0 };
    }

    if (!args.idleWatts || !args.ratePerKwh) {
      writeErr("Error: --watts and --rate are required.\n");
      return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 2 };
    }

    const idleWatts = Number(args.idleWatts);
    const ratePerKwh = Number(args.ratePerKwh);

    if (!Number.isFinite(idleWatts)) {
      writeErr("Error: --watts must be a finite number.\n");
      return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 2 };
    }
    if (!Number.isFinite(ratePerKwh)) {
      writeErr("Error: --rate must be a finite number.\n");
      return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 2 };
    }

    const hoursPerYear = args.hoursPerYear ? Number(args.hoursPerYear) : undefined;
    if (
      args.hoursPerYear !== undefined &&
      (!Number.isFinite(hoursPerYear) || hoursPerYear! <= 0 || hoursPerYear! > 8784)
    ) {
      writeErr("Error: --hours-per-year must be a finite number from 1 through 8784.\n");
      return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 2 };
    }

    const outputFormat = args.format ?? "svg";
    if (!["svg", "markdown", "html", "json"].includes(outputFormat)) {
      writeErr(`Error: Unknown format "${outputFormat}". Use svg, markdown, html, or json.\n`);
      return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 2 };
    }

    if ((outputFormat === "markdown" || outputFormat === "html") && !args.endpoint) {
      writeErr(`Error: --endpoint is required for ${outputFormat} format.\n`);
      return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 2 };
    }

    if (args.endpoint) {
      try {
        const url = new URL(args.endpoint);
        if (url.protocol !== "https:" || url.username || url.password) {
          throw new Error();
        }
      } catch {
        writeErr("Error: --endpoint must be a valid HTTPS URL without userinfo.\n");
        return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 2 };
      }
    }

    if (args.link) {
      try {
        const url = new URL(args.link);
        if (url.protocol !== "https:" || url.username || url.password) {
          throw new Error();
        }
      } catch {
        writeErr("Error: --link must be a valid HTTPS URL without userinfo.\n");
        return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 2 };
      }
    }

    if ((outputFormat === "markdown" || outputFormat === "html") && args.hoursPerYear) {
      writeErr(
        "Error: --hours-per-year is not supported in markdown/html (hosted endpoint uses 8760).\n",
      );
      return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 2 };
    }

    const normalized = normalizeBadgeOptions({
      idleWatts,
      ratePerKwh,
      hoursPerYear,
      currency: args.currency,
      label: args.label,
      color: args.color as BadgeColor | undefined,
    });

    const result = calculateIdleCost({
      idleWatts: normalized.idleWatts,
      ratePerKwh: normalized.ratePerKwh,
      hoursPerYear: normalized.hoursPerYear,
      currency: normalized.currency,
    });

    if (outputFormat === "json") {
      const svg = renderBadge(normalized);
      const output = formatJson(normalized, result, svg);
      if (args.output) {
        await atomicWrite(args.output, output, args.force ?? false);
      } else {
        writeOut(output + "\n");
      }
      return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 0 };
    }

    if (outputFormat === "svg") {
      const svg = renderBadge(normalized);
      if (args.output) {
        await atomicWrite(args.output, svg, args.force ?? false);
      } else {
        writeOut(svg + "\n");
      }
      return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 0 };
    }

    const endpoint = args.endpoint!;
    let link: string | undefined;

    if (args.link) {
      link = args.link;
    } else if (!args.noLink) {
      link = "https://minipclab.com/";
      writeErr(
        "Notice: Markdown/HTML output wraps badge in https://minipclab.com/ by default. Use --no-link or --link to control.\n",
      );
    }

    if (outputFormat === "markdown") {
      const output = formatMarkdown(normalized, result, endpoint, link);
      if (args.output) {
        await atomicWrite(args.output, output, args.force ?? false);
      } else {
        writeOut(output + "\n");
      }
      return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 0 };
    }

    if (outputFormat === "html") {
      const output = formatHtml(normalized, result, endpoint, link);
      if (args.output) {
        await atomicWrite(args.output, output, args.force ?? false);
      } else {
        writeOut(output + "\n");
      }
      return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 0 };
    }

    return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 0 };
  } catch (err) {
    if (err instanceof InputValidationError) {
      for (const issue of err.issues) {
        writeErr(`Error (${issue.field}): ${issue.message}\n`);
      }
      return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 2 };
    }
    if (err instanceof Error) {
      const nodeErr = err as NodeJS.ErrnoException;
      if (nodeErr.code === "EEXIST") {
        writeErr(`Error: ${err.message}\n`);
        return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 3 };
      }
      writeErr(`Error: ${err.message}\n`);
      return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 1 };
    }
    return { stdout: stdout.join(""), stderr: stderr.join(""), exitCode: 1 };
  }
}

const isMain =
  process.argv[1] &&
  (process.argv[1] === fileURLToPath(import.meta.url) ||
    process.argv[1].endsWith("/main.js") ||
    process.argv[1].endsWith("\\main.js"));

if (isMain) {
  runCli(process.argv).then((output) => {
    if (output.stdout) process.stdout.write(output.stdout);
    if (output.stderr) process.stderr.write(output.stderr);
    process.exit(output.exitCode);
  });
}
