"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, Flame } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { currentStreak } from "@/lib/progress";
import { useProgress } from "@/lib/useProgress";
import { PRODUCTION_DOWN_SCENARIOS } from "../scenarios";
import { DAILY_SLUG, getDailyIncident } from "../scenarios/daily";
import { useToday } from "./useToday";

const DIFFICULTY_VARIANT = { easy: "emerald", medium: "amber", hard: "rose" } as const;

export function ScenarioPicker() {
  const progress = useProgress();
  const today = useToday();
  const daily = today === null ? null : getDailyIncident(today);
  const streak = today === null ? 0 : currentStreak(progress, today);
  const playedToday = today !== null && progress.daily?.lastDay === today;
  const solved = PRODUCTION_DOWN_SCENARIOS.filter((s) => progress.best[s.id]).length;

  return (
    <MotionConfig reducedMotion="user">
      <section className="mt-10 rounded-2xl border border-cyan-500/40 bg-gradient-to-r from-cyan-950/60 to-slate-900 p-5 sm:flex sm:items-center sm:justify-between sm:gap-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="cyan">
              <CalendarDays className="mr-1 h-3 w-3" /> New every day
            </Badge>
            {daily && <Badge variant="amber">Twist: {daily.twist.label}</Badge>}
            {streak > 0 && (
              <Badge variant="rose">
                <Flame className="mr-1 h-3 w-3" /> {streak}-day streak
              </Badge>
            )}
          </div>
          <h2 className="mt-3 text-xl font-semibold text-white">Daily Incident</h2>
          <p className="mt-1 text-sm text-slate-300">
            {playedToday
              ? `Today's result: ${progress.daily!.score}/100, grade ${progress.daily!.grade}. A new one starts at 00:00 UTC.`
              : "A mystery outage, the same for every player today. Your first try sets your result."}
          </p>
        </div>
        <Link
          href={`/play/production-down?scenario=${DAILY_SLUG}`}
          className="mt-4 inline-flex shrink-0 items-center gap-2 rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 sm:mt-0"
        >
          {playedToday ? "Practice It Again" : "Play Today's Incident"}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      <div id="incidents" className="mt-10 flex scroll-mt-24 items-baseline justify-between gap-4">
        <h2 className="text-xl font-semibold text-white">Choose an Incident</h2>
        <p className="text-sm text-slate-300">
          {solved}/{PRODUCTION_DOWN_SCENARIOS.length} played
        </p>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PRODUCTION_DOWN_SCENARIOS.map((scenario) => {
          const best = progress.best[scenario.id];
          return (
            <motion.div key={scenario.id} whileHover={{ y: -4 }} className="flex">
              <Card className="flex w-full flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={DIFFICULTY_VARIANT[scenario.difficulty]}>{scenario.difficulty}</Badge>
                    <span className="text-xs text-slate-300">
                      {best ? `Best: ${best.grade} (${best.score})` : `~${scenario.estimatedMinutes} min`}
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-white">{scenario.title}</h3>
                  <p className="mt-2 text-sm text-slate-300">{scenario.subtitle}</p>
                </div>
                <Link
                  href={`/play/production-down?scenario=${scenario.slug}`}
                  aria-label={`${best ? "Beat your score" : "Start incident"}: ${scenario.title}`}
                  className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                >
                  {best ? "Beat Your Score" : "Start Incident"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </MotionConfig>
  );
}
