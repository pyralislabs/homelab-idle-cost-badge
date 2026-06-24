# Homelab Idle Cost Badge Bootstrap Specification

## Implementation Progress

- [x] **Phase 0** — Repository and Contract Baseline (config, tsconfig, eslint, prettier, vitest, changesets, CI, tree)
- [x] **Phase 1** — Pure Cost and SVG Core (types, errors, calculate, normalize, format, sizing, xml, render, core/security/golden tests)
- [x] **Phase 2** — CLI and npm Package (args, format, main, CLI tests, package build, pack --dry-run)
- [x] **Phase 3** — Optional Cloudflare Worker (handler, cache, rate-limit, http, worker, Worker tests, wrangler config)
- [ ] **Phase 4** — Release and Distribution (npm publish, Worker deploy, embed examples, launch note)

## 1. Mission

Build an MIT-licensed TypeScript core library, CLI, and optional Cloudflare Worker that generate a
small deterministic SVG badge showing the estimated annual electricity cost of a homelab from a
user-supplied idle wattage and electricity rate.

The project is a developer-facing distribution asset for MiniPCLab. It should be useful in GitHub
READMEs, documentation, dashboards, and forum signatures without becoming a hardware database,
comparison calculator, or total-cost-of-ownership product.

This document is the implementation source of truth. An implementation agent must follow it
literally and ask before changing the formulas, public contracts, scope, safety limits, or planned
tree.

## 2. Product Boundary

### In scope

- Convert supplied idle watts and price per kWh into annual kWh and annual electricity cost.
- Render a compact, deterministic, accessible, safely escaped SVG badge.
- Publish a TypeScript core API and an `npx`-capable CLI.
- Optionally deploy the same core through a stateless Cloudflare Worker badge endpoint.
- Generate Markdown, HTML, and raw SVG output suitable for embedding.
- Document assumptions, attribution, backlink choices, and the fact that results are estimates.
- Apply strict input, output-size, caching, abuse, and rate-limit controls.

### Explicit boundaries with adjacent ideas

| Idea                             | Owner                                                       | This project may do                                                                 | This project must not do                                                                                                   |
| -------------------------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| #2 `mini-pc-power-calculator`    | Curated device wattage data and electricity-use comparisons | Accept a wattage copied from its output; link to it as a way to estimate idle watts | Bundle device records, look up hardware, compare systems, model load utilization, schedules, or multiple operating states  |
| #12 `nas-vs-minipc-vs-cloud-tco` | Multi-year ownership/rental TCO and break-even analysis     | State annual idle electricity cost as one possible input to a TCO analysis          | Include purchase price, cloud pricing, depreciation, maintenance, break-even dates, financing, or buy/rent recommendations |

### Non-goals

- Measuring, detecting, polling, or monitoring hardware
- Curating wattage measurements or electricity rates
- Guessing a user's location, currency, rate, or equipment
- Load/idle blending, schedules, tariffs, taxes, demand charges, or carbon estimates
- Cost comparisons, rankings, hardware recommendations, or affiliate product links in SVG output
- Accounts, saved badges, mutable server-side state, analytics cookies, or user tracking
- A browser form/widget or replacement for MiniPCLab's richer on-site tools
- Pixel-perfect compatibility with shields.io or its API
- Arbitrary SVG templates, arbitrary CSS, arbitrary URLs, custom fonts, or uploaded assets

## 3. Exact Repository Tree

Create this tree during implementation. Do not add product code during bootstrap documentation
work.

