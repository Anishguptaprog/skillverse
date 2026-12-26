import { describe, expect, it } from "vitest";
import {
  advanceTick,
  applyAction,
  createSimulation,
  proceedToDiagnosis,
  startIncident,
  submitRootCause,
} from "@/games/production-down/engine/simulator";
import { scenarioSchema } from "@/games/production-down/engine/schema";
import {
  PRODUCTION_DOWN_SCENARIOS,
  getScenarioBySlug,
} from "@/games/production-down/scenarios";

describe("Production Down scenario validation", () => {
  it("validates all scenarios against scenarioSchema", () => {
    expect(PRODUCTION_DOWN_SCENARIOS.length).toBe(3);
    for (const scenario of PRODUCTION_DOWN_SCENARIOS) {
      expect(() => scenarioSchema.parse(scenario)).not.toThrow();
    }
  });
});

describe("Production Down deterministic simulator", () => {
  it("produces identical metrics for identical seed and actions", () => {
    const scenario = getScenarioBySlug("black-friday-meltdown")!;
    const run = () => {
      let state = startIncident(createSimulation(scenario, 12345));
      state = applyAction(state, scenario, "inspect-slow-queries");
      state = applyAction(state, scenario, "add-db-index");
      state = applyAction(state, scenario, "enable-promo-cache");
      state = advanceTick(state, scenario);
      return state;
    };

    const a = run();
    const b = run();
    expect(a.metrics).toEqual(b.metrics);
    expect(a.logs).toEqual(b.logs);
  });

  it("rewards helpful database fix and penalizes harmful app scaling", () => {
    const scenario = getScenarioBySlug("black-friday-meltdown")!;

    let bad = startIncident(createSimulation(scenario, 99));
    const initialDbCpu = bad.metrics.dbCpu;
    bad = applyAction(bad, scenario, "add-app-servers");
    expect(bad.metrics.budget).toBe(700);
    expect(bad.metrics.dbCpu).toBeGreaterThanOrEqual(85);
    expect(bad.actionHistory[0]?.outcomeQuality).toBe("harmful");

    let good = startIncident(createSimulation(scenario, 99));
    good = applyAction(good, scenario, "add-db-index");
    good = applyAction(good, scenario, "enable-promo-cache");
    for (let i = 0; i < 6 && good.phase === "active"; i++) {
      good = advanceTick(good, scenario);
    }

    expect(good.metrics.dbCpu).toBeLessThan(initialDbCpu);
    expect(good.metrics.systemHealth).toBeGreaterThan(80);
    expect(good.phase).toBe("diagnosing");
    expect(good.outcome).toBe("resolved");

    const correctOpt = scenario.rootCauseOptions.find((o) => o.isCorrect)!;
    const completed = submitRootCause(good, scenario, correctOpt.id);
    expect(completed.phase).toBe("completed");
    expect(completed.score).not.toBeNull();
    expect(completed.score!.total).toBeGreaterThanOrEqual(85);
    expect(completed.score!.rootCause).toBe(25);
  });

  it("resolves queue backlog when consumers are scaled and partitioned", () => {
    const scenario = getScenarioBySlug("never-ending-queue")!;
    let state = startIncident(createSimulation(scenario, 42));
    state = applyAction(state, scenario, "rebalance-partitions");
    state = applyAction(state, scenario, "scale-workers");
    for (let i = 0; i < 8 && state.phase === "active"; i++) {
      state = advanceTick(state, scenario);
    }
    expect(state.metrics.queueBacklog).toBeLessThan(2000);
    expect(state.outcome).toBe("resolved");
  });

  it("breaks cache avalanche stampede with TTL jitter + coalescing", () => {
    const scenario = getScenarioBySlug("cache-avalanche")!;
    let state = startIncident(createSimulation(scenario, 7));
    state = applyAction(state, scenario, "enable-ttl-jitter");
    state = applyAction(state, scenario, "enable-request-coalescing");
    for (let i = 0; i < 6 && state.phase === "active"; i++) {
      state = advanceTick(state, scenario);
    }
    expect(state.metrics.cacheHitRate).toBeGreaterThan(75);
    expect(state.outcome).toBe("resolved");
  });

  it("handles early diagnosis submission safely", () => {
    const scenario = getScenarioBySlug("black-friday-meltdown")!;
    let state = startIncident(createSimulation(scenario, 1));
    state = proceedToDiagnosis(state);
    expect(state.phase).toBe("diagnosing");
    const wrongOpt = scenario.rootCauseOptions.find((o) => !o.isCorrect)!;
    state = submitRootCause(state, scenario, wrongOpt.id);
    expect(state.phase).toBe("completed");
    expect(state.score?.rootCause).toBe(0);
  });
});
