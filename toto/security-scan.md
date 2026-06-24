# Repository Security Scan

**Scan date:** 2026-06-23
**Repository:** homelab-idle-cost-badge (`/media/mData/projects/git-projects/homelab-idle-cost-badge`)
**Scope:** Full repository
**Overall risk:** Low

## Executive Summary

This project is a deterministic TypeScript library, CLI, and optional Cloudflare Worker that generates SVG badges for estimated homelab idle electricity cost. The codebase follows strong security practices: input validation at every boundary, proper XML/HTML output encoding, strict TypeScript with no `any`, a restrictive Content Security Policy (`default-src 'none'; sandbox`), and explicit rejection of malicious inputs.

**Risk counts:**

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 3 |
| Informational | 4 |

**Most urgent remediation actions:**

1. Unpin GitHub Actions at version tags (supply-chain risk) — pin by full commit SHA
2. Upgrade transitive dependency `js-yaml` (CVE-2026-53550, moderate DoS)
3. Validate `--output` path in CLI to prevent directory traversal

## Scan Coverage and Methodology

**Files and systems reviewed:** All 57 tracked source, test, config, documentation, and CI/CD files. Excluded: `.git/`, `node_modules/`, `dist/`, `coverage/`, `.pnpm-store/`, `.wrangler/`.

**Commands and scanners executed:**

| Tool | Command | Status |
|------|---------|--------|
| pnpm audit | `pnpm audit --json` | Executed |
| pnpm outdated | `pnpm outdated --format json` | Executed |
| pnpm ls | `pnpm ls --depth=0` | Executed |
| Ripgrep (secrets) | `rg` with 15+ credential patterns | Executed |
| Ripgrep (source audit) | `rg` for CWE patterns | Executed |
| File system scan | `find` for credential files | Executed |
| Gitleaks | `gitleaks` | Not installed |
| TruffleHog | `trufflehog` | Not installed |
| Semgrep | `semgrep` | Not installed |
| OSV / NVD | Web fetch for current versions | Executed |

**External sources consulted:** npm registry (via `pnpm audit`/`pnpm outdated`), GitHub Advisory Database (via pnpm audit), Node.js release schedule (via web fetch).

## Technology and Version Inventory

| Technology | Detected version | Current stable/LTS | Support status | Evidence/source |
|------------|-----------------|-------------------|----------------|-----------------|
| Node.js | >=22.0.0 (engine) | 22.14.0 (LTS) | ✅ Supported (LTS until April 2027) | `package.json`, `node --version` |
| TypeScript | ^5.8.3 (installed 5.9.3) | 6.0.3 | ✅ Supported (pre-major) | `package.json`, npm |
| pnpm | 10.33.3 | 10.33.3 / 11.9.0 | ✅ Supported (v11 available as major upgrade) | `package.json` |
| Vitest | ^4.1.9 | 4.1.9 | ✅ Supported | `package.json` |
| Wrangler | ^4.104.0 | 4.104.0 | ✅ Supported | `package.json` |
| ESLint | ^9.24.0 (installed 9.39.4) | 10.5.0 | ✅ Supported (v10 available) | `package.json` |
| Prettier | ^3.8.4 | 3.8.4 | ✅ Supported | `package.json` |
| Changesets | ^2.31.0 | 2.31.0 | ✅ Supported | `package.json` |
| Cloudflare Workers | — | — | ✅ Supported platform | `wrangler.jsonc` |

## Critical Findings

No confirmed findings.

## High Findings

No confirmed findings.

## Medium Findings

### SEC-MED-001: Transitive dependency `js-yaml` has moderate DoS vulnerability

