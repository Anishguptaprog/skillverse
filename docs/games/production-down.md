# Game 01: Production Down

## Overview

*Production Down* is an interactive incident-response simulation game where players investigate fictional software outages, diagnose root causes from live telemetry and logs, apply targeted mitigations, and restore system health.

## Initial Scenarios (M1)

1. **The Black Friday Meltdown** (`easy`) — Repeated unindexed sequential-scan queries bypassing Redis cache saturate PostgreSQL under flash-sale traffic.
2. **The Never-Ending Queue** (`medium`) — Hot-partition skew and insufficient consumer throughput cause notification backlog growth.
3. **The Cache Avalanche** (`hard`) — Synchronized fixed-TTL expiration triggers a thundering-herd cache stampede onto PostgreSQL.

## Scoring Model (100 Points)

- **System recovery**: 40 points
- **Root cause identification**: 25 points
- **Cost efficiency**: 15 points
- **Time efficiency**: 10 points
- **Avoiding unnecessary harmful actions**: 10 points

## Cooperative Mode (M2 — Planned with Go Backend)

- **Player 1 (Application Engineer)**: App logs, API metrics, service dependencies, application-level actions.
- **Player 2 (Infrastructure Engineer)**: DB metrics, infrastructure logs, resource utilization, infrastructure-level actions.
- **Shared state**: Overall objective, system health, budget, timeline, final score, and private room chat.
