# Public Contracts

This document is the canonical, machine-checkable description of every public contract the project
guarantees. Changes to anything in this file are user-visible and require a Changeset.

Anything not listed here is implementation detail and may change without notice.

## Package Layout

- npm package name: `homelab-idle-cost-badge`
- CLI binary: `homelab-idle-cost-badge`
- Runtime: Node.js 22 LTS or newer
- Module format: ESM
- License: MIT

Package `exports`:

```json
{
  ".": "./dist/index.js",
  "./worker": "./dist/worker/worker.js"
}
```

`./worker` is optional infrastructure for the Cloudflare Worker bundle and is not part of the
browser-safe root export.

## Cost Contract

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

Numeric strings must use plain base-10 decimal notation. The core rejects exponent notation, signs
other than an optional leading `+`, hexadecimal, `Infinity`, `NaN`, whitespace, and trailing junk.

## Public TypeScript API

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

`calculateIdleCost` and `normalizeBadgeOptions` re-validate their input and throw
`InputValidationError` on bad data; `renderBadge` validates through `normalizeBadgeOptions`.

## SVG Visual Contract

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

### Sizing

ASCII width is the sum of entries in the committed printable-ASCII width table in
`src/core/sizing.ts`. Any accepted non-ASCII Unicode code point uses a fixed fallback width of `11`.
Segment width is the ASCII/non-ASCII sum plus `10` total horizontal padding, rounded up. Each
segment is clamped to `20..300`; input whose unclamped width exceeds `300` is rejected rather than
silently truncated. The SVG `width` and `viewBox` are the exact sum of segment widths.

### Safe label normalization

For `label`:

1. Require a string.
2. Normalize to Unicode NFC.
3. Trim leading/trailing ASCII whitespace and collapse internal ASCII whitespace runs to one space.
4. Require `1..32` Unicode code points after normalization.
5. Reject C0/C1 controls, DEL, line/paragraph separators, zero-width controls, bidi controls and
   overrides, unpaired surrogates, and Unicode noncharacters.
6. Escape XML text characters `&`, `<`, `>`, `"`, and `'` when interpolating into the SVG.

The renderer builds the complete SVG from fixed literals plus escaped text and validated colors. It
never accepts arbitrary attributes or raw SVG fragments.

### Color validation

Accepted named colors map to fixed hex values:

```text
green  -> #1f7a3d
blue   -> #005ea8
orange -> #9c4a00
red    -> #b42318
gray   -> #4b5563
```

Custom colors must match `^#[0-9a-fA-F]{6}$` and are normalized lowercase. Named colors are
selected to maintain at least WCAG AA `4.5:1` contrast with fixed white text. Custom colors receive
no contrast guarantee; CLI and HTTP response documentation warns users to verify contrast.

### Accessibility

The root SVG includes:

- `role="img"`
- `aria-label="{escaped label}: {escaped message}"`
- a first-child `<title>` containing the same human-readable text

Generated Markdown uses meaningful alt text, never an empty alt. The README shows an HTML example
for users who need explicit link labels or fixed image dimensions.

## CLI Contract

### Invocation

```bash
npx homelab-idle-cost-badge --watts 25 --rate 0.16
```

### Flags

| Flag                                   | Meaning                                             |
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
| `--force`                              | Allow overwriting an existing `--output` file       |
| `--help`, `--version`                  | Standard informational output                       |

### Behavior

- SVG/Markdown/HTML write only the requested artifact to stdout.
- JSON uses the exact versioned envelope below.
- Diagnostics go to stderr.
- No prompts, network access, telemetry, or implicit file reads.
- `--endpoint` and `--link` must be valid absolute HTTPS URLs with no userinfo.
- Markdown/HTML URL query values use `URLSearchParams`.
- Markdown/HTML require `--endpoint`; they include all normalized Worker-supported query values.
- Markdown/HTML reject a non-default `--hours-per-year`, because the hosted endpoint cannot represent
  it.
- `--output` refuses to overwrite an existing file unless `--force` is supplied.
- `--output` paths must not contain `..` traversal segments; absolute and simple relative paths are
  allowed.

### Exit codes

| Code | Meaning                          |
| ---- | -------------------------------- |
| 0    | Success, help, or version output |
| 2    | Input/usage error                |
| 3    | Output/write error               |
| 1    | Unexpected error                 |

### JSON success envelope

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

### Backlink default

The default CLI `svg` output contains no backlink. Markdown and HTML output default to wrapping the
badge in `https://minipclab.com/` and print a one-line stderr notice explaining `--no-link`. The
link choice never alters the SVG itself.

## Worker Endpoint Contract

The Worker is optional. Core and CLI releases must work without it.

### Routes

| Route                   | Behavior                                                               |
| ----------------------- | ---------------------------------------------------------------------- |
| `GET /v1/badge.svg`     | Return deterministic SVG                                               |
| `HEAD /v1/badge.svg`    | Same headers/status as GET, empty body                                 |
| `OPTIONS /v1/badge.svg` | 204 with CORS preflight headers                                        |
| `GET /healthz`          | Return fixed `{"status":"ok"}` JSON; never include environment details |
| `HEAD /healthz`         | Same as GET with empty body                                            |
| All others              | `404` JSON                                                             |

Required query parameters: `watts`, `rate`. Optional parameters: `currency`, `label`, `color`.
Reject unknown parameters, duplicate parameters, URL length over `2048` bytes, and requests with a
body. Allow at most five query entries. Supported methods are `GET`, `HEAD`, and `OPTIONS`.

Example:

```text
GET /v1/badge.svg?watts=25&rate=0.16&currency=USD&label=homelab%20idle&color=green
```

### Response status codes