**Category/CWE:** CWE-407 (Inefficient Algorithmic Complexity)
**Evidence:** `pnpm audit --json` → advisory 1120792 → `package.json > @changesets/cli > @manypkg/get-packages > read-yaml-file > js-yaml@3.14.2`
**Installed:** `js-yaml@3.14.2` (transitive via `@changesets/cli`)
**Fixed version:** `>=4.2.0`
**Advisory/CVE:** GHSA-h67p-54hq-rp68 / CVE-2026-53550
**CVSS:** 5.3 (AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:L)
**Attack scenario:** A crafted YAML document with repeated merge aliases causes quadratic CPU consumption during parsing. This is exploitable if an attacker can supply a YAML file to `@changesets/cli` processing (development-time attack surface only — not reachable at runtime in the published package).
**Impact:** Denial of service in local development or CI environments that process untrusted YAML through Changesets.
**Reachability:** Not reachable in the published npm package. Only exploitable during development via `pnpm changeset` or CI workflows that process PR-submitted Changeset files.
**Recommendation:** Update `@changesets/cli` to a version that depends on `js-yaml@>=4.2.0`, or add a `pnpm.overrides` entry in `package.json` to force `js-yaml@>=4.2.0`.
**Verification:** Confirmed via `pnpm audit --json` output.

## Low Findings

### SEC-LOW-001: CLI `--output` path not validated for directory traversal

**Category/CWE:** CWE-22 (Path Traversal)
**Evidence:**
- `src/cli/args.ts:61-62` — `case "--output": args.output = argv[++i];`
- `src/cli/main.ts:56-59` — `atomicWrite` writes to the unvalidated path
- `src/cli/main.ts:178` — `await atomicWrite(args.output, svg);`
**Attack scenario:** A user passes `--output ../../etc/cron.d/evil` to write outside the working directory to a system location. The path is never normalized or validated.
**Impact:** Low — the CLI runs with the user's own permissions. The user could equally use shell redirects (`> ../../etc/evil.svg`) to the same effect. Not a sandbox escape or privilege escalation.
**Recommendation:** Normalize the output path with `path.resolve()` and optionally reject paths containing `..` or absolute paths that escape the intended output directory. Add a check that `args.force` is honored before overwriting.
**Verification:** Source code review confirmed no path validation exists.

### SEC-LOW-002: HTML `href` and `alt` values not escaped in `formatHtml`

**Category/CWE:** CWE-79 (Cross-Site Scripting) — defense-in-depth
**Evidence:**
- `src/cli/format.ts:48` — `` <img src="${url.replace(/&/g, "&amp;")}" alt="${alt}" /> `` — `alt` not HTML-escaped
- `src/cli/format.ts:50` — `` `<a href="${link}">${img}</a>` `` — `link` not HTML-escaped
**Attack scenario:** If `result.message` or `link` contained a `"` or `&`, it could break out of the HTML attribute. Both values are validated upstream:
- `result.message` is `"USD 35.04/yr"` format (only alphanumeric, space, `.`, `/`)
- `link` validated as HTTPS URL without userinfo via `new URL()` + protocol/credentials check
**Impact:** Very low — no exploitable injection path due to existing validation gates. Defense-in-depth improvement.
**Recommendation:** HTML-escape `alt` and `link` values before interpolation. Use `escapeHtml` (or a dedicated function) for `&`, `<`, `>`, `"`, `'`.
**Verification:** Source code review confirmed escaping is absent in these two locations.

### SEC-LOW-003: `--force` CLI flag parsed but never checked before file overwrite

**Category/CWE:** CWE-783 (Operator Precedence Logic Error) / logic bug
**Evidence:**
- `src/cli/args.ts:64-65` — `case "--force": args.force = true; break;` — correctly parsed
- `src/cli/main.ts:56-59, 167, 178, 199, 209` — `atomicWrite` always overwrites — `args.force` is never checked
**Attack scenario:** User inadvertently overwrites an existing file without `--force` — the CLI does not protect against accidental overwrites as documented. Conversely, `--force` does nothing.
**Impact:** Low — data loss from accidental overwrite. The CLI documentation promises `--force` behavior but doesn't implement the protection that `--no-force` (default) implies.
**Recommendation:** Before calling `atomicWrite`, check if the output file exists. If it does and `!args.force`, print an error to stderr and exit with code 3 instead of overwriting.
**Verification:** Code review confirmed `args.force` is set in `args.ts` but never read in `main.ts`.

## Dependency Vulnerability Summary

