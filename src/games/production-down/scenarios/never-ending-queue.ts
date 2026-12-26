import type { ScenarioDefinition } from "../types";

export const neverEndingQueueScenario: ScenarioDefinition = {
  id: "never-ending-queue",
  slug: "never-ending-queue",
  title: "The Never-Ending Queue",
  subtitle: "Notification backlog is growing 3x faster than workers drain it.",
  difficulty: "medium",
  estimatedMinutes: 3,
  alertTitle: "P1 Alert: Notification delivery delay > 22 minutes",
  businessImpact:
    "Password reset emails and 2FA OTPs are stuck in the queue. Users cannot log in.",
  serviceDependencies: [
    "auth-api -> notification-queue (Broker)",
    "notification-workers (4 consumers) -> smtp-relay",
    "notification-workers -> user-prefs-db",
  ],
  recentDeployments: [
    "45m ago: Marketing campaign triggered 4,200 msg/min burst",
    "3d ago: Worker concurrency locked to 1 partition key per region",
  ],
  relevantMetrics: [
    "queueBacklog",
    "latencyMs",
    "errorRate",
    "appCpu",
    "dbCpu",
    "budget",
    "systemHealth",
  ],
  tickSeconds: 20,
  maxDurationSeconds: 500,
  targetResolutionSeconds: 200,
  initialBudget: 1000,
  initialMetrics: {
    rps: 420,
    latencyMs: 1850,
    errorRate: 9.5,
    appCpu: 42,
    dbCpu: 34,
    dbConnections: 22,
    cacheHitRate: 86,
    queueBacklog: 6400,
    budget: 1000,
    elapsedSeconds: 0,
    systemHealth: 44,
  },
  initialParameters: {
    baseRps: 420,
    appCapacity: 4,
    dbQueryCost: 0.7,
    dbPoolSize: 80,
    cacheHitTarget: 86,
    ttlJitterEnabled: false,
    requestCoalescingEnabled: false,
    staleFallbackEnabled: false,
    stampedeActive: false,
    queueArrivalRate: 4200,
    workerThroughput: 1600,
    queuePartitioningEnabled: false,
    rateLimitFactor: 1,
  },
  initialLogs: [
    {
      level: "WARN",
      source: "queue",
      message: "Queue depth reached 6,400 messages; arrival 4,200/min vs drain 1,600/min.",
    },
    {
      level: "ERROR",
      source: "app",
      message: "OTP verification timeout: users retrying 2FA requests due to delayed emails.",
    },
  ],
  actions: [
    {
      id: "inspect-queue-metrics",
      label: "Inspect Queue & Consumer Lag",
      description: "Check partition distribution, arrival rate, and consumer throughput.",
      category: "diagnostic",
      cost: 0,
      cooldownTicks: 0,
      maxUses: 1,
      role: "infra",
      outcomeQuality: "helpful",
      explanation:
        "Showed 4 workers consuming from a single hot partition while 3 partitions sit underutilized.",
      revealLogs: [
        {
          level: "WARN",
          source: "queue",
          message: "Partition-0 holds 88% of messages; effective consumer throughput capped at 1,600/min.",
        },
      ],
      effects: {},
    },
    {
      id: "inspect-worker-logs",
      label: "Inspect Worker Logs",
      description: "Check whether workers are failing or simply throughput-bound.",
      category: "diagnostic",
      cost: 0,
      cooldownTicks: 0,
      maxUses: 1,
      role: "app",
      outcomeQuality: "helpful",
      explanation:
        "Workers have zero errors and 35% CPU, proving they are waiting on single-partition ordering.",
      revealLogs: [
        {
          level: "INFO",
          source: "app",
          message: "Worker pods healthy (CPU 35%, 0 SMTP errors), blocked on sequential partition lock.",
        },
      ],
      effects: {},
    },
    {
      id: "scale-workers",
      label: "Scale Notification Workers (+6)",
      description: "Add 6 worker instances to raise raw consumer capacity.",
      category: "remediation",
      cost: 200,
      cooldownTicks: 1,
      maxUses: 2,
      role: "infra",
      outcomeQuality: "helpful",
      explanation:
        "Increased consumer throughput by +2,400 msg/min, helping drain the backlog.",
      revealLogs: [
        {
          level: "INFO",
          source: "queue",
          message: "Scaled workers from 4 to 10; drain rate increased.",
        },
      ],
      effects: {
        workerThroughputDelta: 2400,
      },
    },
    {
      id: "rebalance-partitions",
      label: "Rebalance Queue Partition Key",
      description: "Shard queue by user_id instead of region so all workers process in parallel.",
      category: "remediation",
      cost: 120,
      cooldownTicks: 1,
      maxUses: 1,
      role: "app",
      outcomeQuality: "helpful",
      explanation:
        "Removed the single-partition bottleneck, boosting effective consumer throughput by 65%.",
      revealLogs: [
        {
          level: "INFO",
          source: "queue",
          message: "Queue re-partitioned by user_id; load evenly spread across all consumers.",
        },
      ],
      unlockedBy: ["inspect-queue-metrics", "inspect-worker-logs"],
      effects: {
        queuePartitioningEnabled: true,
      },
    },
    {
      id: "add-api-servers",
      label: "Add Auth API Servers",
      description: "Scale upstream auth-api pods.",
      category: "remediation",
      cost: 250,
      cooldownTicks: 1,
      maxUses: 1,
      role: "infra",
      outcomeQuality: "harmful",
      explanation:
        "Auth API is not the bottleneck. Adding API pods did not drain the notification queue.",
      effects: {
        appCapacityDelta: 4,
      },
    },
    {
      id: "rate-limit-marketing",
      label: "Apply Backpressure to Bulk Marketing",
      description: "Throttle non-critical bulk sends by 25% while preserving OTPs.",
      category: "remediation",
      cost: 50,
      cooldownTicks: 1,
      maxUses: 1,
      role: "app",
      outcomeQuality: "helpful",
      explanation:
        "Reduced incoming queue pressure by 25% so workers can catch up faster.",
      effects: {
        rateLimitFactor: 0.75,
      },
    },
  ],
  rootCauseOptions: [
    {
      id: "rc-consumer-throughput",
      label: "Insufficient effective consumer throughput due to hot-partition skew and under-scaled workers",
      isCorrect: true,
    },
    {
      id: "rc-db-lock",
      label: "PostgreSQL deadlock blocking auth-api writes",
      isCorrect: false,
    },
    {
      id: "rc-smtp-down",
      label: "Third-party SMTP provider outage dropping 100% of emails",
      isCorrect: false,
    },
    {
      id: "rc-memory-leak",
      label: "Memory leak in Redis cache",
      isCorrect: false,
    },
  ],
  learningReport: {
    whatCausedIncident:
      "A marketing campaign pushed queue arrivals to 4,200/min while workers only drained 1,600/min because a coarse region partition key serialized work onto one hot partition.",
    evidenceUsed: [
      "Queue depth grew monotonically every tick while DB CPU (34%) and API CPU (42%) stayed low.",
      "Queue metrics showed 88% of messages stuck in Partition-0.",
      "Worker logs showed zero SMTP errors.",
    ],
    alternativeApproaches: [
      "Rebalancing the partition key + scaling workers drains the queue cleanly.",
      "Applying backpressure to bulk traffic buys immediate headroom while workers catch up.",
    ],
    engineeringConcepts: [
      "Arrival rate vs. consumer throughput (Little's Law)",
      "Queue partitioning & hot-key skew",
      "Backpressure and priority lanes (OTP vs. marketing)",
    ],
    realWorldApplication:
      "Adding consumers to a partitioned queue (like Kafka or SQS FIFO) does nothing if you have fewer partitions/message-groups than consumers.",
    furtherLearningSlugs: ["queue-throughput-and-backpressure"],
  },
};
