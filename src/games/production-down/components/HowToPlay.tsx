"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion, useInView, useReducedMotion } from "motion/react";
import { BellRing, Check, Lock, LockOpen, MousePointer2, Pause, Play } from "lucide-react";
import { advanceTick, applyAction, createSimulation, startIncident } from "../engine/simulator";
import { blackFridayScenario as scenario } from "../scenarios/black-friday";
import { SystemTopology } from "./SystemTopology";

const HALF_BEAT_MS = 2600;
const STEPS = [
  { title: "The alert fires", text: "Something broke. Read what it means for customers." },
  { title: "Find evidence", text: "Inspect logs and metrics. Looking is free." },
  { title: "Unlock the fix", text: "Clues open the fixes that work. Guesses cost money." },
  { title: "Name the cause", text: "Prove what went wrong and get your grade." },
];

const find = (id: string) => scenario.actions.find((a) => a.id === id)!;
const inspect = find("inspect-app-logs");
const fix = find("enable-promo-cache");
const cause = scenario.rootCauseOptions.find((o) => o.isCorrect)!;

const outage = startIncident(createSimulation(scenario, 1));
const investigated = applyAction(outage, scenario, inspect.id);
const recovered = [1, 2].reduce(
  (state) => advanceTick(state, scenario),
  applyAction(investigated, scenario, fix.id),
);

/** Looping intro. Each step has two halves: the setup, then what the player's move causes. */
export function HowToPlay() {
  const reduced = useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const inView = useInView(root, { amount: 0.4 });
  const [half, setHalf] = useState(0);
  const [paused, setPaused] = useState(false);
  const running = inView && !paused && !reduced;

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setHalf((h) => (h + 1) % (STEPS.length * 2)), HALF_BEAT_MS);
    return () => clearTimeout(timer);
  }, [running, half]);

  const step = Math.floor(half / 2);
  const acted = half % 2 === 1;
  const sim = half >= 5 ? recovered : half >= 3 ? investigated : outage;

  return (
    <MotionConfig reducedMotion="user">
      <section ref={root} aria-label="How to play" className="mt-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl font-semibold text-white">How to Play</h2>
          {!reduced && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {paused ? "Play" : "Pause"}
            </button>
          )}
        </div>

        <ol className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex">
              <button
                type="button"
                aria-current={i === step ? "step" : undefined}
                // A stopped intro shows the finished step; a running one plays it from the start.
                onClick={() => setHalf(i * 2 + (running ? 0 : 1))}
                className={`relative flex w-full flex-col overflow-hidden rounded-lg border px-3.5 py-3 text-left transition-colors ${
                  i === step ? "border-emerald-500/60 bg-emerald-950/40" : "border-slate-800 bg-slate-900/70"
                }`}
              >
                <span className="block text-sm font-semibold text-white">
                  {i + 1}. {s.title}
                </span>
                <span className="mt-0.5 block text-xs text-slate-300">{s.text}</span>
                {i === step && (
                  <motion.span
                    key={running ? "running" : "stopped"}
                    className="absolute bottom-0 left-0 h-0.5 w-full origin-left bg-emerald-400"
                    initial={{ scaleX: running ? (acted ? 0.5 : 0) : 1 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: ((acted ? 1 : 2) * HALF_BEAT_MS) / 1000, ease: "linear" }}
                  />
                )}
              </button>
            </li>
          ))}
        </ol>

        {/* The steps above say the same thing in words, so the picture is hidden from assistive tech. */}
        <div aria-hidden inert className="mt-3">
          <SystemTopology
            metrics={sim.metrics}
            parameters={sim.parameters}
            selectedSource=""
            paused={!running}
          />
          <div className="relative mt-3 grid min-h-44 place-items-center overflow-hidden rounded-xl border border-slate-800 bg-slate-950/80 p-4 sm:min-h-36">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step}
                className="w-full max-w-xl"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3 }}
              >
                {step === 0 && <AlertBeat />}
                {step === 1 && <InspectBeat acted={acted} />}
                {step === 2 && <UnlockBeat acted={acted} />}
                {step === 3 && <DiagnoseBeat acted={acted} />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}

