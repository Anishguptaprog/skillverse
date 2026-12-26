import type { ScenarioDefinition } from "../types";

export type TwistId = "half-budget" | "short-sla" | "traffic-surge";

export const TWISTS: { id: TwistId; label: string; detail: string }[] = [
  { id: "half-budget", label: "Half Budget", detail: "You have half the usual incident budget." },
  { id: "short-sla", label: "Short SLA", detail: "You have 40% less time." },
  { id: "traffic-surge", label: "Traffic Surge", detail: "15% more traffic than usual." },
];

/** Returns a harder copy of the scenario. Every combination must stay winnable (see unit tests). */
export function applyTwist(scenario: ScenarioDefinition, twist: TwistId): ScenarioDefinition {
  if (twist === "half-budget") {
    const budget = Math.round(scenario.initialBudget / 2);
    return {
      ...scenario,
      initialBudget: budget,
      initialMetrics: { ...scenario.initialMetrics, budget },
    };
  }
  if (twist === "short-sla") {
    return { ...scenario, maxDurationSeconds: Math.round((scenario.maxDurationSeconds * 0.6) / 20) * 20 };
  }
  const { initialParameters: params, initialMetrics: metrics } = scenario;
  return {
    ...scenario,
    initialMetrics: { ...metrics, rps: Math.round(metrics.rps * 1.15) },
    initialParameters: {
      ...params,
      baseRps: Math.round(params.baseRps * 1.15),
      queueArrivalRate: Math.round(params.queueArrivalRate * 1.15),
    },
  };
}
