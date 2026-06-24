import { calculateIdleCost } from "./calculate.js";
import { normalizeBadgeOptions } from "./normalize.js";
import { computeSizes } from "./sizing.js";
import { escapeXmlText } from "./xml.js";
import type { BadgeOptions } from "./types.js";

const LABEL_BG = "#555";

export function renderBadge(options: BadgeOptions): string {
  const normalized = normalizeBadgeOptions(options);
  const result = calculateIdleCost({
    idleWatts: normalized.idleWatts,
    ratePerKwh: normalized.ratePerKwh,
    hoursPerYear: normalized.hoursPerYear,
    currency: normalized.currency,
  });

  const label = normalized.label;
  const message = result.message;
  const color = normalized.color;

  const escapedLabel = escapeXmlText(label);
  const escapedMessage = escapeXmlText(message);

  const sizes = computeSizes(label, message);
  const totalWidth = sizes.totalWidth;
  const leftWidth = sizes.leftWidth;
  const rightWidth = sizes.rightWidth;

  const ariaLabel = `${label}: ${message}`;
  const escapedAriaLabel = escapeXmlText(ariaLabel);

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${totalWidth}" height="20" role="img" aria-label="${escapedAriaLabel}">
  <title>${escapedAriaLabel}</title>
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#bbb" stop-opacity=".1"/>
    <stop offset="1" stop-opacity=".1"/>
  </linearGradient>
  <clipPath id="r">
    <rect width="${totalWidth}" height="20" rx="3" fill="#fff"/>
  </clipPath>
  <g clip-path="url(#r)">
    <rect width="${leftWidth}" height="20" fill="${LABEL_BG}"/>
    <rect x="${leftWidth}" width="${rightWidth}" height="20" fill="${color}"/>
    <rect width="${totalWidth}" height="20" fill="url(#s)"/>
  </g>
  <g fill="#fff" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11">
    <text x="${leftWidth / 2}" y="15" fill="#fff" text-anchor="middle">${escapedLabel}</text>
    <text x="${leftWidth + rightWidth / 2}" y="15" fill="#fff" text-anchor="middle">${escapedMessage}</text>
  </g>
</svg>
`;
}
