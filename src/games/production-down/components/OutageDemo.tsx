"use client";

import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { MotionConfig, useReducedMotion } from "motion/react";
import { applyAction, createSimulation, startIncident, advanceTick } from "../engine/simulator";
import { blackFridayScenario } from "../scenarios/black-friday";
import { SystemTopology } from "./SystemTopology";

const outage = startIncident(createSimulation(blackFridayScenario, 1));
const fixed = ["inspect-app-logs", "enable-promo-cache"].reduce(
  (state, id) => applyAction(state, blackFridayScenario, id),
  outage,
);
const recovered = advanceTick(advanceTick(fixed, blackFridayScenario), blackFridayScenario);

/** Homepage preview: loops the real simulation between an outage and its fix. */
export function OutageDemo() {
  const [isFixed, setIsFixed] = useState(false);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || paused) return;
    const timer = setInterval(() => setIsFixed((v) => !v), 6000);
    return () => clearInterval(timer);
  }, [reduced, paused]);

  const sim = isFixed ? recovered : outage;
  return (
    <MotionConfig reducedMotion="user">
      <figure className="mt-12">
        <div inert>
          <SystemTopology
            metrics={sim.metrics}
            parameters={sim.parameters}
            selectedSource=""
            paused={paused}
          />
        </div>
        <figcaption className="mt-3 flex items-center justify-center gap-3 text-sm text-slate-300">
          {!reduced && (
            <button
              type="button"
              aria-label={paused ? "Play animation" : "Pause animation"}
              onClick={() => setPaused((p) => !p)}
              className="rounded-md border border-slate-700 p-1.5 text-slate-200 hover:border-slate-500"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
          )}
          {isFixed
            ? "Cache on: most requests never reach the database."
            : "Cache bypassed: every request piles onto the database."}
        </figcaption>
      </figure>
    </MotionConfig>
  );
}
