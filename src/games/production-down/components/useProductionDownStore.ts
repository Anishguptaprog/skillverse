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
import { DAILY_SLUG, dayNumber, getDailyIncident } from "../scenarios/daily";
import { TWISTS, applyTwist, type TwistId } from "../scenarios/twists";
import type { ScenarioDefinition, SimulationState } from "../types";

interface ProductionDownStore {
  scenario: ScenarioDefinition;
  sim: SimulationState;
  twist: (typeof TWISTS)[number] | null;
  autoTick: boolean;
  selectScenario: (slug: string, twistId?: TwistId) => void;
  /** Co-op: loads the exact run the team agreed on. Ignores unknown scenarios. */
  loadRun: (slug: string, seed: number) => void;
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
  twist: null,
  autoTick: true,

  selectScenario: (slug, twistId) => {
    if (slug === DAILY_SLUG) {
      const { scenario, twist, seed } = getDailyIncident(dayNumber(Date.now()));
      set({ scenario, twist, sim: createSimulation(scenario, seed), autoTick: true });
      return;
    }
    const base = getScenarioBySlug(slug) ?? defaultScenario;
    const twist = TWISTS.find((t) => t.id === twistId) ?? null;
    const scenario = twist ? applyTwist(base, twist.id) : base;
    set({
      scenario,
      twist,
      sim: createSimulation(scenario, 104729),
      autoTick: true,
    });
  },

  loadRun: (slug, seed) => {
    const scenario = getScenarioBySlug(slug);
    if (!scenario || !Number.isSafeInteger(seed) || seed < 0) return;
    set({ scenario, twist: null, sim: createSimulation(scenario, seed), autoTick: true });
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
    const { scenario, sim } = get();
    // The daily seed is its day number, which must survive a restart.
    const nextSeed = scenario.slug === DAILY_SLUG ? sim.seed : seed;
    set({ sim: createSimulation(scenario, nextSeed), autoTick: true });
  },
}));
