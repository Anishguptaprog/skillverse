# SkillVerse — Agent & Contributor Conventions

## 1. Workflow & Scope

- Work incrementally by milestone; do not implement deferred features (M2+ DB, auth, co-op, live ads, or Games 2–8) during M1.
- Use `pnpm` as the package manager.
- Keep dependencies minimal, stable, and portable (avoid vendor lock-in).

## 2. Code Organization & Architecture

- **Pure simulation logic**: All code under `src/games/<game>/engine/`, `src/games/<game>/scoring/`, and `src/lib/prng.ts` must have zero imports from `react`, `next`, or browser globals (`window`, `document`).
- **Deterministic simulation**: Use the seeded PRNG from `src/lib/prng.ts` instead of `Math.random()`.
- **Validated scenarios**: Every scenario must pass its Zod schema in unit tests under `tests/unit/`.
- **No premature abstraction**: Share platform UI (`src/components/platform/`, `src/components/ui/`) and utilities (`src/lib/`), not game-specific mechanics across unrelated games.

## 3. Quality Gates (Required After Every Milestone / Feature Slice)

1. `pnpm lint` — zero lint errors.
2. `pnpm typecheck` (`tsc --noEmit`) — zero TypeScript errors.
3. `pnpm test` (Vitest) — all engine, schema, and utility unit tests pass.
4. `pnpm test:e2e` (Playwright) — critical user flows pass (homepage, game launch, scenario completion, shareable result).
5. Update `docs/PRODUCT.md`, `docs/ARCHITECTURE.md`, `docs/ROADMAP.md`, or `docs/SECURITY.md` if scope or contracts change.

## 4. Security & Content Rules

- Never use `dangerouslySetInnerHTML` for untrusted or URL-derived content.
- Validate all URL search params and external inputs with Zod.
- Keep all fictional company names, IPs, logs, and incidents clearly synthetic.
