import { createPrng } from "@/lib/prng";
import { calculateScore } from "../scoring/score";
import type {
  ActionDefinition,
  GamePhase,
  MetricsSnapshot,
  ScenarioDefinition,
  SimulationState,
} from "../types";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundTo(value: number, decimals = 1): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function createSimulation(
  scenario: ScenarioDefinition,
  seed: number,
): SimulationState {
  const initialMetrics = { ...scenario.initialMetrics };
  return {
    scenarioId: scenario.id,
    seed,
    tickCount: 0,
    phase: "briefing",
    outcome: "pending",
    stableStreak: 0,
    metrics: initialMetrics,
    history: [initialMetrics],
    parameters: { ...scenario.initialParameters },
    logs: scenario.initialLogs.map((log, idx) => ({
      id: `init-${idx}`,
      timestampSec: 0,
      ...log,
    })),
    timeline: [
      {
        id: "alert-0",
        timestampSec: 0,
        title: scenario.alertTitle,
        detail: scenario.businessImpact,
        kind: "alert",
      },
    ],
    actionHistory: [],
    actionUses: {},
    cooldowns: {},
    selectedRootCauseId: null,
    score: null,
  };
}

export function startIncident(state: SimulationState): SimulationState {
  if (state.phase !== "briefing") return state;
  return {
    ...state,
    phase: "active",
  };
}

export function proceedToDiagnosis(state: SimulationState): SimulationState {
  if (state.phase !== "active") return state;
  const resolved =
    state.metrics.systemHealth >= 85 && state.metrics.errorRate <= 2;
  return {
    ...state,
    phase: "diagnosing",
    outcome: resolved ? "resolved" : "failed",
  };
}

/** True until the player has found at least one clue that points to this action. */
export function isActionLocked(state: SimulationState, action: ActionDefinition): boolean {
  return (
    action.unlockedBy !== undefined &&
    !action.unlockedBy.some((id) => (state.actionUses[id] ?? 0) > 0)
  );
}

export function canExecuteAction(
  state: SimulationState,
  action: ActionDefinition,
): { allowed: boolean; reason?: string } {
  if (state.phase !== "active") {
    return { allowed: false, reason: "Incident is not active." };
  }
  if (isActionLocked(state, action)) {
    return { allowed: false, reason: "Find evidence for this fix first." };
  }
  const used = state.actionUses[action.id] ?? 0;
  if (used >= action.maxUses) {
    return { allowed: false, reason: "Maximum uses reached for this action." };
  }
  const cd = state.cooldowns[action.id] ?? 0;
  if (cd > 0) {
    return { allowed: false, reason: `Cooling down (${cd} ticks remaining).` };
  }
  if (state.metrics.budget < action.cost) {
    return { allowed: false, reason: "Insufficient incident budget." };
  }
  return { allowed: true };
}

