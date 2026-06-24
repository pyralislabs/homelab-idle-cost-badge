# Security

## Reporting a Vulnerability

If you find a security issue, please report it privately by emailing the repository maintainer or
opening a GitHub Security Advisory.

Do not open a public issue for security vulnerabilities.

## Scope

- SVG injection through badge input fields
- XML entity expansion or unexpected Unicode in labels
- Malicious color values containing quotes, CSS, event handlers, or URLs
- Worker query-parameter injection, cache-poisoning, or rate-limit bypass
- Exposure of raw request data, IP addresses, or stack traces in error responses

## Safe Harbor

We consider the documented validation, escaping, normalization, and privacy behavior to be security
contracts. Weakening them without review is treated as a security concern.
