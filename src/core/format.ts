import type { IdleCostResult } from "./types.js";

export function formatMessage(result: Pick<IdleCostResult, "annualCost" | "currency">): string {
  const rounded = Math.floor((result.annualCost + Number.EPSILON) * 100 + 0.5) / 100;
  return `${result.currency} ${rounded.toFixed(2)}/yr`;
}
