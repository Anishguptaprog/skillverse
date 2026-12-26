import { describe, expect, it } from "vitest";
import {
  advanceTick,
  applyAction,
  canExecuteAction,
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
import { DAILY_SLUG, getDailyIncident } from "@/games/production-down/scenarios/daily";
import { TWISTS, applyTwist } from "@/games/production-down/scenarios/twists";
import type { ScenarioDefinition } from "@/games/production-down/types";
import { shuffleWithSeed } from "@/lib/prng";

describe("Production Down scenario validation", () => {
  it("validates all scenarios against scenarioSchema", () => {
    expect(PRODUCTION_DOWN_SCENARIOS.length).toBe(8);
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
    good = applyAction(good, scenario, "inspect-app-logs");
    good = applyAction(good, scenario, "inspect-slow-queries");
    good = applyAction(good, scenario, "inspect-deployments");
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
    state = applyAction(state, scenario, "inspect-queue-metrics");
    state = applyAction(state, scenario, "rebalance-partitions");
    state = applyAction(state, scenario, "scale-workers");
    for (let i = 0; i < 12 && state.phase === "active"; i++) {
      state = advanceTick(state, scenario);
    }
    expect(state.metrics.queueBacklog).toBeLessThan(2000);
    expect(state.outcome).toBe("resolved");
  });

  it("breaks cache avalanche stampede with TTL jitter + coalescing", () => {
    const scenario = getScenarioBySlug("cache-avalanche")!;
    let state = startIncident(createSimulation(scenario, 7));
    state = applyAction(state, scenario, "inspect-cache-stats");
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

/** Plays the given actions in order, then lets the clock run to the end. */
function play(scenario: ScenarioDefinition, actionIds: string[], seed = 11) {
  let state = startIncident(createSimulation(scenario, seed));
  for (const id of actionIds) state = applyAction(state, scenario, id);
  while (state.phase === "active") state = advanceTick(state, scenario);
  return state;
}

function finalScore(scenario: ScenarioDefinition, actionIds: string[]) {
  const correct = scenario.rootCauseOptions.find((o) => o.isCorrect)!;
  return submitRootCause(play(scenario, actionIds), scenario, correct.id).score!;
}

describe("Evidence unlocks targeted fixes", () => {
  const scenario = getScenarioBySlug("black-friday-meltdown")!;
  const index = scenario.actions.find((a) => a.id === "add-db-index")!;

  it("refuses a targeted fix until a clue that points to it is found", () => {
    const start = startIncident(createSimulation(scenario, 5));
    expect(canExecuteAction(start, index).allowed).toBe(false);
    expect(applyAction(start, scenario, index.id)).toBe(start);

    const informed = applyAction(start, scenario, "inspect-slow-queries");
    expect(canExecuteAction(informed, index).allowed).toBe(true);
  });

  it("only gates fixes behind diagnostics that exist in the same scenario", () => {
    for (const sc of PRODUCTION_DOWN_SCENARIOS) {
      const clues = sc.actions.filter((a) => a.category === "diagnostic").map((a) => a.id);
      const gated = sc.actions.filter((a) => a.unlockedBy);
      expect(gated.length, sc.id).toBeGreaterThan(0);
      for (const a of gated) {
        expect(a.unlockedBy!.length, a.id).toBeGreaterThan(0);
        for (const id of a.unlockedBy!) expect(clues, a.id).toContain(id);
      }
    }
  });

  it("scores a proven diagnosis above a lucky one", () => {
    const proven = finalScore(scenario, [
      "inspect-app-logs",
      "inspect-slow-queries",
      "inspect-deployments",
      "add-db-index",
    ]);
    const oneClue = finalScore(scenario, ["inspect-slow-queries", "add-db-index"]);
    const guessed = finalScore(scenario, []);
    expect(proven.rootCause).toBe(25);
    expect(oneClue.rootCause).toBe(15);
    expect(guessed.rootCause).toBe(10);
    expect(proven.grade).toBe("S");
    expect(oneClue.total).toBeLessThan(proven.total);
  });
});

const SOLUTIONS: Record<string, string[]> = {
  "friday-deploy": ["rollback-release"],
  "black-friday-meltdown": ["add-db-index"],
  "viral-moment": ["add-app-servers"],
  "never-ending-queue": ["rebalance-partitions", "scale-workers"],
  "poison-message": ["enable-dead-letter-queue"],
  "scraper-swarm": ["block-scrapers"],
  "retry-storm": ["enable-backoff"],
  "cache-avalanche": ["enable-ttl-jitter"],
};
const cluesOf = (sc: ScenarioDefinition) =>
  sc.actions.filter((a) => a.category === "diagnostic").map((a) => a.id);

describe("Scenario fairness", () => {
  it("never lets a non-harmful action make a solved incident unwinnable", () => {
    for (const sc of PRODUCTION_DOWN_SCENARIOS) {
      for (const extra of sc.actions.filter((a) => a.outcomeQuality !== "harmful")) {
        const end = play(sc, [...cluesOf(sc), extra.id, ...SOLUTIONS[sc.id]!]);
        expect(end.outcome, `${sc.id} + ${extra.id}`).toBe("resolved");
      }
    }
  });

  it("is never resolved by waiting or by harmful actions alone", () => {
    for (const sc of PRODUCTION_DOWN_SCENARIOS) {
      const harmful = sc.actions.filter((a) => a.outcomeQuality === "harmful").map((a) => a.id);
      expect(harmful.length, sc.id).toBeGreaterThan(0);
      expect(play(sc, []).outcome, sc.id).toBe("failed");
      expect(play(sc, harmful).outcome, `${sc.id} harmful`).toBe("failed");
    }
  });

  it("stays winnable after a full investigation under every twist", () => {
    for (const sc of PRODUCTION_DOWN_SCENARIOS) {
      for (const twist of TWISTS) {
        const twisted = scenarioSchema.parse(applyTwist(sc, twist.id));
        for (const seed of [1, 99, 20813, 7919]) {
          const end = play(twisted, [...cluesOf(sc), ...SOLUTIONS[sc.id]!], seed);
          expect(end.outcome, `${sc.id} / ${twist.id} / ${seed}`).toBe("resolved");
        }
      }
    }
  });
});

describe("Daily incident", () => {
  it("gives everyone the same incident on the same day", () => {
    expect(getDailyIncident(20813)).toEqual(getDailyIncident(20813));
    expect(getDailyIncident(20813).seed).toBe(20813);
  });

  it("goes through every scenario before repeating one", () => {
    const n = PRODUCTION_DOWN_SCENARIOS.length;
    const alerts = Array.from({ length: n }, (_, i) => getDailyIncident(n * 100 + i).scenario.alertTitle);
    expect(new Set(alerts).size).toBe(n);
  });

  it("does not give the scenario away in its title or id", () => {
    const { scenario } = getDailyIncident(20813);
    expect(scenario.title).toBe("Daily Incident");
    expect(scenario.slug).toBe(DAILY_SLUG);
    expect(PRODUCTION_DOWN_SCENARIOS.map((s) => s.id)).not.toContain(scenario.id);
  });
});

describe("shuffleWithSeed", () => {
  it("is deterministic, keeps every item and leaves the input alone", () => {
    const input = ["a", "b", "c", "d"];
    const out = shuffleWithSeed(input, 42);
    expect(out).toEqual(shuffleWithSeed(input, 42));
    expect([...out].sort()).toEqual(input);
    expect(input).toEqual(["a", "b", "c", "d"]);
  });

  it("moves the first item around across seeds", () => {
    const positions = new Set(
      Array.from({ length: 40 }, (_, seed) => shuffleWithSeed(["a", "b", "c", "d"], seed).indexOf("a")),
    );
    expect(positions.size).toBe(4);
  });
});
