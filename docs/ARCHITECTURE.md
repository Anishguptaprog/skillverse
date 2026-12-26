# SkillVerse — Architecture

## 1. Technology Stack

- **Framework**: Next.js (App Router, TypeScript)
- **Styling & Motion**: Tailwind CSS + `motion`
- **UI Components**: Accessible custom UI components (`src/components/ui/`)
- **Client State**: Zustand
- **Charts**: Recharts (lazy-loaded on `/play` routes)
- **Validation**: Zod
- **Testing**: Vitest (`tests/unit/`) + Playwright (`tests/e2e/`)
- **Package Manager**: `pnpm`
- **M1 Hosting**: Vercel Hobby tier (INR 0, stateless, portable Next.js)
- **M2 Backend & Realtime**: Dedicated Go service (WebSockets, private rooms, chat, authoritative state) + PostgreSQL (Supabase free tier or portable Postgres), connected via `src/lib/multiplayer/`.

## 2. Repository Structure

```text
docs/
  PRODUCT.md
  ARCHITECTURE.md
  ROADMAP.md
  SECURITY.md
  games/
    production-down.md
src/
  app/                  # Next.js App Router pages, /games, /play, /learn, /api
  games/
    production-down/
      engine/           # Pure deterministic simulation loop (zero React/DOM)
      scenarios/        # Zod-validated scenario definitions
      components/       # Game workspace UI, telemetry charts, logs, report
      scoring/          # 100-point scoring calculator
      types/            # Domain types
  components/
    platform/           # Header, footer, AdSlot, SEO helpers
    game/               # Shared game shell primitives
    ui/                 # Accessible base UI primitives
  lib/
    multiplayer/        # Transport interface for M2 Go WebSocket service
    analytics/          # Privacy-conscious analytics hooks (no-op in M1)
    security/           # Result URL validation & sanitization helpers
    validation/         # Shared Zod schemas
    prng.ts             # Seeded deterministic PRNG
    siteConfig.ts       # Central brand & route config
  types/                # Shared platform types
tests/
  unit/                 # Vitest engine, scoring, and schema tests
  e2e/                  # Playwright desktop + mobile user flow tests
```

## 3. Core Architectural Boundaries

1. **Pure Simulation Engine (`src/games/<game>/engine/`, `scoring/`)**:
   - Zero imports from `react`, `next`, or browser globals (`window`, `document`).
   - Deterministic given initial state + seed + ordered actions via `src/lib/prng.ts`.
2. **Structured Scenarios (`src/games/<game>/scenarios/`)**:
   - Validated against strict Zod schemas in unit tests.
3. **Stateless Shareable Results (M1)**:
   - Compact Zod-validated result payload in URL query params + dynamic `ImageResponse` Open Graph card at `/api/og/result`.
4. **M2 Go Backend Extension Point**:
   - `src/lib/multiplayer/` defines the transport contract so M2 can plug in a Go WebSocket/room/chat service without rewriting game rules.
