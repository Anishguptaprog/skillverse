# SkillVerse — Security Policy & Pre-Deployment Checklist

## 1. Security Principles

- Treat all client input (URL params, query strings, future API payloads) as untrusted.
- Validate all structured data (scenarios, shareable result payloads) with Zod schemas before use.
- Never execute arbitrary user-supplied code or shell commands.
- Keep all logs, metrics, hostnames, and datasets strictly fictional.
- Do not collect PII or store sensitive data in `localStorage`/`sessionStorage` in M1. Game progress (best grades, daily streak) is the only stored data; it is Zod-validated on read.
- Never expose server secrets or service-role credentials to client bundles (`NEXT_PUBLIC_*` is public-only).
- Configure strict HTTP security headers and Content Security Policy (CSP) in `next.config.*`.

## 2. M1 Pre-Deployment Security Checklist

- [ ] `Content-Security-Policy` configured (restrict `script-src`, `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`).
- [ ] `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` set.
- [ ] Shareable result URL decoder validates all fields with Zod, rejects malformed/oversized payloads safely, and escapes all rendered text (no `dangerouslySetInnerHTML`).
- [ ] OG image route validates query params with Zod, bounds string lengths, and handles invalid inputs gracefully without 500s.
- [ ] Scenario loader validates every scenario against Zod schema at build/test time.
- [ ] No secrets or `.env*` files committed to git.
- [ ] `pnpm audit` / dependency check run with no critical/high unmitigated runtime vulnerabilities.

## 3. M2+ Security Additions (Co-op & Persistence)

- [ ] Authoritative server-side game state; validate every player action against room membership and current state.
- [ ] Cryptographically random, unpredictable room invitation tokens (`crypto.randomBytes`).
- [ ] Server-side rate limiting on room creation, joins, and actions.
- [ ] Room size caps, payload size caps, and automatic TTL expiration for abandoned rooms.
- [ ] Least-privilege DB roles and Row-Level Security / authorization checks on all protected data.
- [ ] CSRF protection on mutating endpoints.