| Status | Meaning                                                                 |
| ------ | ----------------------------------------------------------------------- |
| 200    | Success SVG                                                             |
| 204    | `OPTIONS /v1/badge.svg` preflight                                       |
| 304    | `If-None-Match` matches cached ETag, empty body                         |
| 400    | Validation error or body on GET/HEAD                                    |
| 404    | Unknown route                                                           |
| 405    | Unsupported method on a known route                                     |
| 429    | Rate limit exceeded (`Retry-After: 60`)                                 |
| 503    | Configured rate limiter missing/unavailable, or trusted identity absent |
| 500    | Unexpected error with fixed generic message                             |

### Success headers

```text
Content-Type: image/svg+xml; charset=utf-8
Cache-Control: public, max-age=86400, s-maxage=604800
Content-Security-Policy: default-src 'none'; sandbox
Cross-Origin-Resource-Policy: cross-origin
ETag: "<sha256-of-svg-bytes>"
X-Content-Type-Options: nosniff
Access-Control-Allow-Origin: *
```

`OPTIONS /v1/badge.svg` returns `204` with
`Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: GET, HEAD, OPTIONS`, and
`Access-Control-Max-Age: 86400`.

CORS for the SVG route is wildcard-only and never includes credentials. Responses never echo raw
query strings, stack traces, internal binding names, or request headers.

### JSON error envelope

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
all other responses use `issues: []`.

### Cache contract

- Normalize defaults, numbers, currency, label, and color before rendering and caching.
- Canonical number strings use the shortest non-exponent decimal representation.
- Cache key is the route plus normalized sorted query parameters:
  `/v1/badge.svg?color=<n>&currency=<n>&label=<encoded>&rate=<n>&watts=<n>`.
- Equivalent requests must produce byte-identical SVG, ETag, and cache key.
- Use Cloudflare Cache API for successful SVG responses only.
- Do not cache `400`, `404`, `429`, `500`, or `503` responses.
- Do not cache `405` responses.
- Honor `If-None-Match` with `304` and no body.
- Changing SVG bytes, normalization, or cache-key rules is a breaking contract.

### Privacy, abuse, and rate limiting

- No cookies, analytics, request-body storage, user accounts, or application-level request logs.
- Do not place IP addresses, headers, or raw request URLs in logs or error reports.
- Cloudflare may retain infrastructure logs under the deployer's account settings; this is outside
  the application's control.
- Enforce limits before rendering: URL length, query count, field length, numeric bounds, text
  safety, and output width.
- Configure a Cloudflare Rate Limiting binding for `/v1/badge.svg`: default 120 requests per 60
  seconds per trusted `CF-Connecting-IP` value. Pass only that value plus a fixed route identifier
  as the binding key; never log, return, or otherwise persist it.
- Cloudflare Rate Limiting bindings are permissive/eventually consistent, location-local, and
  IP-based limits can group legitimate users behind shared networks. This is abuse mitigation, not
  accurate accounting.
- `src/worker/rate-limit.ts` fails closed with `503` when a configured binding errors. Local
  development may use a deterministic in-memory test adapter, never production global memory.
- Production requests missing trusted `CF-Connecting-IP` fail closed with `503`.
- `/healthz` receives a separate higher operational limit.
- No origin fetches, KV writes, Durable Objects, or third-party services in v1.

## Embedding and Backlink Policy

- Raw SVG never contains affiliate links, hidden links, scripts, tracking pixels, or external
  requests.
- The hosted endpoint must remain usable as a plain image without a backlink.
- CLI Markdown/HTML output may visibly wrap the badge in `https://minipclab.com/` by default because
  distribution is a product goal, but it must disclose the behavior on stderr and support
  `--no-link` and `--link`.
- README examples show both linked and unlinked embeds.
- Alt text must identify the estimate and not use promotional text.
- Attribution must be transparent. Never inject hidden text, SEO keywords, or affiliate parameters.
- Forum users must follow the forum's signature and external-link rules.

## Versioning and Release

- Public TypeScript APIs, CLI flags/output, JSON envelope, SVG bytes, route/query behavior, and
  cache normalization follow SemVer.
- Changes to golden SVG output require a Changeset and explicit fixture review.
- The npm package ships core and CLI; Worker deployment is separate.
- npm release workflow: CI passes -> Changesets version PR -> approved merge -> trusted publish
  with provenance -> GitHub release.
- Worker workflow: CI passes -> manual approval in the `production-worker` GitHub environment ->
  `wrangler deploy` -> smoke-test `/healthz` and one canonical badge -> record deployed package
  version.
- Never publish or deploy from an unreviewed pull request or expose Cloudflare tokens to forked
  PRs.
- Pin GitHub Actions by full commit SHA and review updates.

## Definition of Done

The project is v1-complete only when:

- The planned tree exists and scope boundaries remain intact.
- Core cost calculation and SVG rendering are deterministic and browser/Node compatible.
- CLI contracts, exit codes, formats, overwrite behavior, and backlink controls work as documented.
- Optional Worker implements routes, validation, cache/ETag, CORS/CSP, privacy, and rate-limit
  contracts.
- Golden fixtures are explicitly reviewed and byte-stable on Linux CI.
- Security tests cover XML injection, attribute injection, control/bidi characters, malicious
  colors, oversized input, duplicate/unknown query parameters, and error redaction.
- Accessibility tests verify role, title, aria-label, meaningful embed alt text, and contrast of
  all named palettes.
- CI runs lint, typecheck, unit/integration/security/golden tests, coverage, package build, Worker
  build, and `pnpm pack --dry-run`.
- npm and Worker release workflows are documented and validated without publishing from a PR.
- README documents assumptions, embedding, backlinks, privacy, limitations, and adjacent-project
  boundaries.
- No product code or capability owned by adjacent ideas (#2 device data, #12 TCO) has entered the
  project.
