import { scenarioSchema } from "../engine/schema";
import type { ScenarioDefinition } from "../types";
import { blackFridayScenario } from "./black-friday";
import { neverEndingQueueScenario } from "./never-ending-queue";
import { cacheAvalancheScenario } from "./cache-avalanche";

export const PRODUCTION_DOWN_SCENARIOS: ScenarioDefinition[] = [
  blackFridayScenario,
  neverEndingQueueScenario,
  cacheAvalancheScenario,
].map((scenario) => scenarioSchema.parse(scenario));

export function getScenarioBySlug(slug: string): ScenarioDefinition | undefined {
  return PRODUCTION_DOWN_SCENARIOS.find((s) => s.slug === slug);
}

export function getScenarioById(id: string): ScenarioDefinition | undefined {
  return PRODUCTION_DOWN_SCENARIOS.find((s) => s.id === id);
}