```text
homelab-idle-cost-badge/
|-- .changeset/
|   `-- config.json
|-- .github/
|   |-- ISSUE_TEMPLATE/
|   |   |-- bug.yml
|   |   `-- feature.yml
|   `-- workflows/
|       |-- ci.yml
|       |-- deploy-worker.yml
|       `-- release.yml
|-- docs/
|   |-- ARCHITECTURE.md
|   |-- CODE_STANDARDS.md
|   |-- ROADMAP.md
|   `-- TESTING.md
|-- src/
|   |-- cli/
|   |   |-- args.ts
|   |   |-- format.ts
|   |   `-- main.ts
|   |-- core/
|   |   |-- calculate.ts
|   |   |-- errors.ts
|   |   |-- format.ts
|   |   |-- normalize.ts
|   |   |-- render.ts
|   |   |-- sizing.ts
|   |   |-- types.ts
|   |   `-- xml.ts
|   |-- worker/
|   |   |-- cache.ts
|   |   |-- handler.ts
|   |   |-- http.ts
|   |   |-- rate-limit.ts
|   |   `-- worker.ts
|   `-- index.ts
|-- tests/
|   |-- cli/
|   |   |-- cli.test.ts
|   |   `-- fixtures/
|   |       `-- expected-help.txt
|   |-- core/
|   |   |-- calculate.test.ts
|   |   |-- normalize.test.ts
|   |   |-- render.test.ts
|   |   |-- security.test.ts
|   |   `-- sizing.test.ts
|   |-- golden/
|   |   |-- default-usd.svg
|   |   |-- escaped-label.svg
|   |   |-- free-power.svg
|   |   `-- unicode-label.svg
|   `-- worker/
|       |-- cache.test.ts
|       |-- handler.test.ts
|       `-- rate-limit.test.ts
|-- .editorconfig
|-- .gitignore
|-- AGENTS.md
|-- CHANGELOG.md
|-- CONTRIBUTING.md
|-- LICENSE
|-- README.md
|-- SECURITY.md
|-- bootstrap.md
|-- eslint.config.js
|-- package.json
|-- pnpm-lock.yaml
|-- tsconfig.build.json
|-- tsconfig.json
|-- vitest.config.ts
|-- wrangler.jsonc
`-- worker-configuration.d.ts
```

Do not commit generated `dist/`, coverage output, packed archives, Wrangler state, or generated
Worker type output.

## 4. Technology Decisions

- Runtime: Node.js 22 LTS or newer for development and CLI execution.
- Language: strict TypeScript.
- Package manager: `pnpm`, exact version pinned in `packageManager`.
- Module format: ESM.
- Build: `tsc` for the npm library/CLI; Wrangler/esbuild for the optional Worker.
- Tests: Vitest, including golden SVG fixtures and Miniflare-compatible Worker tests.
- Lint/format: ESLint and Prettier.
- Release: npm through Changesets and GitHub Actions trusted publishing.
- Worker release: separate manually approved GitHub Actions environment using Wrangler.
- Runtime dependencies: zero for core and CLI. Worker may use Cloudflare platform APIs only.

The core must not depend on Node APIs, DOM APIs, network access, locale state, current time, random
values, environment variables, or Worker APIs.

Required package scripts:

| Script          | Required behavior                                                      |
| --------------- | ---------------------------------------------------------------------- |
| `build`         | Clean and build npm package and Worker                                 |
| `build:package` | Build core, exports, and CLI                                           |
| `build:worker`  | Validate and bundle the Worker                                         |
| `lint`          | Run ESLint and formatting check                                        |
| `typecheck`     | Run TypeScript without emitting                                        |
| `test`          | Run Vitest once                                                        |
| `test:coverage` | Run tests with enforced coverage thresholds                            |
| `test:golden`   | Compare rendered SVG with committed fixtures; never rewrite by default |
| `check`         | Run lint, typecheck, tests, golden tests, and builds                   |
| `changeset`     | Create a Changeset                                                     |

## 5. Cost Contract

### Units and assumptions

- `idleWatts` is average real wall power while the whole homelab is idle.
- `ratePerKwh` is a non-negative electricity price for one kWh.
- The estimate assumes the supplied idle wattage applies continuously for `hoursPerYear`.
- `hoursPerYear` defaults to `8760` (`24 * 365`) and is allowed only in the core/CLI. The public
  Worker endpoint is fixed to `8760` to keep URLs and cache keys simple.
- Currency is a display label only. The tool never converts currency or validates exchange rates.

