import type { LearnGuide } from "@/types/platform";

export const LEARN_GUIDES: LearnGuide[] = [
  {
    slug: "diagnosing-database-bottlenecks",
    title: "Diagnosing Database Bottlenecks Before Scaling App Servers",
    summary:
      "Why adding application pods can worsen a database outage, and how to spot sequential scans and pool contention.",
    readTimeMinutes: 4,
    category: "Databases & Performance",
    relatedScenarioSlug: "black-friday-meltdown",
    sections: [
      {
        heading: "1. Find Where Time Is Actually Spent",
        body: "When p95 latency spikes, check CPU and saturation across both application tiers and the database. If application CPU sits around 50% while database CPU is pinned near 100%, your app servers are mostly waiting on slow queries.",
        takeaway: "Never scale stateless app instances blindly before checking DB CPU and active connections.",
      },
      {
        heading: "2. Sequential Scans vs. Indexes",
        body: "A missing index on a high-traffic filter forces PostgreSQL to scan every row in the table. At 1,000 requests per second, even a 150ms sequential scan saturates every core.",
        takeaway: "Inspect slow-query logs and EXPLAIN plans; adding a targeted B-tree index often cuts query cost by 10x–100x.",
      },
      {
        heading: "3. Connection Pools Are Not Magic",
        body: "Raising max database connections from 100 to 500 on an already CPU-bound database increases context switching and lock contention instead of throughput.",
      },
    ],
  },
  {
    slug: "queue-throughput-and-backpressure",
    title: "Message Queues, Consumer Throughput, and Partition Skew",
    summary:
      "Understand Little's Law in queue systems, why hot partition keys throttle workers, and how backpressure protects critical flows.",
    readTimeMinutes: 4,
    category: "Distributed Systems",
    relatedScenarioSlug: "never-ending-queue",
    sections: [
      {
        heading: "1. Arrival Rate vs. Drain Rate",
        body: "A queue grows whenever message arrival rate exceeds effective consumer throughput. Even a small persistent gap creates minutes of user-facing delay.",
      },
      {
        heading: "2. Partition Skew Trap",
        body: "If messages are keyed by a coarse attribute (like region), one hot partition receives most traffic while extra workers sit idle. Keying by a high-cardinality ID spreads work across consumers.",
        takeaway: "Check per-partition lag before adding more worker instances.",
      },
      {
        heading: "3. Backpressure & Priority Lanes",
        body: "Isolate critical transactional traffic (2FA OTPs, password resets) from bulk marketing bursts so non-critical jobs never starve logins.",
      },
    ],
  },
  {
    slug: "caching-and-stampede-prevention",
    title: "Preventing Cache Avalanches and Thundering-Herd Stampedes",
    summary:
      "How synchronized TTL expirations overload databases, and how TTL jitter, singleflight coalescing, and stale-while-revalidate stop them.",
    readTimeMinutes: 5,
    category: "Caching & Reliability",
    relatedScenarioSlug: "cache-avalanche",
    sections: [
      {
        heading: "1. The Synchronized TTL Trap",
        body: "Warming thousands of cache keys with an identical fixed TTL (e.g. 3600s) guarantees they expire together one hour later, sending a simultaneous miss storm to your database.",
      },
      {
        heading: "2. Three Complementary Defenses",
        body: "Add ±10–25% random TTL jitter so keys expire gradually. Use request coalescing (singleflight) so only one request recomputes a missing key. Serve stale-while-revalidate entries during background refreshes.",
        takeaway: "Combine TTL jitter + singleflight coalescing on every hot read path.",
      },
    ],
  },
];

export function getGuideBySlug(slug: string): LearnGuide | undefined {
  return LEARN_GUIDES.find((g) => g.slug === slug);
}
