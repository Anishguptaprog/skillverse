import type { ScenarioDefinition } from "../types";

/** A healthy, queue-free system. Scenarios override only what is broken. */
export const HEALTHY_PARAMETERS: ScenarioDefinition["initialParameters"] = {
  baseRps: 1500,
  appCapacity: 5,
  dbQueryCost: 1,
  dbPoolSize: 100,
  cacheHitTarget: 90,
  ttlJitterEnabled: false,
  requestCoalescingEnabled: false,
  staleFallbackEnabled: false,
  stampedeActive: false,
  queueArrivalRate: 0,
  workerThroughput: 0,
  queuePartitioningEnabled: false,
  rateLimitFactor: 1,
};

export const DIAGNOSTIC = {
  category: "diagnostic",
  cost: 0,
  cooldownTicks: 0,
  maxUses: 1,
  outcomeQuality: "helpful",
  effects: {},
} as const;

export const REMEDIATION = {
  category: "remediation",
  cooldownTicks: 1,
  maxUses: 1,
} as const;
