export type MetricKey =
  | "rps"
  | "latencyMs"
  | "errorRate"
  | "appCpu"
  | "dbCpu"
  | "dbConnections"
  | "cacheHitRate"
  | "queueBacklog"
  | "budget"
  | "elapsedSeconds"
  | "systemHealth";

export type Difficulty = "easy" | "medium" | "hard";

export type ActionCategory = "diagnostic" | "remediation";

export type ActionOutcomeQuality = "helpful" | "neutral" | "harmful";

export interface LogEntry {
  id: string;
  timestampSec: number;
  level: "INFO" | "WARN" | "ERROR";
  source: "app" | "db" | "cache" | "queue" | "deploy";
  message: string;
}

export interface TimelineEvent {
  id: string;
  timestampSec: number;
  title: string;
  detail: string;
  kind: "alert" | "action" | "system";
}

export interface MetricsSnapshot {
  rps: number;
  latencyMs: number;
  errorRate: number;
  appCpu: number;
  dbCpu: number;
  dbConnections: number;
  cacheHitRate: number;
  queueBacklog: number;
  budget: number;
  elapsedSeconds: number;
  systemHealth: number;
}

export interface ActionEffects {
  appCapacityDelta?: number;
  dbQueryCostMultiplier?: number;
  dbPoolDelta?: number;
  cacheHitTarget?: number;
  ttlJitterEnabled?: boolean;
  requestCoalescingEnabled?: boolean;
  staleFallbackEnabled?: boolean;
  workerThroughputDelta?: number;
  queuePartitioningEnabled?: boolean;
  rateLimitFactor?: number;
  /** Scales incoming traffic at its source, without rejecting anyone. */
  trafficMultiplier?: number;
  rollbackApplied?: boolean;
}

export interface ActionDefinition {
  id: string;
  label: string;
  description: string;
  category: ActionCategory;
  cost: number;
  cooldownTicks: number;
  maxUses: number;
  /** Role tag for future M2 cooperative mode */
  role: "app" | "infra" | "shared";
  outcomeQuality: ActionOutcomeQuality;
  explanation: string;
  revealLogs?: Omit<LogEntry, "id" | "timestampSec">[];
  effects: ActionEffects;
  /** Diagnostic action ids; running any one of them unlocks this action. */
  unlockedBy?: string[];
}

export interface RootCauseOption {
  id: string;
  label: string;
  isCorrect: boolean;
}

export interface LearningReportContent {
  whatCausedIncident: string;
  evidenceUsed: string[];
  alternativeApproaches: string[];
  engineeringConcepts: string[];
  realWorldApplication: string;
  furtherLearningSlugs: string[];
}

export interface ScenarioDefinition {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  difficulty: Difficulty;
  estimatedMinutes: number;
  alertTitle: string;
  businessImpact: string;
  serviceDependencies: string[];
  recentDeployments: string[];
  relevantMetrics: MetricKey[];
  tickSeconds: number;
  maxDurationSeconds: number;
  targetResolutionSeconds: number;
  initialBudget: number;
  initialMetrics: MetricsSnapshot;
  initialParameters: {
    baseRps: number;
    appCapacity: number;
    dbQueryCost: number;
    dbPoolSize: number;
    cacheHitTarget: number;
    ttlJitterEnabled: boolean;
    requestCoalescingEnabled: boolean;
    staleFallbackEnabled: boolean;
    stampedeActive: boolean;
    queueArrivalRate: number;
    workerThroughput: number;
    queuePartitioningEnabled: boolean;
    rateLimitFactor: number;
  };
  initialLogs: Omit<LogEntry, "id" | "timestampSec">[];
  actions: ActionDefinition[];
  rootCauseOptions: RootCauseOption[];
  learningReport: LearningReportContent;
}

export interface ActionRecord {
  actionId: string;
  label: string;
  timestampSec: number;
  cost: number;
  outcomeQuality: ActionOutcomeQuality;
  explanation: string;
}

export type GamePhase = "briefing" | "active" | "diagnosing" | "completed";

export interface ScoreBreakdown {
  systemRecovery: number;
  rootCause: number;
  costEfficiency: number;
  timeEfficiency: number;
  harmAvoidance: number;
  total: number;
  grade: "S" | "A" | "B" | "C" | "D";
}

export interface SimulationState {
  scenarioId: string;
  seed: number;
  tickCount: number;
  phase: GamePhase;
  outcome: "pending" | "resolved" | "failed";
  stableStreak: number;
  metrics: MetricsSnapshot;
  history: MetricsSnapshot[];
  parameters: ScenarioDefinition["initialParameters"];
  logs: LogEntry[];
  timeline: TimelineEvent[];
  actionHistory: ActionRecord[];
  actionUses: Record<string, number>;
  cooldowns: Record<string, number>;
  selectedRootCauseId: string | null;
  score: ScoreBreakdown | null;
}
