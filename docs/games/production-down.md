# Game 01: Production Down

## Overview

*Production Down* is an interactive incident-response simulation game where players investigate fictional software outages, diagnose root causes from live telemetry and logs, apply targeted mitigations, and restore system health.

## Scenarios

1. **The Black Friday Meltdown** (`easy`) — Repeated unindexed sequential-scan queries bypassing Redis cache saturate PostgreSQL under flash-sale traffic.
2. **The Never-Ending Queue** (`medium`) — Hot-partition skew and insufficient consumer throughput cause notification backlog growth.
3. **The Cache Avalanche** (`hard`) — Synchronized fixed-TTL expiration triggers a thundering-herd cache stampede onto PostgreSQL.
4. **The Friday Deploy** (`easy`) — A release adds an N+1 query at normal traffic; roll back or batch it.
5. **The Viral Moment** (`easy`) — App CPU really is the bottleneck, so adding servers is right here and wrong elsewhere.
6. **The Poison Message** (`medium`) — One malformed message crash-loops every worker; needs a dead-letter queue.
7. **The Scraper Swarm** (`medium`) — Bots add random URL parameters that bypass the cache.
8. **The Retry Storm** (`hard`) — Unlimited instant retries keep an outage alive after its trigger is gone.

## Coming Back

- **Daily Incident** (`?scenario=daily`): one mystery scenario plus a twist per UTC day, the same for everyone. Every scenario comes up once per 8-day block. The first attempt of the day counts and extends the streak.
- **Twists** (`scenarios/twists.ts`): Half Budget, Short SLA, Traffic Surge. Every scenario and twist pair must stay winnable (enforced in unit tests).
- **Progress**: best grade per scenario and daily streak, in `localStorage` only.

## Scoring Model (100 Points)

- **System recovery**: 40 points
- **Root cause identification**: 25 points (10 for the correct cause, up to 15 for the share of clues found)
- **Cost efficiency**: 15 points
- **Time efficiency**: 10 points
- **Avoiding unnecessary harmful actions**: 10 points

## Evidence Gating

Targeted fixes list the diagnostics that reveal them in `unlockedBy`. Any one of those clues unlocks the fix; generic (and often harmful) actions are always available. No non-harmful action may make a solved incident unwinnable (enforced in `tests/unit/simulator.test.ts`).

## Cooperative Mode

- **Player 1 (Application Engineer)**: application actions, and runs the shared clock.
- **Player 2 (Infrastructure Engineer)**: infrastructure actions.
- **Shared state**: the Go server (`backend/`) orders game events (`start`, `tick`, `action`, `to_diagnosis`, `diagnosis`, `reset`) and echoes them to both players. The simulation is deterministic, so both screens match.
- **Late joins and reloads**: the server replays the current run's events, so a player can reload or rejoin with the same link.
- Daily and twist runs are solo only.

Run it locally: `docker compose up go-server`, then `pnpm dev`. For another address, set `NEXT_PUBLIC_COOP_SERVER_URL` before building the site (the security policy uses it too) and `ALLOWED_ORIGIN` on the server.

Tests: `go test -race ./...` in `backend/`, and `COOP_E2E=1 pnpm test:e2e coop` with the server running.