### Formula

```text
annualEnergyKwh = (idleWatts * hoursPerYear) / 1000
annualCost = annualEnergyKwh * ratePerKwh
```

Canonical example:

```text
idleWatts = 25
ratePerKwh = 0.16
hoursPerYear = 8760

annualEnergyKwh = (25 * 8760) / 1000 = 219
annualCost = 219 * 0.16 = 35.04
message = "USD 35.04/yr"
```

### Precision and display

- Core calculations use JavaScript `number` and return unrounded finite results.
- Human badge output rounds annual cost to exactly two decimal places using round-half-up for
  non-negative values: `Math.floor((value + Number.EPSILON) * 100 + 0.5) / 100`.
- Badge output always uses `.` as the decimal separator and no thousands separator.
- Badge output uses the uppercase currency code, not a locale-dependent currency symbol:
  `USD 35.04/yr`.
- JSON output includes unrounded `annualEnergyKwh` and `annualCost`, plus the exact displayed
  `message`.
- Never feed displayed or rounded values back into calculations.

### Validation limits

| Field          | Core/CLI                                          | Worker endpoint                                |
| -------------- | ------------------------------------------------- | ---------------------------------------------- |
| `idleWatts`    | finite number, `0..100000`                        | decimal query value, `0..100000`, max 12 chars |
| `ratePerKwh`   | finite number, `0..1000`                          | decimal query value, `0..1000`, max 12 chars   |
| `hoursPerYear` | finite number, `(0..8784]`, default `8760`        | fixed at `8760`; parameter rejected            |
| `currency`     | exactly three ASCII letters, normalized uppercase | same; default `USD`                            |
| `label`        | safe normalized text, default `homelab idle`      | same                                           |
| `color`        | approved named color or strict six-digit hex      | same                                           |

Numeric strings must use plain base-10 decimal notation. Reject exponent notation, signs other than
an optional leading `+`, hexadecimal, `Infinity`, `NaN`, whitespace, and trailing junk.

## 6. Public TypeScript API

The package name is `homelab-idle-cost-badge` and the binary is `homelab-idle-cost-badge`.

Approved root exports:

```ts
export interface IdleCostInput {
  idleWatts: number;
  ratePerKwh: number;
  hoursPerYear?: number;
  currency?: string;
}

export interface IdleCostResult {
  idleWatts: number;
  ratePerKwh: number;
  hoursPerYear: number;
  currency: string;
  annualEnergyKwh: number;
  annualCost: number;
  message: string;
}

export interface BadgeOptions extends IdleCostInput {
  label?: string;
  color?: BadgeColor;
}

export type BadgeColor = "green" | "blue" | "orange" | "red" | "gray" | `#${string}`;

export function calculateIdleCost(input: IdleCostInput): IdleCostResult;
export function renderBadge(options: BadgeOptions): string;
export function normalizeBadgeOptions(options: BadgeOptions): Required<BadgeOptions>;
export class InputValidationError extends Error {
  readonly issues: readonly { field: string; message: string }[];
}
```

Package exports:

```json
{
  ".": "./dist/index.js",
  "./worker": "./dist/worker/worker.js"
}
```

The Worker export is optional infrastructure, not part of the browser-safe root export.

## 7. Deterministic SVG Contract

### Visual shape

- Shields-style two-segment badge: left label and right annual-cost message.
- Fixed height: `20`.
- Total horizontal text padding: `10` pixels per segment.
- Minimum segment width: `20`; maximum total width: `600`.
- Rounded outer corners: radius `3`.
- Default label: `homelab idle`.
- Default message color: `green`; label background is fixed `#555`.
- Text color is fixed `#fff`; font declaration is fixed
  `Verdana,Geneva,DejaVu Sans,sans-serif`; font size is `11`.
- No animation, scripts, stylesheets, external references, embedded data, links, or metadata URLs.

### Deterministic sizing

Do not query fonts, use canvas, use DOM measurement, or depend on a renderer. Implement a committed
character-width table in `src/core/sizing.ts` for printable ASCII at the fixed font size.

