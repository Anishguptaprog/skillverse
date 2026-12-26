import Link from "next/link";
import { ArrowRight, Activity, ShieldCheck, Sparkles, Clock } from "lucide-react";
import { GAMES_CATALOG } from "@/lib/siteConfig";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { OutageDemo } from "@/games/production-down/components/OutageDemo";

export default function HomePage() {
  const liveGames = GAMES_CATALOG.filter((g) => g.status === "live");
  const upcomingGames = GAMES_CATALOG.filter((g) => g.status === "upcoming");

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Hero */}
      <section className="mx-auto max-w-3xl text-center">
        <Badge variant="emerald">Free Browser Simulations — No Signup</Badge>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Master real-world engineering by fixing broken systems
        </h1>
        <p className="mt-4 text-base text-slate-300 sm:text-lg">
          SkillVerse turns practical software, infrastructure, and decision-making skills into
          fast, replayable simulation games.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/play/production-down"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
          >
            Play Production Down
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/games"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white"
          >
            Browse All Games
          </Link>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <Activity className="h-4 w-4 text-emerald-400" /> Deterministic telemetry
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-cyan-400" /> 2–4 min sessions
          </span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-violet-400" /> Zero trackers or signup walls
          </span>
        </div>
      </section>

      <OutageDemo />

      {/* Featured Live Game */}
      <section className="mt-16">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">Playable Now</h2>
          <Link href="/games/production-down" className="text-sm text-emerald-400 hover:underline">
            View details
          </Link>
        </div>
        <div className="mt-4 grid gap-6">
          {liveGames.map((game) => (
            <Card
              key={game.slug}
              className="border-emerald-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 p-6"
            >
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="emerald">Live</Badge>
                    <Badge variant="cyan">{game.category}</Badge>
                    <Badge variant="slate">{game.duration}</Badge>
                  </div>
                  <h3 className="mt-3 text-2xl font-bold text-white">{game.title}</h3>
                  <p className="mt-2 text-sm text-slate-300">{game.tagline}</p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-3">
                  <Link
                    href={`/games/${game.slug}`}
                    className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-500"
                  >
                    Scenarios & Rules
                  </Link>
                  <Link
                    href={`/play/${game.slug}`}
                    className="rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
                  >
                    Launch Simulator
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Upcoming Roadmap */}
      <section className="mt-14">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-400" />
          <h2 className="text-xl font-semibold text-white">Upcoming Games</h2>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {upcomingGames.map((game) => (
            <Card key={game.slug} className="flex flex-col justify-between opacity-85">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="slate">Upcoming</Badge>
                  <span className="text-xs text-slate-500">{game.category}</span>
                </div>
                <h3 className="mt-3 text-lg font-semibold text-white">{game.title}</h3>
                <p className="mt-1.5 text-sm text-slate-400">{game.tagline}</p>
              </div>
              <p className="mt-4 text-xs text-slate-500">
                {game.players} · {game.duration}
              </p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
