import type { ScenarioDefinition } from "../types";

export const cacheAvalancheScenario: ScenarioDefinition = {
  id: "cache-avalanche",
  slug: "cache-avalanche",
  title: "The Cache Avalanche",
  subtitle: "Cache hit rate collapsed from 94% to 14%, hammering the primary DB.",
  difficulty: "hard",
  estimatedMinutes: 3,
  alertTitle: "P1 Alert: Redis hit rate < 15% & DB CPU at 99%",
  businessImpact:
    "Homepage and feed APIs are failing with 504 Gateway Timeouts across all regions.",
  serviceDependencies: [
    "feed-api -> redis-cluster (TTL: fixed 3600s)",
    "feed-api -> social-db (PostgreSQL)",
  ],
  recentDeployments: [
    "1h ago: Warmed 50,000 feed keys at 00:00 UTC with identical 3600s TTL",
  ],
  relevantMetrics: [
    "cacheHitRate",
    "dbCpu",
    "dbConnections",
    "latencyMs",
    "errorRate",
    "rps",
    "budget",
    "systemHealth",
  ],
  tickSeconds: 20,
  maxDurationSeconds: 500,
  targetResolutionSeconds: 200,
  initialBudget: 1000,
  initialMetrics: {
    rps: 2200,
    latencyMs: 3600,
    errorRate: 29,
    appCpu: 66,
    dbCpu: 99,
    dbConnections: 100,
    cacheHitRate: 14,
    queueBacklog: 0,
    budget: 1000,
    elapsedSeconds: 0,
    systemHealth: 28,
  },
  initialParameters: {
    baseRps: 2200,
    appCapacity: 5,
    dbQueryCost: 1.5,
    dbPoolSize: 100,
    cacheHitTarget: 14,
    ttlJitterEnabled: false,
    requestCoalescingEnabled: false,
    staleFallbackEnabled: false,
    stampedeActive: true,
    queueArrivalRate: 0,
    workerThroughput: 0,
    queuePartitioningEnabled: false,
    rateLimitFactor: 1,
  },
  initialLogs: [
    {
      level: "ERROR",
      source: "cache",
      message: "48,900 keys expired within the same 3-second window; miss storm hitting social-db.",
    },
    {
      level: "ERROR",
      source: "db",
      message: "Duplicate expensive feed queries executing concurrently for identical keys.",
    },
  ],
  actions: [
    {
      id: "inspect-cache-stats",
      label: "Inspect Redis Expiration Metrics",
      description: "Check eviction rate, TTL distribution, and key miss patterns.",
      category: "diagnostic",
      cost: 0,
      cooldownTicks: 0,
      maxUses: 1,
      role: "infra",
      outcomeQuality: "helpful",
      explanation:
        "Confirmed 48,900 keys shared an exact 3600s TTL and expired simultaneously.",
      revealLogs: [
        {
          level: "WARN",
          source: "cache",
          message: "TTL histogram: 98% of keys were written with exact ttl=3600s at warm-up.",
        },
      ],
      effects: {},
    },
    {
      id: "inspect-db-queries",
      label: "Inspect Active DB Queries",
      description: "See which queries are saturating social-db.",
      category: "diagnostic",
      cost: 0,
      cooldownTicks: 0,
      maxUses: 1,
      role: "infra",
      outcomeQuality: "helpful",
      explanation:
        "Hundreds of identical feed recomputation queries are running in parallel for the same keys.",
      revealLogs: [
        {
          level: "WARN",
          source: "db",
          message: "140 identical SELECT * FROM feed_items WHERE bucket = 'trending' running concurrently.",
        },
      ],
      effects: {},
    },
    {
      id: "enable-ttl-jitter",
      label: "Add Random TTL Jitter (±20%)",
      description: "Spread future cache expirations across a 12-minute window.",
      category: "remediation",
      cost: 100,
      cooldownTicks: 1,
      maxUses: 1,
      role: "app",
      outcomeQuality: "helpful",
      explanation:
        "Added randomized TTL jitter so keys expire gradually instead of in one synchronized wave.",
      revealLogs: [
        {
          level: "INFO",
          source: "cache",
          message: "TTL jitter enabled (3000s–4200s); cache hit rate recovering.",
        },
      ],
      unlockedBy: ["inspect-cache-stats"],
      effects: {
        ttlJitterEnabled: true,
        cacheHitTarget: 91,
      },
    },
    {
      id: "enable-request-coalescing",
      label: "Enable Request Coalescing (Singleflight)",
      description: "Allow only one in-flight DB recomputation per missing cache key.",
      category: "remediation",
      cost: 120,
      cooldownTicks: 1,
      maxUses: 1,
      role: "app",
      outcomeQuality: "helpful",
      explanation:
        "Collapsed hundreds of duplicate cache-miss queries into a single DB query per key.",
      revealLogs: [
        {
          level: "INFO",
          source: "app",
          message: "Singleflight coalescing active; duplicate DB queries eliminated.",
        },
      ],
      unlockedBy: ["inspect-db-queries"],
      effects: {
        requestCoalescingEnabled: true,
        dbQueryCostMultiplier: 0.75,
        cacheHitTarget: 92,
      },
    },
    {
      id: "enable-stale-fallback",
      label: "Enable Stale-While-Revalidate",
      description: "Serve slightly stale cached values while refreshing asynchronously.",
      category: "remediation",
      cost: 110,
      cooldownTicks: 1,
      maxUses: 1,
      role: "app",
      outcomeQuality: "helpful",
      explanation:
        "Served stale cache entries immediately while refreshing in the background, breaking the stampede.",
      unlockedBy: ["inspect-cache-stats", "inspect-db-queries"],
      effects: {
        staleFallbackEnabled: true,
        cacheHitTarget: 94,
      },
    },
    {
      id: "add-app-servers-avalanche",
      label: "Add Feed API Servers",
      description: "Double feed-api instances from 5 to 10.",
      category: "remediation",
      cost: 300,
      cooldownTicks: 1,
      maxUses: 1,
      role: "infra",
      outcomeQuality: "harmful",
      explanation:
        "More API servers sent even more concurrent cache-miss queries into the overloaded database.",
      effects: {
        appCapacityDelta: 5,
      },
    },
  ],
  rootCauseOptions: [
    {
      id: "rc-cache-stampede",
      label: "Synchronized cache expiration (fixed TTL) triggered a thundering-herd stampede onto PostgreSQL",
      isCorrect: true,
    },
    {
      id: "rc-redis-crash",
      label: "Redis cluster crashed and lost all memory",
      isCorrect: false,
    },
    {
      id: "rc-missing-index",
      label: "A missing database index on user_id",
      isCorrect: false,
    },
    {
      id: "rc-app-oom",
      label: "Feed API pods ran out of memory",
      isCorrect: false,
    },
  ],
  learningReport: {
    whatCausedIncident:
      "50,000 hot cache keys were warmed with an identical 3600s TTL. When they expired together, thousands of concurrent requests missed cache and stampeded the database.",
    evidenceUsed: [
      "Cache hit rate plunged from 94% to 14% at the exact 1-hour mark.",
      "DB logs showed hundreds of identical queries running simultaneously.",
    ],
    alternativeApproaches: [
      "TTL jitter prevents future synchronized expiration waves.",
      "Request coalescing (singleflight) stops duplicate concurrent DB work on a miss.",
      "Stale-while-revalidate keeps user latency flat during background refreshes.",
    ],
    engineeringConcepts: [
      "Cache stampede / thundering herd",
      "TTL jitter",
      "Request coalescing (singleflight)",
      "Stale-while-revalidate fallback",
    ],
    realWorldApplication:
      "Never warm large batches of cache keys with a fixed TTL. Always add ±10–25% jitter and use singleflight on expensive cache-miss builders.",
    furtherLearningSlugs: ["caching-and-stampede-prevention"],
  },
};