- ASCII width is the sum of the table entries.
- Any accepted non-ASCII Unicode code point uses a fixed fallback width of `11`.
- Add `10` pixels total horizontal padding to each segment.
- Round each segment width up to the next integer.
- Clamp each segment to `20..300`; reject input whose unclamped width exceeds `300` rather than
  silently truncating it.
- The SVG `width` and `viewBox` are the exact sum of segment widths.

This is a stable layout estimate, not a claim that every platform uses identical font metrics.

### Safe text normalization and escaping

For `label`:

1. Require a string.
2. Normalize to Unicode NFC.
3. Trim leading/trailing ASCII whitespace and collapse internal ASCII whitespace runs to one space.
4. Require `1..32` Unicode code points after normalization.
5. Reject C0/C1 controls, DEL, line/paragraph separators, zero-width controls, bidi controls and
   overrides, unpaired surrogates, and Unicode noncharacters.
6. Escape XML text characters `&`, `<`, `>`, `"`, and `'`.

The renderer must build the complete SVG from fixed literals plus escaped text and validated colors.
It must never accept arbitrary attributes or raw SVG fragments.

### Color validation

Accepted named colors map to fixed hex values:

```text
green  -> #1f7a3d
blue   -> #005ea8
orange -> #9c4a00
red    -> #b42318
gray   -> #4b5563
```

Custom colors must match `^#[0-9a-fA-F]{6}$` and are normalized lowercase.
Named colors are selected to maintain at least WCAG AA `4.5:1` contrast with fixed white text.
Custom colors receive no contrast guarantee; CLI documentation and HTTP response documentation must
warn users to verify contrast.

### Accessibility

The root SVG must include:

- `role="img"`
- `aria-label="{escaped label}: {escaped message}"`
- a first-child `<title>` containing the same human-readable text

Generated Markdown must use meaningful alt text, never an empty alt. The README must show an HTML
example for users who need explicit link labels or fixed image dimensions.

## 8. CLI Contract

### Invocation

```bash
npx homelab-idle-cost-badge --watts 25 --rate 0.16
```

Required options:

| Option                                 | Meaning                                             |
| -------------------------------------- | --------------------------------------------------- |
| `--watts <number>`                     | Required idle wall power                            |
| `--rate <number>`                      | Required price per kWh                              |
| `--currency <code>`                    | Display currency code; default `USD`                |
| `--hours-per-year <number>`            | Default `8760`; unavailable in hosted endpoint URLs |
| `--label <text>`                       | Default `homelab idle`                              |
| `--color <name-or-hex>`                | Default `green`                                     |
| `--format <svg\|markdown\|html\|json>` | Default `svg`                                       |
| `--endpoint <https-url>`               | Base URL used only by Markdown/HTML output          |
| `--link <url>`                         | Wrap Markdown/HTML image in an explicit link        |
| `--no-link`                            | Emit unlinked Markdown/HTML                         |
| `--output <path>`                      | Write output atomically instead of stdout           |
| `--help`, `--version`                  | Standard informational output                       |

Rules:

- SVG/Markdown/HTML write only the requested artifact to stdout.
- JSON uses the exact versioned envelope below.
- Diagnostics go to stderr.
- No prompts, network access, telemetry, or implicit file reads.
- `--endpoint` and `--link` must be valid absolute HTTPS URLs with no userinfo.
- Markdown/HTML URL query values must use `URLSearchParams`.
- Markdown/HTML require `--endpoint`; they include all normalized Worker-supported query values.
- Markdown/HTML reject a non-default `--hours-per-year`, because the hosted endpoint cannot represent
  it.
- `--output` refuses to overwrite an existing file unless `--force` is supplied.
- Exit `0` success/help/version, `2` input/usage error, `3` output/write error, `1` unexpected error.

Exact JSON success shape:

