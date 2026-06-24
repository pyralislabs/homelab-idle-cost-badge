# Homelab Idle Cost Badge

Generate a small SVG badge that says how much a homelab costs per year at idle.

```text
homelab idle | USD 35.04/yr
```

An MIT-licensed strict TypeScript core, `npx` CLI, and optional stateless Cloudflare Worker that
together produce a deterministic, safely-escaped SVG badge from a supplied idle wattage and
electricity rate. Built for GitHub READMEs, documentation, dashboards, and forum signatures — not as
a hardware database, comparison calculator, or TCO product.

## Example

```bash
npx homelab-idle-cost-badge --watts 25 --rate 0.16 --output idle-cost.svg
```

The estimate is deliberately simple and transparent:

```text
annual kWh = idle watts * 8760 / 1000
annual cost = annual kWh * electricity rate per kWh
```

For `25 W` at `USD 0.16/kWh`, the badge displays `USD 35.04/yr`.

## Planned Outputs

```bash
# Raw deterministic SVG
npx homelab-idle-cost-badge --watts 25 --rate 0.16

# Markdown using a hosted endpoint
npx homelab-idle-cost-badge --watts 25 --rate 0.16 \
  --format markdown --endpoint https://badge.example.com

# Machine-readable result
npx homelab-idle-cost-badge --watts 25 --rate 0.16 --format json
```

Hosted form:

```text
https://badge.example.com/v1/badge.svg?watts=25&rate=0.16&currency=USD
```

## Embedding

Linked Markdown, useful when a project accepts external attribution:

```md
[![Estimated homelab idle cost](https://badge.example.com/v1/badge.svg?watts=25&rate=0.16&currency=USD)](https://minipclab.com/)
```

Unlinked Markdown:

```md
![Estimated homelab idle cost](https://badge.example.com/v1/badge.svg?watts=25&rate=0.16&currency=USD)
```

Accessible HTML with explicit dimensions:

```html
<img
  src="https://badge.example.com/v1/badge.svg?watts=25&amp;rate=0.16&amp;currency=USD"
  alt="Estimated homelab idle cost: USD 35.04 per year"
  width="180"
  height="20"
/>
```

The final width is input-dependent; use the generated SVG's width when fixed layout dimensions are
required.

## Backlink Policy

Raw SVG contains no links, tracking, hidden text, external resources, or affiliate parameters. CLI
Markdown/HTML output visibly links to [MiniPCLab](https://minipclab.com/) by default and discloses
that choice on stderr. Users can select `--no-link` or supply `--link`.

Use linked embeds only where project or forum rules permit them. Alt text must describe the
estimate, not advertise the site.

## Privacy and Safety

- Core and CLI are offline and collect nothing.
- The optional Worker is stateless and uses no cookies, accounts, analytics, or application-level
  request logging.
- The Worker strictly limits fields, URL length, badge width, and request rate.
- Labels are normalized, unsafe Unicode controls are rejected, and all SVG text is XML escaped.
- Built-in colors meet WCAG AA contrast with white text; custom colors require the embedder to
  verify contrast.
- Cloudflare may retain infrastructure logs according to the deployer's Cloudflare settings.

## Important Limitations

- Results are estimates, not utility-bill predictions.
- Watts must be average real wall power, not CPU TDP or PSU capacity.
- The default assumes the same idle power for `8760` hours per year.
- The tool does not find a device's wattage or electricity rate.
- The currency code is a display label; no conversion occurs.
- The hosted endpoint intentionally does not support custom annual hours, load blending, or
  schedules.

## Project Boundaries

- [`mini-pc-power-calculator`](../mini-pc-power-calculator/) owns curated device wattage data and
  electricity-use comparisons. This project accepts a supplied idle-watt value only.
- `nas-vs-minipc-vs-cloud-tco` (idea #12) owns multi-year ownership/cloud TCO and break-even
  analysis. This project reports annual idle electricity cost only.

## Documentation

- [`docs/CONTRACTS.md`](docs/CONTRACTS.md) — public contracts (formulas, validation limits, JSON
  envelope, SVG rules, CLI flags, Worker routes, cache key)
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — system shape and trust boundaries
- [`docs/CODE_STANDARDS.md`](docs/CODE_STANDARDS.md) — implementation and review rules
- [`docs/TESTING.md`](docs/TESTING.md) — required unit, golden, security, and Worker tests
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — phases, current status, and acceptance criteria

## Status

Phases 0–3 are complete (core, CLI, Worker, tests, golden fixtures). Phase 4 (npm publish, Worker
deploy, embed examples, launch note) is pending — see [`docs/ROADMAP.md`](docs/ROADMAP.md).
