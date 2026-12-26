import type {
  ScenarioDefinition,
  ScoreBreakdown,
  SimulationState,
} from "../types";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function calculateScore(
  state: SimulationState,
  scenario: ScenarioDefinition,
  selectedRootCauseId: string,
): ScoreBreakdown {
  const systemRecovery =
    state.outcome === "resolved"
      ? 40
      : Math.round((clamp(state.metrics.systemHealth, 0, 80) / 100) * 28);

  const selectedOption = scenario.rootCauseOptions.find(
    (o) => o.id === selectedRootCauseId,
  );
  const rootCause = selectedOption?.isCorrect ? 25 : 0;

  const budgetRatio = clamp(state.metrics.budget / scenario.initialBudget, 0, 1);
  const costEfficiency = Math.round(budgetRatio * 15);

  const timeRatio = clamp(
    1 -
      Math.max(0, state.metrics.elapsedSeconds - scenario.tickSeconds * 2) /
        scenario.maxDurationSeconds,
    0,
    1,
  );
  const timeEfficiency =
    state.outcome === "resolved"
      ? Math.round(timeRatio * 10)
      : Math.round(timeRatio * 4);

  const harmfulCount = state.actionHistory.filter(
    (a) => a.outcomeQuality === "harmful",
  ).length;
  const harmAvoidance = Math.max(0, 10 - harmfulCount * 4);

  const total = clamp(
    systemRecovery + rootCause + costEfficiency + timeEfficiency + harmAvoidance,
    0,
    100,
  );

  const grade: ScoreBreakdown["grade"] =
    total >= 90
      ? "S"
      : total >= 80
        ? "A"
        : total >= 70
          ? "B"
          : total >= 55
            ? "C"
            : "D";

  return {
    systemRecovery,
    rootCause,
    costEfficiency,
    timeEfficiency,
    harmAvoidance,
    total,
    grade,
  };
}