```json
{
  "schemaVersion": 1,
  "input": {
    "idleWatts": 25,
    "ratePerKwh": 0.16,
    "hoursPerYear": 8760,
    "currency": "USD",
    "label": "homelab idle",
    "color": "green"
  },
  "result": {
    "idleWatts": 25,
    "ratePerKwh": 0.16,
    "hoursPerYear": 8760,
    "currency": "USD",
    "annualEnergyKwh": 219,
    "annualCost": 35.04,
    "message": "USD 35.04/yr"
  },
  "svg": "<svg>...</svg>"
}
```

JSON property order is part of deterministic CLI output. CLI failures never emit a JSON success
envelope; they follow the documented stderr and exit-code contract.

The default CLI `svg` output contains no backlink. Markdown and HTML output default to wrapping the
badge in `https://minipclab.com/` and must print a one-line stderr notice explaining `--no-link`.
The link choice must never alter the SVG itself.

## 9. Worker Endpoint Contract

The Worker is optional. Core and CLI releases must work without it.

### Routes

| Route                | Behavior                                                               |
| -------------------- | ---------------------------------------------------------------------- |
| `GET /v1/badge.svg`  | Return deterministic SVG                                               |
| `HEAD /v1/badge.svg` | Same headers/status as GET, empty body                                 |
| `GET /healthz`       | Return fixed `{"status":"ok"}` JSON; never include environment details |
| all others           | `404` JSON                                                             |

Example:

```text
GET /v1/badge.svg?watts=25&rate=0.16&currency=USD&label=homelab%20idle&color=green
```

Required query parameters: `watts`, `rate`.

Optional parameters: `currency`, `label`, `color`.

Reject unknown parameters, duplicate parameters, URL length over `2048` bytes, and requests with a
body. Allow at most five query entries. Supported methods are `GET`, `HEAD`, and `OPTIONS`.

### Responses

- Success: `200 image/svg+xml; charset=utf-8`.
- Validation error: `400 application/json; charset=utf-8` with versioned, field-safe issues.
- Unknown route: `404 application/json; charset=utf-8`.
- Unsupported method: `405 application/json; charset=utf-8` with
  `Allow: GET, HEAD, OPTIONS` for the badge route.
- Rate limited: `429 application/json; charset=utf-8` with `Retry-After: 60`.
- Configured rate limiter unavailable or missing trusted requester identity:
  `503 application/json; charset=utf-8`.
- Unexpected error: `500 application/json; charset=utf-8` with a fixed generic message.
- Never echo raw query strings, stack traces, internal binding names, or request headers.

Exact JSON error shape:

```json
{
  "schemaVersion": 1,
  "error": {
    "code": "INVALID_INPUT",
    "message": "Request validation failed.",
    "issues": [{ "field": "watts", "message": "Must be a decimal from 0 through 100000." }]
  }
}
```

Stable codes are `INVALID_REQUEST`, `INVALID_INPUT`, `NOT_FOUND`, `RATE_LIMITED`,
`SERVICE_UNAVAILABLE`, and `INTERNAL_ERROR`. Only validation responses contain non-empty `issues`;
all other responses use `issues: []`. `OPTIONS /v1/badge.svg` returns `204` with
`Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: GET, HEAD, OPTIONS`, and
`Access-Control-Max-Age: 86400`.

Required success headers:

```text
Cache-Control: public, max-age=86400, s-maxage=604800
Content-Security-Policy: default-src 'none'; sandbox
Cross-Origin-Resource-Policy: cross-origin
ETag: "<sha256-of-svg-bytes>"
X-Content-Type-Options: nosniff
```

CORS for the SVG route is `Access-Control-Allow-Origin: *`; no credentials are allowed.

### Canonical cache contract

- Normalize defaults, numbers, currency, label, and color before rendering and caching.
- Canonical number strings use the shortest non-exponent decimal representation.
- Cache key is the route plus normalized sorted query parameters:
  `color,currency,label,rate,watts`.
