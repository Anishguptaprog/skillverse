import { create } from "zustand";
import {
  advanceTick,
  applyAction,
  createSimulation,
  proceedToDiagnosis,
  startIncident,
  submitRootCause,
} from "../engine/simulator";
import {
  PRODUCTION_DOWN_SCENARIOS,
  getScenarioBySlug,
} from "../scenarios";
import type { ScenarioDefinition, SimulationState } from "../types";

interface ProductionDownStore {
  scenario: ScenarioDefinition;
  sim: SimulationState;
  autoTick: boolean;
  selectScenario: (slug: string, seed?: number) => void;
  start: () => void;
  tick: () => void;
  runAction: (actionId: string) => void;
  goToDiagnosis: () => void;
  submitDiagnosis: (rootCauseId: string) => void;
  toggleAutoTick: () => void;
  restart: (seed?: number) => void;
}

const defaultScenario = PRODUCTION_DOWN_SCENARIOS[0]!;

export const useProductionDownStore = create<ProductionDownStore>((set, get) => ({
  scenario: defaultScenario,
  sim: createSimulation(defaultScenario, 104729),
  autoTick: true,

  selectScenario: (slug, seed = 104729) => {
    const found = getScenarioBySlug(slug) ?? defaultScenario;
    set({
      scenario: found,
      sim: createSimulation(found, seed),
      autoTick: true,
    });
  },

  start: () => {
    set((s) => ({ sim: startIncident(s.sim) }));
  },

  tick: () => {
    const { sim, scenario } = get();
    set({ sim: advanceTick(sim, scenario) });
  },

  runAction: (actionId) => {
    const { sim, scenario } = get();
    set({ sim: applyAction(sim, scenario, actionId) });
  },

  goToDiagnosis: () => {
    set((s) => ({ sim: proceedToDiagnosis(s.sim) }));
  },

  submitDiagnosis: (rootCauseId) => {
    const { sim, scenario } = get();
    set({ sim: submitRootCause(sim, scenario, rootCauseId) });
  },

  toggleAutoTick: () => {
    set((s) => ({ autoTick: !s.autoTick }));
  },

  restart: (seed = 104729) => {
    const { scenario } = get();
    set({ sim: createSimulation(scenario, seed), autoTick: true });
  },
}));
