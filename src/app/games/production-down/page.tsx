import type { Metadata } from "next";
import { ArrowDown } from "lucide-react";
import { HowToPlay } from "@/games/production-down/components/HowToPlay";
import { ScenarioPicker } from "@/games/production-down/components/ScenarioPicker";
import { Badge } from "@/components/ui/Badge";
import { AdSlot } from "@/components/platform/AdSlot";

export const metadata: Metadata = {
  title: "Production Down — Incident Response Simulator",
  description:
    "Investigate realistic software outages, inspect logs and metrics, apply mitigations, and restore production health.",
};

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

      <a
        href="#incidents"
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
      >
        Choose an Incident <ArrowDown className="h-4 w-4" />
      </a>

      <HowToPlay />

      <AdSlot placement="scenario-select" />

      <ScenarioPicker />
    </div>
  );
}
