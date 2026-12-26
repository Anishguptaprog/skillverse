import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { PRODUCTION_DOWN_SCENARIOS } from "@/games/production-down/scenarios";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { AdSlot } from "@/components/platform/AdSlot";

export const metadata: Metadata = {
  title: "Production Down — Incident Response Simulator",
  description:
    "Investigate realistic software outages, inspect logs and metrics, apply mitigations, and restore production health.",
};

const DIFFICULTY_VARIANT = {
  easy: "emerald",
  medium: "amber",
  hard: "rose",
} as const;

export default function ProductionDownLandingPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="emerald">Playable Solo</Badge>
        <Badge variant="cyan">Co-op Coming in M2</Badge>
      </div>

      <h1 className="mt-4 text-3xl font-bold text-white sm:text-4xl">
        Production Down
      </h1>
      <p className="mt-3 max-w-2xl text-base text-slate-300">
        You are on-call when P1 alerts fire. Inspect telemetry and logs, avoid costly knee-jerk
        mistakes, stabilize the system, and identify the true root cause.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          "1. Read alert & business impact",
          "2. Inspect logs & metrics before spending budget",
          "3. Stabilize health & diagnose root cause",
        ].map((step) => (
          <div
            key={step}
            className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 text-xs text-slate-200"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{step}</span>
          </div>
        ))}
      </div>

      <AdSlot placement="scenario-select" />

      <h2 className="mt-10 text-xl font-semibold text-white">Choose an Incident Scenario</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {PRODUCTION_DOWN_SCENARIOS.map((scenario) => (
          <Card key={scenario.id} className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <Badge variant={DIFFICULTY_VARIANT[scenario.difficulty]}>
                  {scenario.difficulty}
                </Badge>
                <span className="text-xs text-slate-400">~{scenario.estimatedMinutes} min</span>
              </div>
              <h3 className="mt-3 text-lg font-semibold text-white">{scenario.title}</h3>
              <p className="mt-2 text-sm text-slate-300">{scenario.subtitle}</p>
            </div>
            <Link
              href={`/play/production-down?scenario=${scenario.slug}`}
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              Start Incident
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
}
