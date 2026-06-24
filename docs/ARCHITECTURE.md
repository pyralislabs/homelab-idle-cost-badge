# Architecture

This document explains how the project is shaped. The public contracts, validation limits, JSON
envelope, response headers, cache key format, and visual rules live in
[`docs/CONTRACTS.md`](CONTRACTS.md). Implementation rules for code review live in
[`docs/CODE_STANDARDS.md`](CODE_STANDARDS.md). Test strategy and coverage gates live in
[`docs/TESTING.md`](TESTING.md).

## System Shape

The project has one pure source of truth and two delivery adapters:

```text
TypeScript caller ----\
                        -> normalize + validate -> calculate -> size -> render SVG
CLI arguments --------/                                  |
                                                           -> format JSON/Markdown/HTML
HTTP request -> Worker parse/rate-limit/cache -----------/
```

The core owns every formula, normalization rule, display string, text-width estimate, XML escape,
and SVG byte. The CLI and Worker are adapters; neither may reimplement or modify badge logic.

## Repository Tree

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
|   |-- CONTRACTS.md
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
|   |   |-- args.test.ts
|   |   |-- cli.test.ts
|   |   |-- format.test.ts
|   |   |-- main.test.ts
|   |   `-- fixtures/
|   |       `-- expected-help.txt
|   |-- core/
|   |   |-- calculate.test.ts
|   |   |-- format.test.ts
|   |   |-- normalize.test.ts
|   |   |-- render.test.ts
|   |   |-- security.test.ts
|   |   |-- sizing.test.ts
|   |   `-- xml.test.ts
|   |-- golden/
|   |   |-- golden.test.ts
|   |   |-- default-usd.svg
|   |   |-- escaped-label.svg
|   |   |-- free-power.svg
|   |   `-- unicode-label.svg
|   `-- worker/
|       |-- cache.test.ts
|       |-- handler.test.ts
|       |-- rate-limit.test.ts
|       `-- worker.test.ts
|-- scripts/
|   `-- check-golden.mjs
|-- .editorconfig
|-- .gitignore
|-- .prettierignore
|-- .prettierrc
|-- AGENTS.md
|-- CHANGELOG.md
|-- CONTRIBUTING.md
|-- LICENSE
|-- README.md
|-- SECURITY.md
|-- eslint.config.js
|-- package.json
|-- pnpm-lock.yaml
|-- tsconfig.build.json
|-- tsconfig.json
|-- vitest.config.ts
|-- vitest.golden.ts
|-- wrangler.jsonc
`-- worker-configuration.d.ts
```

Generated artifacts must not be committed: `dist/`, `coverage/`, `*.tgz`, `*.tsbuildinfo`,
`.wrangler/`, generated `worker-configuration.d.ts`.

## Dependency Direction

```text
src/core       depends on no project layer and no platform API
src/cli        depends on core and Node standard APIs
src/worker     depends on core and Cloudflare Worker APIs
src/index.ts   exposes approved core contracts only
```

No core module may import from `cli` or `worker`. The CLI and Worker must not import each other.
`src/index.ts` is the only re-export surface for the npm root entry.

## Core Pipeline

### Normalize and validate

`normalizeBadgeOptions` converts approved defaults and canonical forms:

- currency to uppercase
- custom hex colors to lowercase
- label to trimmed, collapsed, NFC text
- omitted hours to `8760`

Validation occurs before calculation or rendering. Expected input errors become an
`InputValidationError` with stable field names and safe messages. Error messages must not contain
untrusted raw values.

### Calculate

`calculateIdleCost` validates its public input and returns unrounded annual energy and cost plus the
canonical display message. It performs no formatting based on locale or environment.

### Size

`sizing.ts` owns the committed printable-ASCII width table and non-ASCII fallback width. It computes
segment dimensions without a DOM, canvas, font file, or rendering engine. Width-table changes alter
golden SVG output and require explicit review and a Changeset.

### Render

`renderBadge` receives validated normalized options, calculates the result, sizes both segments, XML
escapes text, and combines fixed SVG literals into the final byte string.

Rendering invariants:

- same normalized input produces byte-identical output
- no timestamp, random ID, environment state, or object-order dependency
- no raw values enter attribute names, raw markup, CSS, or URL positions
- no external references, scripts, event handlers, or links
- accessible title and aria-label describe the result

## CLI Adapter

The CLI has three responsibilities:

1. Parse strings and flags into typed input.
2. Call the public core API.
3. Format or atomically write the requested artifact.

It does not fetch the hosted endpoint. `--endpoint` is only used to construct encoded Markdown/HTML
image URLs. The CLI must use `URL` and `URLSearchParams`, validate HTTPS, and keep diagnostics on
stderr.

Atomic output writes create a temporary sibling file, flush/close it, and rename it into place.
Existing files are protected unless `--force` is explicit. Output paths must not contain `..`
traversal segments. Temporary files are removed after a failed write when possible.

## Worker Adapter

The optional Worker performs this sequence:

```text
request
  -> method/path/body/URL-size checks
  -> query cardinality and duplicate/unknown key checks
  -> parse + normalize + validate
  -> rate-limit decision
  -> canonical cache key
  -> Cache API lookup / If-None-Match handling
  -> core render
  -> ETag + security/cache headers
  -> cache successful SVG response
