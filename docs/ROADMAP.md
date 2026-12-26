# SkillVerse — Roadmap

## Milestone 1 (M1): Platform Foundation + Production Down (Solo)
**Target cost**: INR 0 (Vercel Hobby, stateless, no DB)

- Project setup: Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Vitest, Playwright, security headers.
- Platform pages: Home, Games Catalogue, *Production Down* landing + instructions, Guides (`/guides`, 2–3 hardcoded guides), About, Privacy, Terms, Contact.
- Shared deterministic engine primitives (seeded PRNG, tick/action contract).
- *Production Down* solo mode: simulation engine, Zod-validated scenarios, desktop multi-pane & mobile tabbed UI, post-game explainer.
- Stateless shareable result page + dynamic OG image (`ImageResponse`).
- Reserved `<AdSlot />` component behind `NEXT_PUBLIC_ADS_ENABLED=false`.
- Automated tests (Vitest engine + Zod tests, Playwright core play-through), lint, typecheck, and `SECURITY.md` checklist sign-off.

## Milestone 2 (M2): Co-op Multiplayer, Database & Analytics
**Target cost**: INR 0 (Supabase free tier + Vercel Hobby, or portable Docker/Postgres)

- Provision PostgreSQL (Supabase free tier) with least-privilege policies.
- Implement `MultiplayerTransport` via HTTP POST actions + Server-Sent Events (SSE) with authoritative server state.
- Private co-op rooms with unpredictable invitation tokens, room size caps, rate limiting, and abandoned room TTL expiry.
- Optional authentication / user accounts for cloud-saved progress.
- First-party privacy-conscious analytics (unique players, games started/completed, room conversions, session duration).

## Milestone 3 (M3): Monetization & Game 2
- Enable `<AdSlot />` placements on catalogue, scenario select, and end-of-game results after ad provider approval.
- Expand *Production Down* scenario pack.
- Build Game 2: **System Design Tycoon**.

## Future Game Roadmap (Sequential)
1. Production Down (M1)
2. System Design Tycoon (M3)
3. Startup Simulator
4. MoneyLife
5. Cyber Defense HQ
6. Data Investigator
7. City Council
8. Mission Control
