import { scenarioSchema } from "../engine/schema";
import type { ScenarioDefinition } from "../types";
import { blackFridayScenario } from "./black-friday";
import { neverEndingQueueScenario } from "./never-ending-queue";
import { cacheAvalancheScenario } from "./cache-avalanche";
import { fridayDeployScenario } from "./friday-deploy";
import { viralMomentScenario } from "./viral-moment";
import { poisonMessageScenario } from "./poison-message";
import { scraperSwarmScenario } from "./scraper-swarm";
import { retryStormScenario } from "./retry-storm";

export const PRODUCTION_DOWN_SCENARIOS: ScenarioDefinition[] = [
  blackFridayScenario,
  fridayDeployScenario,
  viralMomentScenario,
  neverEndingQueueScenario,
  poisonMessageScenario,
  scraperSwarmScenario,
  cacheAvalancheScenario,
  retryStormScenario,
].map((scenario) => scenarioSchema.parse(scenario));

export function getScenarioBySlug(slug: string): ScenarioDefinition | undefined {
  return PRODUCTION_DOWN_SCENARIOS.find((s) => s.slug === slug);
}

export function getScenarioById(id: string): ScenarioDefinition | undefined {
  return PRODUCTION_DOWN_SCENARIOS.find((s) => s.id === id);
}
