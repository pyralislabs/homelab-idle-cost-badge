# Testing

## Test Strategy

The highest risks are incorrect cost claims, unstable SVG bytes, injection through labels/colors,
ambiguous Worker cache behavior, and silent scope drift. Tests must cover contracts rather than only
implementation branches.

Use Vitest for unit and integration tests. Worker tests run with deterministic fake bindings
supplied through `InMemoryRateLimiter` and a tracking `CacheStore`; production platform bindings
are not exercised in unit tests.

The current set of suites under `tests/`:

- `tests/core/` — cost calculation, normalization, sizing, SVG/HTML/XML escaping, security cases
- `tests/cli/` — argument parsing, format helpers, the in-process CLI runner, and spawned
  `dist/cli/main.js` smoke tests
- `tests/golden/` — byte-exact SVG comparison against committed fixtures
- `tests/worker/` — handler, cache store, rate-limit adapter, and Worker entry point

## Required Test Suites

### Cost calculation

Cover:

- canonical `25 W`, `0.16 USD/kWh`, `8760 h` result
- zero watts, zero rate, and maximum allowed values
- custom leap-year-like `8784` hours in core/CLI
- fractional watts and fractional rates
- round-half-up display boundaries
- finite-number rejection, including `NaN` and infinities
- every lower/upper bound and just-outside-bound case
- currency normalization and malformed currency rejection
- proof that unrounded values remain in JSON/core results

### Normalization and safe text

Cover:

- defaults and canonical normalized output
- NFC-equivalent labels producing identical output
- ASCII whitespace trim/collapse
- code-point length, including astral Unicode
- rejection of C0/C1, DEL, line/paragraph separators, zero-width controls, bidi controls,
  overrides, unpaired surrogates, and noncharacters
- empty and overlong labels
- all XML escape characters together and separately
- named and custom color normalization
- malicious colors containing quotes, spaces, CSS, URLs, or event-handler fragments

### Sizing

Cover:

- every printable ASCII width-table entry
- fallback width for accepted non-ASCII code points
- segment padding, ceiling, minimum, and maximum behavior
- rejection before silent truncation when an unclamped segment exceeds maximum width
- exact total width/viewBox relationship
- no dependence on locale, DOM, canvas, or fonts

### Rendering

Assert:

- byte-identical output for repeated and equivalent normalized inputs
- fixed attribute order and required SVG namespace/viewBox/height/width
- first-child `<title>`, `role="img"`, and correct `aria-label`
- safe escaped label and message in every output location
- no `script`, event attributes, external references, links, data URIs, or stylesheet imports
- every named palette has at least WCAG AA `4.5:1` contrast with fixed white text
- raw SVG never contains MiniPCLab, affiliate parameters, or network URLs

### CLI

Cover:

- every required flag, default, format, and exit code
- stable help fixture and version output
- stdout/stderr separation
- SVG, Markdown, HTML, and versioned JSON output
- Markdown/HTML default link notice, `--no-link`, and custom `--link`
- URL encoding through `URLSearchParams`
- rejection of non-HTTPS endpoint/link URLs and URLs with userinfo
- atomic output write, overwrite refusal, `--force`, and cleanup after failure
- output-path `..` traversal rejection
- no prompts, network access, or implicit file reads

### Worker

Cover:

- GET and HEAD success, health response, OPTIONS behavior, and 404
- method, body, route, URL-length, query-count, unknown-key, and duplicate-key rejection
- exact success, validation, rate-limit, unavailable, and unexpected-error headers/bodies
- fixed `8760` hours and rejection of `hoursPerYear`
- canonical cache key ordering/default inclusion and equivalent-input identity
- cache hit/miss behavior and success-only caching
- ETag digest, `If-None-Match`, and bodyless `304`
- required CSP, CORS, CORP, nosniff, content type, and cache headers
- rate limiting before rendering, including cache hits
- closed `503` behavior on configured limiter failure
- closed `503` behavior when trusted `CF-Connecting-IP` is absent
- closed `503` behavior when the `RATE_LIMITER` binding is missing from the Worker environment
- binding-key construction without logging, returning, or persisting requester identity
- error redaction: no raw query, label, headers, binding names, IP, or stack trace

## Golden SVG Tests

The committed fixtures are:

| Fixture             | Purpose                                    |
| ------------------- | ------------------------------------------ |
| `default-usd.svg`   | Canonical default label/color and cost     |
| `escaped-label.svg` | XML metacharacters remain text, not markup |
| `free-power.svg`    | Zero-cost boundary                         |
| `unicode-label.svg` | NFC and fallback-width behavior            |

Golden tests compare exact UTF-8 bytes, including whitespace and final newline policy, using
`vitest run --config vitest.golden.ts`. Ordinary tests and CI must never rewrite fixtures.

To intentionally change fixtures:

1. Make the contract change and add a Changeset.
2. Generate candidates with a separate explicit developer command.
3. Inspect the rendered image and raw diff.
4. Verify accessibility and security assertions.
5. Commit the reviewed fixture changes.

## Security Regression Corpus

Maintain table-driven hostile cases including:

```text
<script>alert(1)</script>
"><script>alert(1)</script>
&quot; onload=&quot;alert(1)
url(https://attacker.example/x)
javascript:alert(1)
labels with bidi override and zero-width controls
very long ASCII and non-ASCII labels
duplicate watts/rate parameters
exponent, hex, Infinity, NaN, whitespace, and trailing-junk numbers
```

Tests must assert rejection or safe text rendering, not merely absence of a thrown exception.

## Coverage Gates

Thresholds are enforced by `vitest.config.ts` via `pnpm test:coverage`. The current minimums are:

| Area            | Statements | Branches | Functions | Lines |
| --------------- | ---------- | -------- | --------- | ----- |
| `src/core/**`   | 90         | 90       | 90        | 95    |
| `src/cli/**`    | 80         | 75       | 80        | 80    |
| `src/worker/**` | 90         | 85       | 90        | 90    |
| global          | 85         | 80       | 85        | 85    |

Bumping these thresholds requires either raising the underlying coverage or updating
`vitest.config.ts` together with this section in the same change. Coverage numbers do not replace
required boundary, golden, accessibility, and security cases.

## CI Matrix and Gates

Required pull-request CI:

1. Install with frozen `pnpm-lock.yaml`.
2. Lint and formatting check.
3. Typecheck.
4. Unit/integration/security tests with coverage.
5. Golden byte comparison.
6. npm package build and `pnpm pack --dry-run`; inspect included files.
7. Worker build and configuration validation.
8. Secret-free local Worker smoke test for `/healthz` and a canonical badge.

Run the main suite on Node.js 22 on Linux. A small Node.js 24 compatibility job may be non-blocking
until it becomes the supported baseline.

Release and deploy workflows must depend on the same required CI results and must never execute with
secrets for forked pull requests.

## Manual Release Checks

Before first npm publish:

- inspect packed files, executable bin, package exports, license, README, and provenance settings
- run the packed CLI in a clean temporary project
- compare its canonical SVG against the committed golden fixture

Before first Worker production deploy:

- review Cloudflare route, rate-limit binding, log retention, and token scope
- confirm no preview secrets are available to untrusted PRs
- smoke-test cache headers, ETag/304, CORS, error redaction, and `429`
- verify an embed works in a README-like Markdown renderer and an HTML page