- Equivalent requests must produce byte-identical SVG, ETag, and cache key.
- Use Cloudflare Cache API for successful SVG responses only.
- Do not cache `400`, `404`, `429`, `500`, or `503` responses.
- Do not cache `405` responses.
- Honor `If-None-Match` with `304` and no body.
- Changing SVG bytes, normalization, or cache-key rules is a breaking contract.

### Privacy, abuse, and rate limiting

- No cookies, analytics, request-body storage, user accounts, or application-level request logs.
- Do not place IP addresses, headers, or raw request URLs in logs or error reports.
- Document that Cloudflare may retain infrastructure logs under the deployer's account settings.
- Enforce limits before rendering: URL length, query count, field length, numeric bounds, text
  safety, and output width.
- Configure a Cloudflare Rate Limiting binding for `/v1/badge.svg`: default 120 requests per 60
  seconds per trusted `CF-Connecting-IP` value. Pass only that value plus a fixed route identifier
  as the binding key; never log, return, or otherwise persist it.
- Document that Cloudflare Rate Limiting bindings are permissive/eventually consistent,
  location-local, and that IP-based limits can group legitimate users behind shared networks. This
  is abuse mitigation, not accurate accounting.
- `src/worker/rate-limit.ts` must fail closed with `503` when a configured binding errors. Local
  development may use a deterministic in-memory test adapter, never production global memory.
- Production requests missing trusted `CF-Connecting-IP` fail closed with `503`.
- `/healthz` receives a separate higher operational limit.
- Do not add origin fetches, KV writes, Durable Objects, or third-party services in v1.

## 10. Embedding and Backlink Policy

- Raw SVG never contains affiliate links, hidden links, scripts, tracking pixels, or external
  requests.
- The hosted endpoint must remain usable as a plain image without a backlink.
- CLI Markdown/HTML output may visibly wrap the badge in `https://minipclab.com/` by default because
  distribution is a product goal, but it must disclose the behavior on stderr and support
  `--no-link` and `--link`.
- README examples must show both linked and unlinked embeds.
- Alt text must identify the estimate and not use promotional text.
- Attribution must be transparent. Never inject hidden text, SEO keywords, or affiliate parameters.
- Forum users must follow the forum's signature and external-link rules.

## 11. Versioning and Release

- Public TypeScript APIs, CLI flags/output, JSON envelope, SVG bytes, route/query behavior, and cache
  normalization follow SemVer.
- Changes to golden SVG output require a Changeset and explicit fixture review.
- The npm package ships core and CLI; Worker deployment is separate.
- npm release workflow: CI passes -> Changesets version PR -> approved merge -> trusted publish ->
  GitHub release with provenance.
- Worker workflow: CI passes -> manual approval in the `production-worker` GitHub environment ->
  `wrangler deploy` -> smoke-test `/healthz` and one canonical badge -> record deployed package
  version.
- Never publish or deploy from an unreviewed pull request or expose Cloudflare tokens to forked PRs.
- Pin GitHub Actions by full commit SHA and review updates.

## 12. Definition of Done

The initial implementation is done only when:

- The exact planned tree exists and scope boundaries remain intact.
- Core cost calculation and SVG rendering are deterministic and browser/Node compatible.
- CLI contracts, exit codes, formats, overwrite behavior, and backlink controls work as documented.
- Optional Worker implements routes, validation, cache/ETag, CORS/CSP, privacy, and rate-limit
  contracts.
- Golden fixtures are explicitly reviewed and byte-stable on Linux CI.
- Security tests cover XML injection, attribute injection, control/bidi characters, malicious
  colors, oversized input, duplicate/unknown query parameters, and error redaction.
- Accessibility tests verify role, title, aria-label, meaningful embed alt text, and contrast of all
  named palettes.
- CI runs lint, typecheck, unit/integration/security/golden tests, coverage, package build, Worker
  build, and `pnpm pack --dry-run`.
- npm and Worker release workflows are documented and validated without publishing from a PR.
- README documents assumptions, embedding, backlinks, privacy, limitations, and adjacent-project
  boundaries.
- No product code or capability owned by ideas #2 or #12 has entered the project.
