# Code Standards

This document is the implementation rulebook. The public contracts are in
[`docs/CONTRACTS.md`](CONTRACTS.md). Test gates are in [`docs/TESTING.md`](TESTING.md).

## Language and Modules

- Use strict TypeScript and ESM.
- Target Node.js 22 for CLI/build tooling and the Cloudflare Workers runtime for Worker code.
- Use `unknown` at untrusted boundaries and narrow it explicitly.
- Do not use `any`, non-null assertions, unchecked casts, or `@ts-ignore` without a documented,
  reviewed reason.
- Prefer small named pure functions over classes. The documented typed error is the main class.
- Export only contracts listed in [`docs/CONTRACTS.md`](CONTRACTS.md).

## Determinism

- Core behavior must not read the clock, locale, environment, filesystem, network, random source,
  DOM, canvas, installed fonts, or platform-specific APIs.
- Do not use `Intl` for badge output.
- Sort any serialized keys explicitly.
- Do not depend on object insertion order for public output.
- Keep SVG literals and attribute order stable.
- Never update golden files as a side effect of `test`, `check`, or CI.

## Units, Names, and Math

- Include units in identifiers: `idleWatts`, `ratePerKwh`, `hoursPerYear`, `annualEnergyKwh`.
- Keep unrounded results inside the core calculation result.
- Apply the specified non-negative round-half-up rule only when building the display message.
- Do not add hidden correction factors or estimate uncertainty that is not represented in the
  public contract.
- Document any numeric bound beside its validation rule and test the boundary.

## Input Validation

- Validate public TypeScript inputs at runtime.
- CLI and Worker adapters parse strings, then call core validation.
- Reject malformed values; do not silently coerce, truncate, clamp, or ignore them.
- Error issue fields are stable machine-readable names.
- Error messages explain the constraint without echoing raw input.
- Reject duplicate and unknown Worker query parameters.
- Preserve the documented difference between CLI/core custom hours and the Worker's fixed `8760`.

## SVG and Text Safety

- Construct SVG from fixed literals plus approved escaped values.
- Keep XML escaping in one core helper and test every escapable character.
- Reject unsafe Unicode before escaping.
- Iterate Unicode code points, not UTF-16 code units, when counting label length and estimating
  non-ASCII width.
- Never use `innerHTML`, XML parsers with entity expansion, user CSS, user fonts, data URIs, or raw
  markup.
- Colors must pass the named palette or strict hex validator before entering an attribute.
- Security protections are contracts, not implementation details; weakening them requires approval.

## CLI

- Keep stdout artifact-only and stderr diagnostic-only.
- Avoid prompts and network calls.
- Use Node standard APIs for parsing URLs and atomic file writes.
- Treat output paths as user-controlled. Refuse overwrite by default and reject `..` traversal
  segments.
- Do not include stack traces unless a future explicit debug contract is approved.
- Keep help output stable and covered by a fixture.

## Worker

- Keep route handling explicit. Do not introduce a web framework in v1.
- Return explicit content types and the required security/cache headers.
- Use `crypto.subtle.digest` for ETags.
- Cache only successful SVG responses.
- Do not log requests or include raw input in errors.
- Keep CORS wildcard-only and credential-free for the public image route.
- Rate-limit before rendering, including cache hits.
- Use platform bindings through narrow interfaces so tests do not depend on live Cloudflare state.

## Dependencies

- Core and CLI have zero runtime dependencies.
- Development dependencies must be justified, pinned through the lockfile, and covered by
  Dependabot or equivalent updates.
- Worker uses Cloudflare platform APIs only in v1.
- Do not add packages for functionality available clearly in standard APIs.

## Documentation and Changes

- Update docs and tests in the same change as behavior.
- Add a Changeset for public API, CLI, JSON, SVG, HTTP, cache, backlink, or release changes.
- Treat golden fixture changes as human-review-required product changes.
- Use concise comments for non-obvious security, normalization, or deterministic-output decisions.
- Do not copy device data, formulas, or TCO logic from adjacent ideas into this repo.

## CI and Review

Pull requests must pass:

```bash
pnpm lint
pnpm typecheck
pnpm test:coverage
pnpm test:golden
pnpm build
pnpm pack --dry-run
```

Reviews must explicitly inspect:

- changes to formulas, rounding, validation bounds, Unicode handling, escaping, colors, or sizing
- changed golden SVG bytes and accessibility attributes
- CLI stdout/stderr, links, output overwrite behavior, and JSON schema
- Worker cache identity, headers, rate limiting, privacy, and error redaction
- scope drift toward ideas #2 or #12

## Commit Hygiene

- Do not commit `dist/`, coverage, `.wrangler/`, generated Worker types, or packed archives.
- Never commit npm, GitHub, or Cloudflare tokens.
- Keep unrelated refactors out of security- or golden-output changes.
- Pin GitHub Actions by full commit SHA.