export function applyAction(
  state: SimulationState,
  scenario: ScenarioDefinition,
  actionId: string,
): SimulationState {
  const action = scenario.actions.find((a) => a.id === actionId);
  if (!action) return state;

  const check = canExecuteAction(state, action);
  if (!check.allowed) return state;

  const nextParams = { ...state.parameters };
  const fx = action.effects;

  if (fx.appCapacityDelta !== undefined) {
    nextParams.appCapacity = Math.max(1, nextParams.appCapacity + fx.appCapacityDelta);
  }
  if (fx.dbQueryCostMultiplier !== undefined) {
    nextParams.dbQueryCost = Math.max(0.15, nextParams.dbQueryCost * fx.dbQueryCostMultiplier);
  }
  if (fx.dbPoolDelta !== undefined) {
    nextParams.dbPoolSize = Math.max(10, nextParams.dbPoolSize + fx.dbPoolDelta);
  }
  if (fx.cacheHitTarget !== undefined) {
    nextParams.cacheHitTarget = clamp(fx.cacheHitTarget, 0, 99);
  }
  if (fx.ttlJitterEnabled !== undefined) {
    nextParams.ttlJitterEnabled = fx.ttlJitterEnabled;
  }
  if (fx.requestCoalescingEnabled !== undefined) {
    nextParams.requestCoalescingEnabled = fx.requestCoalescingEnabled;
  }
  if (fx.staleFallbackEnabled !== undefined) {
    nextParams.staleFallbackEnabled = fx.staleFallbackEnabled;
  }
  if (fx.workerThroughputDelta !== undefined) {
    nextParams.workerThroughput = Math.max(
      0,
      nextParams.workerThroughput + fx.workerThroughputDelta,
    );
  }
  if (fx.queuePartitioningEnabled !== undefined) {
    nextParams.queuePartitioningEnabled = fx.queuePartitioningEnabled;
  }
  if (fx.rateLimitFactor !== undefined) {
    nextParams.rateLimitFactor = clamp(fx.rateLimitFactor, 0.2, 1);
  }
  if (fx.trafficMultiplier !== undefined) {
    nextParams.baseRps *= fx.trafficMultiplier;
  }
  if (fx.rollbackApplied) {
    nextParams.dbQueryCost = Math.max(0.25, nextParams.dbQueryCost * 0.45);
  }

  if (
    nextParams.stampedeActive &&
    (nextParams.ttlJitterEnabled ||
      nextParams.requestCoalescingEnabled ||
      nextParams.staleFallbackEnabled)
  ) {
    nextParams.stampedeActive = false;
    nextParams.cacheHitTarget = Math.max(nextParams.cacheHitTarget, 88);
  }

  const nextTimestamp = state.metrics.elapsedSeconds;
  const addedLogs = (action.revealLogs ?? []).map((log, idx) => ({
    id: `act-${state.tickCount}-${action.id}-${idx}`,
    timestampSec: nextTimestamp,
    ...log,
  }));

  const updatedState: SimulationState = {
    ...state,
    parameters: nextParams,
    metrics: {
      ...state.metrics,
      budget: Math.max(0, state.metrics.budget - action.cost),
    },
    logs: [...state.logs, ...addedLogs].slice(-80),
    timeline: [
      ...state.timeline,
      {
        id: `tl-${state.tickCount}-${action.id}`,
        timestampSec: nextTimestamp,
        title: action.label,
        detail: action.explanation,
        kind: "action",
      },
    ],
    actionHistory: [
      ...state.actionHistory,
      {
        actionId: action.id,
        label: action.label,
        timestampSec: nextTimestamp,
        cost: action.cost,
        outcomeQuality: action.outcomeQuality,
        explanation: action.explanation,
      },
    ],
    actionUses: {
      ...state.actionUses,
      [action.id]: (state.actionUses[action.id] ?? 0) + 1,
    },
    cooldowns: {
      ...state.cooldowns,
      [action.id]: action.cooldownTicks,
    },
  };

  return advanceTick(updatedState, scenario);
}