```

Validation must run before cache lookup so malformed requests cannot create ambiguous cache keys.
Rate limiting occurs before rendering. Cache hits still count against rate limits to prevent the
endpoint from becoming an unrestricted request amplifier.

`src/worker/rate-limit.ts` defines a small interface around the Cloudflare Rate Limiting binding so
tests can supply a deterministic fake. Production combines a fixed route identifier with the
trusted `CF-Connecting-IP` header as the binding key, but never logs, returns, or otherwise persists
that value. Production must not use in-memory per-isolate counters.

The limit is best-effort abuse mitigation. Cloudflare Rate Limiting bindings are permissive,
eventually consistent, and location-local; an IP-based key can also group legitimate users behind a
shared network. It must not be described or used as accurate accounting.

## Cache Identity

The canonical Worker cache identity is:

```text
/v1/badge.svg?color=<normalized>&currency=<normalized>&label=<encoded>&rate=<canonical>&watts=<canonical>
```

Defaults are included. Keys are sorted exactly as shown. Unknown and duplicate parameters are
rejected rather than ignored. The canonical URL is internal; the response does not redirect users
to it.

The ETag is a quoted lowercase SHA-256 hex digest of the exact UTF-8 SVG bytes. A cache-key or SVG
byte change is user-visible because badges and conditional requests depend on it.

## Trust Boundaries

Untrusted:

- CLI arguments and output paths
- TypeScript values at runtime despite declared types
- URL path, method, headers, query names, query values, and duplicate parameters
- Cloudflare rate-limit binding responses and Cache API misses/errors

Trusted only after validation:

- normalized numbers, currency, label, and color
- fixed SVG literals
- fixed route and header constants

The Worker must not trust arbitrary forwarded IP headers. It may use Cloudflare's trusted
`CF-Connecting-IP` value only as the rate-limit binding key. Missing trusted identity fails closed
with `503`; identity is never logged, returned, or otherwise persisted by application code.

## Privacy and Failure Model

Expected user errors return safe structured issues. Unexpected errors produce a fixed generic
message and may be counted through privacy-preserving platform metrics, but must not log request
contents, IP addresses, headers, stack traces, or raw URLs.

The Worker has no mutable application state and no origin dependency. Cache failures may fall back
to rendering. A configured rate-limit binding failure returns `503`, because silently bypassing
abuse controls is not acceptable.

## Accessibility and Embedding

The SVG is an image with a `<title>`, `role="img"`, and `aria-label`. Badge text is high-contrast for
the fixed named palettes. Generated Markdown and HTML use meaningful alt text.

An embedded SVG cannot guarantee that every host exposes its internal title to assistive
technology. Embed examples therefore require descriptive external alt text. Link wrappers are
outside the SVG and must remain visible and optional.

## Architecture Decisions Requiring Approval

- Adding hardware/rate lookup, device data, comparisons, TCO, or break-even analysis
- Adding browser UI, accounts, saved state, telemetry, analytics, origin fetches, KV, or Durable
  Objects
- Adding runtime dependencies to core or CLI
- Adding arbitrary templates, styles, fonts, URLs, or SVG fragments
- Changing formulas, default annual hours, rounding, display strings, text limits, width table, SVG
  bytes, route/query contracts, cache identity, or backlink defaults
- Making Worker availability a requirement for core or CLI use
