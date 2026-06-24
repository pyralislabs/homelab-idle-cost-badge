# Contributing

Thanks for your interest. This project has a tight scope (see `bootstrap.md` and `docs/`).

## Before You Start

- Read `bootstrap.md` — it is the implementation source of truth.
- Read `docs/CODE_STANDARDS.md` for implementation rules.
- Open an issue or discussion for significant changes before writing code.

## Development

```bash
pnpm install
pnpm check
```

## Pull Requests

- Keep changes narrowly scoped and reference the issue or discussion.
- Update tests and documentation with behavior changes.
- Add a Changeset for any user-visible change.

## Scope

This project is deliberately small. It owns deterministic idle-cost math, safe SVG rendering, an
`npx` CLI, and an optional stateless Cloudflare Worker. It does not own device wattage data, TCO
calculations, hardware comparisons, or browser UI.
