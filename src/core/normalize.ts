import { InputValidationError } from "./errors.js";
import type { BadgeOptions, BadgeColor } from "./types.js";

const HOURS_PER_YEAR_DEFAULT = 8760;

const NAMED_COLORS: Record<string, string> = {
  green: "#1f7a3d",
  blue: "#005ea8",
  orange: "#9c4a00",
  red: "#b42318",
  gray: "#4b5563",
};

const CUSTOM_HEX_RE = /^#[0-9a-fA-F]{6}$/;
const ASCII_LETTERS_RE = /^[A-Za-z]{3}$/;

function isUnsafeCodePoint(cp: number): boolean {
  if (cp < 0x20) return true;
  if (cp === 0x7f) return true;
  if (cp >= 0x80 && cp <= 0x9f) return true;
  if (cp === 0x2028 || cp === 0x2029) return true;
  if (cp === 0x200b || cp === 0x200c || cp === 0x200d || cp === 0xfeff) return true;
  if (cp >= 0x200e && cp <= 0x200f) return true;
  if (cp >= 0x202a && cp <= 0x202e) return true;
  if (cp >= 0x2066 && cp <= 0x2069) return true;
  if (cp === 0x061c) return true;
  if (cp >= 0xd800 && cp <= 0xdfff) return true;
  if ((cp >= 0xfdd0 && cp <= 0xfdef) || (cp & 0xfffe) === 0xfffe || (cp & 0xffff) === 0xffff) {
    return true;
  }
  return false;
}

export function normalizeBadgeOptions(options: BadgeOptions): Required<BadgeOptions> {
  const issues: { field: string; message: string }[] = [];

  const idleWatts = options.idleWatts;
  if (typeof idleWatts !== "number" || !Number.isFinite(idleWatts)) {
    issues.push({ field: "idleWatts", message: "Must be a finite number." });
  } else if (idleWatts < 0 || idleWatts > 100000) {
    issues.push({ field: "idleWatts", message: "Must be from 0 through 100000." });
  }

  const ratePerKwh = options.ratePerKwh;
  if (typeof ratePerKwh !== "number" || !Number.isFinite(ratePerKwh)) {
    issues.push({ field: "ratePerKwh", message: "Must be a finite number." });
  } else if (ratePerKwh < 0 || ratePerKwh > 1000) {
    issues.push({ field: "ratePerKwh", message: "Must be from 0 through 1000." });
  }

  const hoursPerYear = options.hoursPerYear ?? HOURS_PER_YEAR_DEFAULT;
  if (typeof hoursPerYear !== "number" || !Number.isFinite(hoursPerYear)) {
    issues.push({ field: "hoursPerYear", message: "Must be a finite number." });
  } else if (hoursPerYear <= 0 || hoursPerYear > 8784) {
    issues.push({ field: "hoursPerYear", message: "Must be from 1 through 8784." });
  }

  let currency = options.currency ?? "USD";
  if (typeof currency !== "string" || !ASCII_LETTERS_RE.test(currency)) {
    issues.push({ field: "currency", message: "Must be exactly three ASCII letters." });
  } else {
    currency = currency.toUpperCase();
  }

  let label = options.label ?? "homelab idle";
  if (typeof label !== "string") {
    issues.push({ field: "label", message: "Must be a string." });
  } else {
    label = label.normalize("NFC");
    label = label.replace(/^[\x20\x09\x0a\x0d]+|[\x20\x09\x0a\x0d]+$/g, "");
    label = label.replace(/[\x20\x09\x0a\x0d]+/g, " ");

    const codePoints = Array.from(label);
    if (codePoints.length < 1 || codePoints.length > 32) {
      issues.push({ field: "label", message: "Must be from 1 to 32 code points." });
    } else {
      for (const ch of codePoints) {
        const cp = ch.codePointAt(0)!;
        if (isUnsafeCodePoint(cp)) {
          issues.push({
            field: "label",
            message: "Contains disallowed Unicode code points.",
          });
          break;
        }
      }
    }
  }

  let color: BadgeColor = (options.color ?? "green") as BadgeColor;
  if (typeof color !== "string") {
    issues.push({ field: "color", message: "Must be a string." });
  } else if (NAMED_COLORS[color.toLowerCase()]) {
    color = NAMED_COLORS[color.toLowerCase()] as BadgeColor;
  } else if (!CUSTOM_HEX_RE.test(color)) {
    issues.push({
      field: "color",
      message: "Must be a named color or a six-digit hex code starting with #.",
    });
  } else {
    color = color.toLowerCase() as BadgeColor;
  }

  if (issues.length > 0) {
    throw new InputValidationError(issues);
  }

  return {
    idleWatts,
    ratePerKwh,
    hoursPerYear,
    currency,
    label,
    color,
  };
}
