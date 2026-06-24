# AGENTS.md

These instructions apply to the entire `homelab-idle-cost-badge` project.

## Start Here

Read, in order:

1. `README.md`
2. `docs/CONTRACTS.md` — public contracts and exact guarantees (formulas, validation limits,
   JSON envelope, SVG rules, CLI flags, Worker routes, cache key)
3. `docs/ARCHITECTURE.md` — system shape, dependency direction, pipeline, trust boundaries
4. `docs/CODE_STANDARDS.md` — implementation and review rules
5. `docs/TESTING.md` — required unit, golden, security, and Worker tests
6. `docs/ROADMAP.md` — phases, current status, and acceptance criteria

[`docs/CONTRACTS.md`](docs/CONTRACTS.md) is the implementation source of truth. Do not silently
change its formulas, public contracts, validation limits, SVG bytes, route/query behavior, cache
identity, or backlink defaults.

## Scope

This project owns deterministic annual idle-cost math, safe SVG badge rendering, an `npx` CLI, and
an optional stateless Cloudflare Worker badge endpoint.

It does not own:

- Idea #2: device wattage datasets, device lookup, comparisons, utilization, or schedules
- Idea #12: hardware/cloud TCO, purchase prices, depreciation, break-even, or recommendations
- Hardware measurement, monitoring, electricity-rate lookup, or a browser calculator

Ask before adding any of those capabilities.

## Implementation Rules

- Use strict TypeScript, ESM, and explicit units in names.
- Keep `src/core/` pure, deterministic, and independent of Node, DOM, Worker, network, locale,
  clock, random, and environment state.
- Validate every external input at its boundary and again in approved public core functions.
- Return unrounded core numbers. Apply the documented rounding only in presentation formatting.
- Build SVG only from fixed literals, normalized values, validated colors, and XML-escaped text.
- Never accept raw SVG, arbitrary attributes, CSS, fonts, URLs, or templates.
- Preserve byte-identical output for equivalent normalized inputs.
- Do not add runtime dependencies to core or CLI without explicit approval.
- Add a Changeset for user-visible behavior, public API, CLI, SVG, HTTP, cache, or release changes.

## Worker Rules

- The Worker is optional; core and CLI must remain fully usable without deployment.
- Keep the Worker stateless and free of origin fetches, cookies, analytics, KV writes, and user
  accounts.
- Do not log IP addresses, raw URLs, headers, inputs, or stack traces.
- Reject unknown/duplicate parameters, bodies, oversized URLs, and invalid values before rendering.
- Cache successful normalized SVG responses only.
- Preserve documented CSP, CORS, ETag, cache, privacy, and rate-limit behavior.

## Verification

Before declaring implementation work complete, run:

```bash
pnpm lint
pnpm typecheck
pnpm test:coverage
pnpm test:golden
pnpm build
pnpm pack --dry-run
```

For Worker changes, also run Worker integration tests and a local smoke test. Report commands that
could not run.

## Change Discipline

- Keep changes narrowly scoped and update docs/tests with behavior.
- Never rewrite golden fixtures automatically during ordinary test runs.
- Never commit generated output, secrets, Wrangler state, coverage, or packed archives.
- Do not weaken input limits, escaping, cache normalization, privacy, or rate limiting for
  convenience.
- Do not remove transparent MiniPCLab backlink behavior without an explicit product decision.