| Ecosystem | Package | Direct/transitive | Installed | Fixed version | Advisory/CVE | Severity | Reachability |
|-----------|---------|-------------------|-----------|---------------|-------------|----------|-------------|
| npm | js-yaml | Transitive (via @changesets/cli → @manypkg/get-packages → read-yaml-file) | 3.14.2 | >=4.2.0 | CVE-2026-53550 | Moderate | Development-time only; not in runtime dependency tree |

## Outdated and Unsupported Technology

| Component | Detected | Recommended | Status | Security relevance | Upgrade notes |
|-----------|----------|-------------|--------|-------------------|---------------|
| TypeScript | 5.9.3 | 6.0.3 | Non-latest, supported | None | Major version; check for breaking changes |
| ESLint | 9.39.4 | 10.5.0 | Non-latest, supported | None | Major version; flat config may change |
| @types/node | 22.20.0 | 26.0.0 | Non-latest, supported | None | Compatible with engine `>=22.0.0` |

No end-of-life software detected.

## Secrets and Sensitive Data

**No secrets found.** Scanned with `rg` for 15+ credential patterns, `find` for credential files, and manual review of all config and CI files. The `.gitignore` properly excludes build artifacts. The `package.json` `"files"` array only publishes pre-built `dist/` artifacts plus `CHANGELOG.md`, `LICENSE`, and `README.md` — no source, config, or credential files are included in the published package.

**Git history coverage:** Current working tree only. Git history was not scanned for previously committed secrets. Run `gitleaks detect --source .` or `trufflehog git file://.` to scan history.

## Infrastructure and CI/CD Findings

### SEC-INFRA-001: GitHub Actions not pinned by commit SHA (supply-chain risk)

**Evidence:** All workflows use version tags (`@v4`, `@v1`) instead of full commit SHAs:
- `.github/workflows/ci.yml:14` — `actions/checkout@v4`
- `.github/workflows/ci.yml:15` — `pnpm/action-setup@v4`
- `.github/workflows/ci.yml:16` — `actions/setup-node@v4`
- `.github/workflows/release.yml:24` — `changesets/action@v1`

**Category/CWE:** CWE-1104 (Use of Unmaintained Third-Party Components) / supply-chain
**Impact:** A malicious actor who compromises the tag on a major version branch could inject malicious code into CI pipeline. CVSS 8.6 (AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:N) for supply-chain compromise with secrets exposure.
**Recommendation:** Pin all third-party GitHub Actions to full commit SHA. For `actions/checkout@v4`, pin to the current SHA for v4. Add a Dependabot or Renovate workflow to update SHA pins automatically.
**Verification:** Confirmed by reading all three workflow files.

### SEC-INFRA-002: Wrangler configuration uses placeholder domain

**Evidence:** `wrangler.jsonc:6` — `"pattern": "badge.example.com/v1/*", "zone_name": "example.com"`
**Category:** Configuration
**Impact:** The Worker routes are configured with placeholder example values, making the `wrangler deploy` command fail or deploy to an unintended route if run without updating. No security impact — this is a pre-deployment placeholder.
**Recommendation:** Update before first production deploy. Ensure route pattern and zone name match the actual Cloudflare domain.
**Verification:** Source review of `wrangler.jsonc`.

### SEC-INFRA-003: No `dockerignore`, no Dockerfile, no container vulnerability surface

**Evidence:** No Dockerfile, docker-compose.yml, or .dockerignore found.
**Assessment:** The project is a CLI tool and optional Cloudflare Worker; there is no container deployment. This is appropriate for the project scope.

### SEC-INFRA-004: npm provenance publishing enabled

**Evidence:** `package.json` — `"publishConfig": { "access": "public", "provenance": true }`
**Assessment:** Provenance provides verifiable build attestation via Sigstore. This is a security strength.

## Existing Security Strengths

