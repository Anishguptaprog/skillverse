import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";
import {
  decodeResultSearchParams,
  encodeResultSearchParams,
} from "@/lib/security/resultToken";
import { getScenarioById } from "@/games/production-down/scenarios";
import { DAILY_ID, DAILY_SLUG } from "@/games/production-down/scenarios/daily";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const raw = await searchParams;
  const decoded = decodeResultSearchParams(raw);
  if (!decoded) {
    return { title: "Incident Result" };
  }
  const scenario = getScenarioById(decoded.scenarioId);
  const title = `${scenario?.title ?? "Production Down"} — Grade ${decoded.grade} (${decoded.score}/100)`;
  const ogQuery = encodeResultSearchParams(decoded);

  return {
    title,
    description: `Incident ${decoded.outcome} in ${decoded.elapsedSec}s with $${decoded.budgetLeft} budget remaining.`,
    openGraph: {
      title,
      images: [`/api/og/result?${ogQuery}`],
    },
    twitter: {
      card: "summary_large_image",
      title,
      images: [`/api/og/result?${ogQuery}`],
    },
  };
}

export default async function ShareableResultPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const result = decodeResultSearchParams(raw);

  if (!result) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-white">Invalid or Incomplete Result Link</h1>
        <p className="mt-2 text-sm text-slate-400">
          This shareable summary link could not be validated.
        </p>
        <Link
          href="/play/production-down"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950"
        >
          Play Production Down <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const scenario = getScenarioById(result.scenarioId);
  const isDaily = result.scenarioId === DAILY_ID;
  const replaySlug = isDaily ? DAILY_SLUG : scenario?.slug;
  const ogQuery = encodeResultSearchParams(result);

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <Card className="border-emerald-500/30 p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={result.outcome === "resolved" ? "emerald" : "rose"}>
            {result.outcome === "resolved" ? "Incident Resolved" : "SLA Breached"}
          </Badge>
          <Badge variant="cyan">Grade {result.grade}</Badge>
        </div>

        <h1 className="mt-3 text-2xl font-bold text-white">
          {isDaily ? "Daily Incident" : (scenario?.title ?? "Production Down")}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Shareable Incident Report Card · Seed #{result.seed}
        </p>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-center">
            <p className="text-xs text-slate-400">Score</p>
            <p className="mt-1 font-mono text-2xl font-bold text-white">
              {result.score}
              <span className="text-xs text-slate-500">/100</span>
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-center">
            <p className="text-xs text-slate-400">Time</p>
            <p className="mt-1 font-mono text-2xl font-bold text-white">
              {result.elapsedSec}s
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-center">
            <p className="text-xs text-slate-400">Budget Left</p>
            <p className="mt-1 font-mono text-2xl font-bold text-cyan-300">
              ${result.budgetLeft}
            </p>
          </div>
        </div>

        {/* Dynamic OG image preview */}
        <div className="mt-6 overflow-hidden rounded-xl border border-slate-800">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/og/result?${ogQuery}`}
            alt="Production Down Result Card"
            className="h-auto w-full"
          />
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={`/play/production-down${replaySlug ? `?scenario=${replaySlug}` : ""}`}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <RotateCcw className="h-4 w-4" /> Beat This Score
          </Link>
          <Link
            href="/games"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-200 hover:border-slate-500"
          >
            Explore Games
          </Link>
        </div>
      </Card>
    </div>
  );
}
