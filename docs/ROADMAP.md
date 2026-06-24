# Roadmap

## Delivery Principle

Ship the deterministic offline core and CLI first. Treat the Cloudflare Worker as an optional
distribution adapter with stricter operational and abuse requirements, not as a prerequisite for
the package.

Do not add device data from idea #2 or TCO/break-even behavior from idea #12 in any phase.

## Implementation Status

| Phase | Title                            | Status   | Evidence                                                                                                            |
| ----- | -------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------- |
| 0     | Repository and Contract Baseline | Complete | Tree matches `docs/ARCHITECTURE.md`; strict TS, ESLint, Prettier, Vitest, Wrangler set up                           |
| 1     | Pure Cost and SVG Core           | Complete | `src/core/*` implemented; security, sizing, render tests in `tests/core/`; golden SVGs committed                    |
| 2     | CLI and npm Package              | Complete | `src/cli/*` implemented; CLI tests in `tests/cli/`; `pnpm pack --dry-run` produces the documented files             |
| 3     | Optional Cloudflare Worker       | Complete | `src/worker/*` implemented; handler, cache, rate-limit tests in `tests/worker/`; smoke tests in `deploy-worker.yml` |
| 4     | Release and Distribution         | Pending  | No npm publish, no production Worker deploy, no embed/launch artifacts yet                                          |

## Phase 0 - Repository and Contract Baseline

### Work

- Create the tree from `docs/ARCHITECTURE.md`.
- Configure strict TypeScript, ESLint, Prettier, Vitest, Changesets, package metadata, and Wrangler.
- Add license, contribution, security, issue templates, and initial CI workflow.
- Encode public types, validation constants, and documented defaults without adding extra features.

### Acceptance criteria

- `pnpm install --frozen-lockfile`, lint, typecheck, empty test harness, package build, and Worker
  build succeed on Node.js 22.
- Package exports and binary names match the specification.
- CI uses pinned Actions and exposes no release/deploy secrets to pull requests.
- No generated artifacts or secrets are committed.

## Phase 1 - Pure Cost and SVG Core

### Work

- Implement validation, normalization, cost calculation, display formatting, width table, XML
  escaping, and deterministic SVG rendering.
- Add core unit, boundary, security, accessibility, sizing, and golden tests.
- Document the limitations and stable output contract.

### Acceptance criteria

- Canonical input renders the reviewed `default-usd.svg` byte-for-byte.
- Equivalent normalized input produces identical SVG and result values.
- All documented invalid, hostile, Unicode, color, and size cases reject safely.
- Core has 100% required coverage and no runtime/platform dependencies.
- Raw SVG contains no external URL, backlink, script, arbitrary CSS, or hidden tracking.

## Phase 2 - CLI and npm Package

### Work

- Implement argument parsing, all output formats, HTTPS embed URL construction, backlink controls,
  exit codes, help/version, and atomic writes.
- Complete package build, bin/export metadata, Changesets, and npm release workflow.
- Add clean-environment packed-package smoke tests.

### Acceptance criteria

- All documented CLI commands and exit codes pass integration tests.
- stdout contains only requested artifacts and stderr contains only safe diagnostics/notices.
- Markdown/HTML default link behavior is transparent and `--no-link` works.
- Existing files cannot be overwritten without `--force`.
- Output paths containing `..` are rejected before any write.
- `pnpm pack --dry-run` contains only intended package files.
- A packed CLI works offline in a clean temporary project.

## Phase 3 - Optional Cloudflare Worker

### Work

- Implement explicit routes, query parsing, normalized cache keys, Cache API, ETag/304, required
  headers, CORS, safe errors, and rate-limit adapter.
- Configure a scoped production deploy workflow with manual environment approval.
- Document Cloudflare infrastructure-log caveat and operational settings.

### Acceptance criteria

- Worker tests cover every route, status, header, cache, ETag, abuse, redaction, and limiter
  contract.
- The Worker rejects unknown/duplicate/oversized/malformed input before rendering.
- Cache hits count against rate limits; configured limiter failures return `503`.
- Successful equivalent requests return byte-identical SVG and ETag.
- Production deploy requires manual approval and a least-privilege Cloudflare token.
- Post-deploy smoke tests verify `/healthz`, one badge, cache headers, and conditional `304`.

## Phase 4 - Release and Distribution

### Work

- Publish npm v1 through trusted publishing with provenance.
- Deploy the optional Worker after operational review.
- Add linked and unlinked embed examples to suitable MiniPCLab and open-source documentation.
- Create a small launch note that accurately describes assumptions and privacy.

### Acceptance criteria

- npm package, GitHub release, changelog, and provenance correspond to the same reviewed commit.
- Production Worker reports the deployed package version through release records, not the public
  health body.
- README/forum embeds render with meaningful alt text and obey host backlink rules.
- No affiliate parameter, hidden link, tracking request, or misleading "measured" claim appears.

## Post-v1 Maintenance

Allowed:

- Add approved named color palettes with contrast tests.
- Improve documentation, examples, error clarity, and platform compatibility.
- Fix calculations, escaping, cache behavior, or accessibility with appropriate SemVer treatment.
- Add adapters that consume the public core without changing its product boundary.

Requires a separate product decision:

- Browser form/widget
- New time periods or public Worker `hoursPerYear`
- Rate lookup, tariff models, carbon estimates, or monitoring
- Custom templates, arbitrary styling, fonts, logos, or SVG fragments
- Device wattage data or lookup from idea #2
- Hardware/cloud TCO or break-even from idea #12
- Accounts, saved badges, analytics, or persistent server-side state

## Definition of Done

The project is v1-complete when every phase acceptance criterion and the full Definition of Done in
[`docs/CONTRACTS.md`](CONTRACTS.md) is satisfied, release and deployment paths are proven, and no
adjacent-project capability has been absorbed.
