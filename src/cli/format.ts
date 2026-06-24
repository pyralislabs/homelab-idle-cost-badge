import type { BadgeOptions, IdleCostResult } from "../core/types.js";

const DEFAULT_ENDPOINT = "https://badge.example.com";

function encodeQuery(params: Record<string, string>): string {
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    usp.set(k, v);
  }
  return usp.toString();
}

function makeBadgeUrl(normalized: Required<BadgeOptions>, endpoint: string): string {
  const base = endpoint.replace(/\/+$/, "");
  const query = encodeQuery({
    watts: normalized.idleWatts.toString(),
    rate: normalized.ratePerKwh.toString(),
    currency: normalized.currency,
    label: normalized.label,
    color: normalized.color,
  });
  return `${base}/v1/badge.svg?${query}`;
}

export function formatMarkdown(
  normalized: Required<BadgeOptions>,
  result: IdleCostResult,
  endpoint: string,
  link?: string,
): string {
  const url = makeBadgeUrl(normalized, endpoint);
  const alt = `Estimated homelab idle cost: ${result.message}`;
  const image = `![${alt}](${url})`;
  if (link) {
    return `[${image}](${link})`;
  }
  return image;
}

export function formatHtml(
  normalized: Required<BadgeOptions>,
  result: IdleCostResult,
  endpoint: string,
  link?: string,
): string {
  const url = makeBadgeUrl(normalized, endpoint);
  const alt = `Estimated homelab idle cost: ${result.message}`;
  const img = `<img src="${url.replace(/&/g, "&amp;")}" alt="${alt}" />`;
  if (link) {
    return `<a href="${link}">${img}</a>`;
  }
  return img;
}

export function formatJson(
  input: Required<BadgeOptions>,
  result: IdleCostResult,
  svg: string,
): string {
  const envelope = {
    schemaVersion: 1,
    input: {
      idleWatts: input.idleWatts,
      ratePerKwh: input.ratePerKwh,
      hoursPerYear: input.hoursPerYear,
      currency: input.currency,
      label: input.label,
      color: input.color,
    },
    result: {
      idleWatts: result.idleWatts,
      ratePerKwh: result.ratePerKwh,
      hoursPerYear: result.hoursPerYear,
      currency: result.currency,
      annualEnergyKwh: result.annualEnergyKwh,
      annualCost: result.annualCost,
      message: result.message,
    },
    svg,
  };
  return JSON.stringify(envelope, null, 2);
}
