import { z } from "zod";

export const metricKeySchema = z.enum([
  "rps",
  "latencyMs",
  "errorRate",
  "appCpu",
  "dbCpu",
  "dbConnections",
  "cacheHitRate",
  "queueBacklog",
  "budget",
  "elapsedSeconds",
  "systemHealth",
]);

export const logTemplateSchema = z.object({
  level: z.enum(["INFO", "WARN", "ERROR"]),
  source: z.enum(["app", "db", "cache", "queue", "deploy"]),
  message: z.string().min(1),
});

export const metricsSnapshotSchema = z.object({
  rps: z.number().nonnegative(),
  latencyMs: z.number().nonnegative(),
  errorRate: z.number().min(0).max(100),
  appCpu: z.number().min(0).max(100),
  dbCpu: z.number().min(0).max(100),
  dbConnections: z.number().nonnegative(),
  cacheHitRate: z.number().min(0).max(100),
  queueBacklog: z.number().nonnegative(),
  budget: z.number().nonnegative(),
  elapsedSeconds: z.number().nonnegative(),
  systemHealth: z.number().min(0).max(100),
});

export const actionDefinitionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  description: z.string().min(1),
  category: z.enum(["diagnostic", "remediation"]),
  cost: z.number().nonnegative(),
  cooldownTicks: z.number().int().nonnegative(),
  maxUses: z.number().int().positive(),
  role: z.enum(["app", "infra", "shared"]),
  outcomeQuality: z.enum(["helpful", "neutral", "harmful"]),
  explanation: z.string().min(1),
  revealLogs: z.array(logTemplateSchema).optional(),
  effects: z.object({
    appCapacityDelta: z.number().optional(),
    dbQueryCostMultiplier: z.number().positive().optional(),
    dbPoolDelta: z.number().optional(),
    cacheHitTarget: z.number().min(0).max(100).optional(),
    ttlJitterEnabled: z.boolean().optional(),
    requestCoalescingEnabled: z.boolean().optional(),
    staleFallbackEnabled: z.boolean().optional(),
    workerThroughputDelta: z.number().optional(),
    queuePartitioningEnabled: z.boolean().optional(),
    rateLimitFactor: z.number().min(0.1).max(1).optional(),
    trafficMultiplier: z.number().positive().max(1).optional(),
    rollbackApplied: z.boolean().optional(),
  }),
  unlockedBy: z.array(z.string().min(1)).min(1).optional(),
});

export const scenarioSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  difficulty: z.enum(["easy", "medium", "hard"]),
  estimatedMinutes: z.number().positive(),
  alertTitle: z.string().min(1),
  businessImpact: z.string().min(1),
  serviceDependencies: z.array(z.string().min(1)).min(1),
  recentDeployments: z.array(z.string().min(1)),
  relevantMetrics: z.array(metricKeySchema).min(3),
  tickSeconds: z.number().int().positive(),
  maxDurationSeconds: z.number().int().positive(),
  targetResolutionSeconds: z.number().int().positive(),
  initialBudget: z.number().positive(),
  initialMetrics: metricsSnapshotSchema,
  initialParameters: z.object({
    baseRps: z.number().nonnegative(),
    appCapacity: z.number().positive(),
    dbQueryCost: z.number().positive(),
    dbPoolSize: z.number().positive(),
    cacheHitTarget: z.number().min(0).max(100),
    ttlJitterEnabled: z.boolean(),
    requestCoalescingEnabled: z.boolean(),
    staleFallbackEnabled: z.boolean(),
    stampedeActive: z.boolean(),
    queueArrivalRate: z.number().nonnegative(),
    workerThroughput: z.number().nonnegative(),
    queuePartitioningEnabled: z.boolean(),
    rateLimitFactor: z.number().min(0.1).max(1),
  }),
  initialLogs: z.array(logTemplateSchema).min(1),
  actions: z.array(actionDefinitionSchema).min(4),
  rootCauseOptions: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().min(1),
        isCorrect: z.boolean(),
      }),
    )
    .min(3)
    .refine((opts) => opts.filter((o) => o.isCorrect).length === 1, {
      message: "Each scenario must have exactly one correct root cause option",
    }),
  learningReport: z.object({
    whatCausedIncident: z.string().min(1),
    evidenceUsed: z.array(z.string().min(1)).min(1),
    alternativeApproaches: z.array(z.string().min(1)).min(1),
    engineeringConcepts: z.array(z.string().min(1)).min(1),
    realWorldApplication: z.string().min(1),
    furtherLearningSlugs: z.array(z.string().min(1)).min(1),
  }),
});