- **Input validation at every boundary:** `normalizeBadgeOptions` validates idleWatts (0-100000), ratePerKwh (0-1000), hoursPerYear (1-8784), currency (3 ASCII letters), label (1-32 code points, NFC-normalized, Unicode-safe), and color (named or `#rrggbb`). `calculateIdleCost` re-validates independently.
- **XML output encoding:** All SVG text is passed through `escapeXmlText()` which escapes `& < > " '`. SVG is constructed from fixed literals plus escaped values only.
- **Worker query validation:** Rejects unknown/duplicate parameters, max 5 entries, max URL 2048 bytes, rejects request body on GET/HEAD.
- **CSP on SVG responses:** `Content-Security-Policy: default-src 'none'; sandbox` prevents script execution in any rendering context.
- **ETag/cache normalization:** Canonical query key order prevents cache poisoning from parameter ordering.
- **No logging of sensitive data:** Worker returns generic `"An unexpected error occurred"` for unhandled errors. No IPs, stack traces, or raw inputs leaked.
- **No runtime dependencies for core/CLI:** Zero dependency attack surface for the published package's primary functionality.
- **Strict TypeScript:** No `any`, no `@ts-ignore`, no non-null assertions (except `codePointAt(0)!` with known-safe inputs).
- **Safe clipboard:** No `exec`, `spawn`, `eval`, `setTimeout(string)`, or `Function` constructor.
- **No prototype pollution:** No recursive merges, no `__proto__`/`constructor` key access.
- **Safe regex patterns:** All regexes are fixed-length or simple character classes. No nested quantifiers or catastrophic backtracking risk.
- **MIT licensed:** Permissive license with no patent or copyright risks.
- **Published file restriction:** `"files"` array limits npm package to pre-built artifacts only.

## Prioritized Remediation Plan

### Immediate: 0-24 hours
1. Pin all GitHub Actions to full commit SHA in all three workflow files (SEC-INFRA-001).
2. Add `pnpm.overrides` for `js-yaml@>=4.2.0` in `package.json` to suppress the transitive vulnerability (SEC-MED-001).

### Short term: 1-7 days
3. Validate `--output` path with `path.resolve()` and reject directory traversal (SEC-LOW-001).
4. Implement the `--force` flag check before file writes (SEC-LOW-003).
5. Add HTML escaping for `alt` and `href` in `formatHtml()` (SEC-LOW-002).

### Medium term: 1-4 weeks
6. Consider adding Dependabot or Renovate for automated dependency updates.
7. Add `.nvmrc` or `.node-version` file for Node.js version pinning.
8. Review whether `@changesets/cli` update is feasible to eliminate the `js-yaml` dependency altogether.

### Long term: defense in depth
9. Consider adding `gitleaks` or similar secret scanner to CI pipeline.
10. Evaluate SLSA levels for the npm release workflow.
11. Generate an SBOM (`cyclonedx-bom` or `syft`) and include it in releases.

## Recommended Verification Commands

```sh
# Verify js-yaml version in dependency tree
pnpm why js-yaml

# Verify no secrets in git history (requires gitleaks)
# gitleaks detect --source . --verbose

# Run full audit
pnpm audit

# Verify CI workflow syntax
act push -j check --container-architecture linux/amd64 -P ubuntu-latest=catthehacker/ubuntu:act-latest

# Check for outdated packages
pnpm outdated

# Build and pack to verify published contents
pnpm build && pnpm pack --dry-run
```

## Scan Limitations

- **No Gitleaks/TruffleHog/Semgrep:** Dedicated security scanners were not installed. Credential searches relied on `rg` with pattern matching, which may miss encoded, split, or obfuscated secrets.
- **Git history not scanned:** Only the current working tree was inspected. Previously committed secrets would not be detected.
- **No dynamic analysis:** The Worker was not deployed or tested against a live Cloudflare environment. Rate-limit binding behavior, cache behavior, and CSP enforcement were reviewed from source only.
- **No dependency tree completeness:** Only `pnpm audit --json` was run. `pnpm audit` reports known advisories; zero-day vulnerabilities are not covered.
- **No fuzzing:** No input fuzzing was performed on the SVG renderer, CLI argument parser, or Worker query parser.
- **No SAST integration:** No Semgrep, CodeQL, or SonarCloud configuration is present in the repository. Static analysis was performed manually.
- **Worker rate limiting:** The `CloudflareRateLimiter` implementation wraps the platform binding. The local `InMemoryRateLimiter` (test-only) has unbounded memory growth and is not suitable for production.
- **Outdated packages marked informational:** `typescript`, `eslint`, and `@types/node` are not at latest version but are still actively supported and not end-of-life. No security advisories affect the installed versions.
