import { InputValidationError } from "./errors.js";
import type { IdleCostInput, IdleCostResult } from "./types.js";

const HOURS_PER_YEAR_DEFAULT = 8760;

const VALID_CURRENCY_RE = /^[A-Za-z]{3}$/;

function validateFiniteNumber(
  value: number,
  field: string,
  min: number,
  max: number,
  issues: { field: string; message: string }[],
): void {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    issues.push({ field, message: `Must be a finite number.` });
    return;
  }
  if (value < min || value > max) {
    issues.push({ field, message: `Must be from ${min} through ${max}.` });
  }
}

export function calculateIdleCost(input: IdleCostInput): IdleCostResult {
  const issues: { field: string; message: string }[] = [];

  validateFiniteNumber(input.idleWatts, "idleWatts", 0, 100000, issues);
  validateFiniteNumber(input.ratePerKwh, "ratePerKwh", 0, 1000, issues);

  const hoursPerYear = input.hoursPerYear ?? HOURS_PER_YEAR_DEFAULT;
  validateFiniteNumber(hoursPerYear, "hoursPerYear", 0, 8784, issues);

  if (hoursPerYear <= 0) {
    if (!issues.some((i) => i.field === "hoursPerYear")) {
      issues.push({ field: "hoursPerYear", message: "Must be from 1 through 8784." });
    }
  }

  let currency = input.currency ?? "USD";
  if (typeof currency !== "string" || !VALID_CURRENCY_RE.test(currency)) {
    issues.push({ field: "currency", message: "Must be exactly three ASCII letters." });
  }

  if (issues.length > 0) {
    throw new InputValidationError(issues);
  }

  currency = currency.toUpperCase();
  const annualEnergyKwh = (input.idleWatts * hoursPerYear) / 1000;
  const annualCost = annualEnergyKwh * input.ratePerKwh;

  const roundedCost = Math.floor((annualCost + Number.EPSILON) * 100 + 0.5) / 100;
  const message = `${currency} ${roundedCost.toFixed(2)}/yr`;

  return {
    idleWatts: input.idleWatts,
    ratePerKwh: input.ratePerKwh,
    hoursPerYear,
    currency,
    annualEnergyKwh,
    annualCost,
    message,
  };
}