export function advanceTick(
  state: SimulationState,
  scenario: ScenarioDefinition,
): SimulationState {
  if (state.phase !== "active") return state;

  const nextTickCount = state.tickCount + 1;
  const rand = createPrng(state.seed ^ (nextTickCount * 2654435761));
  const jitter = (amplitude: number) => (rand() * 2 - 1) * amplitude;

  const p = state.parameters;
  const nextElapsed = state.metrics.elapsedSeconds + scenario.tickSeconds;

  const effectiveRps = Math.max(
    0,
    Math.round(p.baseRps * p.rateLimitFactor + jitter(p.baseRps * 0.03)),
  );

  // Cache hit rate smoothly approaches target, unless stampede is active
  const targetCache = p.stampedeActive ? 14 : p.cacheHitTarget;
  const cacheHitRate = roundTo(
    clamp(
      state.metrics.cacheHitRate + (targetCache - state.metrics.cacheHitRate) * 0.55 + jitter(1.2),
      0,
      99.5,
    ),
  );

  // Application CPU responds to RPS vs appCapacity
  const appLoadRatio = effectiveRps / Math.max(1, p.appCapacity * 450);
  const appCpu = roundTo(clamp(appLoadRatio * 75 + jitter(2.5), 5, 100));

  // Database load depends on cache misses, query cost, and concurrency pressure
  const dbMissRps = effectiveRps * (1 - cacheHitRate / 100);
  const stampedeMultiplier = p.stampedeActive ? 1.85 : 1;
  const concurrencyPenalty =
    p.appCapacity > 4 && p.dbQueryCost > 1.2 ? 1 + (p.appCapacity - 4) * 0.08 : 1;
  const rawDbLoad = (dbMissRps * p.dbQueryCost * stampedeMultiplier * concurrencyPenalty) / 26;

  const dbCpu = roundTo(clamp(rawDbLoad + jitter(2.5), 4, 100));

  const desiredConnections = Math.round(
    clamp((dbMissRps * p.dbQueryCost) / 14 + (p.stampedeActive ? 35 : 0), 4, p.dbPoolSize),
  );
  const dbConnections = Math.min(p.dbPoolSize, desiredConnections);
  const poolContention =
    p.dbPoolSize > 120 && dbCpu > 85 ? (p.dbPoolSize - 120) * 0.15 : 0;

  // Queue backlog dynamics
  const effectiveThroughput =
    p.workerThroughput * (p.queuePartitioningEnabled ? 1.65 : 1);
  const arrivalPerMin = p.queueArrivalRate * p.rateLimitFactor;
  const tickMinutes = scenario.tickSeconds / 60;
  const queueDelta = (arrivalPerMin - effectiveThroughput) * tickMinutes;
  const queueBacklog = Math.max(0, Math.round(state.metrics.queueBacklog + queueDelta));

  // Latency & error rate
  const dbLatencyPenalty =
    dbCpu > 70 ? Math.pow((dbCpu - 70) / 5, 2) * 18 + poolContention * 12 : dbCpu * 1.1;
  const appLatencyPenalty = appCpu > 80 ? (appCpu - 80) * 14 : 0;
  const queueLatencyPenalty = queueBacklog > 1500 ? (queueBacklog - 1500) * 0.08 : 0;
  const latencyMs = Math.round(
    clamp(35 + dbLatencyPenalty + appLatencyPenalty + queueLatencyPenalty + jitter(12), 20, 9500),
  );

  const dbError = dbCpu > 82 ? (dbCpu - 82) * 1.9 : 0;
  const appError = appCpu > 88 ? (appCpu - 88) * 1.5 : 0;
  // Deliberate load shedding costs some errors, but must stay under the 2% recovery
  // threshold or throttling would make an otherwise fixed incident unwinnable.
  const rateLimitDrop = (1 - p.rateLimitFactor) * 6;
  const queueDrop = queueBacklog > 4000 ? Math.min(25, (queueBacklog - 4000) / 300) : 0;
  const errorRate = roundTo(clamp(dbError + appError + rateLimitDrop + queueDrop, 0, 100));

  // System health target
  const penalty =
    errorRate * 1.9 +
    Math.max(0, (latencyMs - 250) / 90) +
    Math.max(0, dbCpu - 80) * 0.8 +
    Math.max(0, queueBacklog - 1200) / 200;
  const targetHealth = clamp(100 - penalty, 0, 100);
  const systemHealth = roundTo(
    clamp(state.metrics.systemHealth + (targetHealth - state.metrics.systemHealth) * 0.5, 0, 100),
  );

  const nextMetrics: MetricsSnapshot = {
    rps: effectiveRps,
    latencyMs,
    errorRate,
    appCpu,
    dbCpu,
    dbConnections,
    cacheHitRate,
    queueBacklog,
    budget: state.metrics.budget,
    elapsedSeconds: nextElapsed,
    systemHealth,
  };

  // Decrement cooldowns
  const nextCooldowns: Record<string, number> = {};
  for (const [id, cd] of Object.entries(state.cooldowns)) {
    if (cd > 1) nextCooldowns[id] = cd - 1;
  }

  const queueHealthy =
    scenario.initialParameters.queueArrivalRate === 0 ||
    (queueBacklog <= 900 && effectiveThroughput >= arrivalPerMin);

  const isHealthyTick = systemHealth >= 85 && errorRate <= 2 && queueHealthy;
  const nextStableStreak = isHealthyTick ? state.stableStreak + 1 : 0;

  let nextPhase: GamePhase = state.phase;
  let nextOutcome = state.outcome;
  const nextTimeline = [...state.timeline];

  if (nextStableStreak >= 2) {
    nextPhase = "diagnosing";
    nextOutcome = "resolved";
    nextTimeline.push({
      id: `sys-resolved-${nextTickCount}`,
      timestampSec: nextElapsed,
      title: "Service Stabilized",
      detail: "System health and error rate met recovery thresholds.",
      kind: "system",
    });
  } else if (systemHealth <= 0 || nextElapsed >= scenario.maxDurationSeconds) {
    nextPhase = "diagnosing";
    nextOutcome = "failed";
    nextTimeline.push({
      id: `sys-failed-${nextTickCount}`,
      timestampSec: nextElapsed,
      title: "SLA Breach",
      detail:
        systemHealth <= 0
          ? "System health dropped to critical failure."
          : "Incident time limit exceeded.",
      kind: "system",
    });
  }

  return {
    ...state,
    tickCount: nextTickCount,
    phase: nextPhase,
    outcome: nextOutcome,
    stableStreak: nextStableStreak,
    metrics: nextMetrics,
    history: [...state.history, nextMetrics].slice(-60),
    cooldowns: nextCooldowns,
    timeline: nextTimeline,
  };
}

export function submitRootCause(
  state: SimulationState,
  scenario: ScenarioDefinition,
  rootCauseId: string,
): SimulationState {
  if (state.phase !== "diagnosing") return state;
  const validOption = scenario.rootCauseOptions.some((o) => o.id === rootCauseId);
  if (!validOption) return state;

  const score = calculateScore(state, scenario, rootCauseId);
  return {
    ...state,
    phase: "completed",
    selectedRootCauseId: rootCauseId,
    score,
  };
}
