# SkillVerse — Product Specification

> Working name: `SkillVerse` (configured centrally via `siteConfig` for future domain/brand updates).

## 1. Vision

SkillVerse is a browser-based educational gaming platform where players learn practical, real-world engineering, systems, finance, and decision-making skills through interactive simulation games, puzzles, and cooperative gameplay.

- **Entertainment first**: Engaging, replayable game loops that teach concepts naturally through play and post-game explanations.
- **Commercial goal**: Low-maintenance, ad-supported side-income product with future optional upgrades (ad-free pass, premium scenario packs, cosmetics, private team challenges).
- **Target audience**: Global, English-speaking learners, engineers, students, and curious players.
- **Constraints**: Solo developer (5–10 hours/week), initial budget INR 0–5,000 (INR 0 in Milestone 1), no mandatory paid APIs, automated/low-ops architecture.

## 2. Core Product Principles

- Free to play, browser-based, no installation required.
- Responsive across desktop, tablet, and mobile.
- No mandatory registration for basic gameplay; quick onboarding.
- Solo play (M1) and private cooperative rooms via invitation links (M2).
- Post-game educational explanations linked to deeper guides.
- No pay-to-win mechanics; original games, stories, and fictional datasets.
- Non-intrusive advertising (reserved layout hooks in M1, disabled until launch readiness).
- Privacy and security by design.

## 3. Milestone 1 (M1) Scope

### Public & Legal Pages
- Homepage (`/`)
- Games catalogue (`/games`)
- Individual game landing page (`/games/production-down`)
- Game instructions (`/games/production-down/how-to-play`)
- Educational guides (`/guides`, `/guides/[slug]` — 2–3 hardcoded TypeScript/MDX guides tied to *Production Down*)
- About (`/about`)
- Privacy policy (`/privacy` — reflects zero-PII, zero-cookie M1 state)
- Terms of service (`/terms`)
- Contact (`/contact` — static email/feedback links, zero backend form maintenance)

### Game 1: Production Down (Solo Mode in M1)
- Tick-based deterministic live incident response simulator (~2–4 minute sessions).
- Initial metrics (configured per scenario): Requests/sec, Response latency, Error rate, Application CPU, Database CPU, Database connections, Cache hit rate, Queue backlog, Available budget, Simulated elapsed time, System health.
- Diagnostic & remediation actions with deterministic consequences (e.g., inspect application logs, inspect slow-query logs, examine query execution plans, inspect service dependencies, inspect recent deployments, add application servers, modify cache config, adjust connection pools, enable rate limiting, roll back deployment, optimize/index DB queries, adjust worker capacity).
- **8 Scenarios** plus a Daily Incident with twists and streaks (full list: `docs/games/production-down.md`). The first three:
  1. **The Black Friday Meltdown** — E-commerce traffic surge, high latency, DB saturation from repeated expensive queries (indexing, caching, app vs. DB scaling).
  2. **The Never-Ending Queue** — Notification system backlog growing due to insufficient effective consumer throughput (queues, backpressure, partitioning, scaling consumers).
  3. **The Cache Avalanche** — Sudden DB load spike after simultaneous cache expiration (TTL, cache stampede, TTL jitter, request coalescing, stale-data fallback).
- **Provisional 100-Point Scoring**: System recovery (40), Root cause identification (25: 10 for the correct cause, up to 15 for clues found), Cost efficiency (15), Time efficiency (10), Avoiding unnecessary harmful actions (10).
- **Learning Report**: Explains root cause, key evidence, impact of each selected action, valid alternatives, real-world engineering concepts, and further learning links (`/guides/[slug]`).
- **M2 Cooperative Mode (2 Players)**: Player 1 (Application Engineer: app logs, API metrics, service dependencies, app actions) and Player 2 (Infrastructure Engineer: DB metrics, infra logs, resource utilization, infra actions) sharing health, budget, timeline, and final score via private invite links.
- Mobile-friendly layout: sticky status bar + tabbed workspace (`Overview` / `Logs` / `Actions`) on `<768px`, multi-pane dashboard on desktop.
- Stateless shareable result summary URL + dynamic Open Graph image (`ImageResponse`) for social sharing.

### Explicitly Deferred (Do Not Build in M1)
- Private cooperative multiplayer rooms (M2)
- PostgreSQL / Supabase persistence and optional authentication (M2)
- First-party privacy-conscious analytics DB writes (M2)
- Live ad SDK integration (`NEXT_PUBLIC_ADS_ENABLED=false` in M1)
- Public matchmaking, public text/voice chat, global leaderboards, achievements, payments, user-generated scenarios.

## 4. Organic Growth & Monetization Strategy

- **SEO**: Dedicated indexable landing pages per game, descriptive URLs, `sitemap.xml`, `robots.txt`, Open Graph metadata, and focused educational guides.
- **Viral loop**: Shareable visual result cards (OG image + link) and private co-op invite links (M2).
- **Monetization**: Reserved `<AdSlot placement="..." />` component on catalogue, scenario selection, and end-of-game results pages, hidden behind `NEXT_PUBLIC_ADS_ENABLED=false` until launch.