function AlertBeat() {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-rose-500/50 bg-rose-950/50 px-4 py-3">
      <motion.span
        className="origin-top text-rose-300"
        animate={{ rotate: [0, 18, -16, 12, -8, 0] }}
        transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 0.9 }}
      >
        <BellRing className="h-7 w-7" />
      </motion.span>
      <div>
        <p className="text-sm font-semibold text-white">{scenario.alertTitle}</p>
        <p className="mt-0.5 text-xs text-slate-300">Orders are timing out and carts fail to load.</p>
      </div>
    </div>
  );
}

function Cursor({ acted }: { acted: boolean }) {
  return (
    <motion.span
      className="absolute bottom-0 right-8 z-10 text-white drop-shadow-lg"
      initial={{ x: 70, y: 60, opacity: 0 }}
      animate={acted ? { x: 0, y: 14, opacity: 0 } : { x: 0, y: 14, opacity: 1, scale: [1, 1, 1, 0.75, 1] }}
      transition={{ duration: acted ? 0.3 : 1.6, delay: acted ? 0 : 0.5, ease: [0.3, 0.9, 0.3, 1] }}
    >
      <MousePointer2 className="h-6 w-6 fill-slate-950" />
    </motion.span>
  );
}

function InspectBeat({ acted }: { acted: boolean }) {
  return (
    <div className="space-y-2">
      <div
        className={`relative flex items-center justify-between rounded-xl border px-4 py-2.5 transition-colors ${
          acted ? "border-emerald-500/60" : "border-slate-700"
        }`}
      >
        <span className="text-sm font-semibold text-white">{inspect.label}</span>
        <span className="text-xs text-cyan-300">Free</span>
        <Cursor acted={acted} />
      </div>
      <motion.p
        className="origin-top rounded-lg bg-slate-900 px-4 py-2 font-mono text-xs text-slate-200"
        initial={false}
        animate={{ opacity: acted ? 1 : 0, y: acted ? 0 : -10 }}
        transition={{ duration: 0.35 }}
      >
        <span className="font-semibold text-amber-400">WARN</span> {inspect.revealLogs![0]!.message}
      </motion.p>
    </div>
  );
}

function UnlockBeat({ acted }: { acted: boolean }) {
  const Icon = acted ? Check : LockOpen;
  return (
    <motion.div
      className="relative rounded-xl border px-4 py-3"
      initial={{ borderColor: "rgb(51 65 85)", scale: 0.97 }}
      animate={{ borderColor: acted ? "rgb(52 211 153)" : "rgb(34 211 238)", scale: 1 }}
      transition={{ delay: acted ? 0 : 0.9, duration: 0.3 }}
    >
      <motion.div
        className="absolute inset-0 flex items-center gap-2 px-4 text-sm text-slate-300"
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ delay: acted ? 0 : 0.8, duration: 0.2 }}
      >
        <Lock className="h-4 w-4" /> Targeted fix locked
      </motion.div>
      <motion.div
        className="flex items-center justify-between gap-3"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: acted ? 0 : 1, duration: 0.25 }}
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-white">
          <Icon className="h-4 w-4 shrink-0 text-emerald-300" /> {fix.label}
        </span>
        <span className="text-xs text-amber-300">${fix.cost}</span>
      </motion.div>
    </motion.div>
  );
}

function DiagnoseBeat({ acted }: { acted: boolean }) {
  return (
    <div className="flex items-center gap-4">
      <div className="flex flex-1 items-center gap-3 rounded-xl border border-emerald-500/60 bg-emerald-950/40 px-4 py-3 text-sm text-white">
        <Check className="h-4 w-4 shrink-0 text-emerald-300" />
        {cause.label}
      </div>
      <motion.div
        className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border-2 border-emerald-400 text-4xl font-black text-emerald-300"
        initial={false}
        animate={acted ? { scale: 1, opacity: 1, rotate: -6 } : { scale: 2.2, opacity: 0, rotate: -18 }}
        transition={{ type: "spring", stiffness: 320, damping: 17 }}
      >
        S
      </motion.div>
    </div>
  );
}
