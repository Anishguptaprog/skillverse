import type { Metadata } from "next";
import Link from "next/link";
import { GAMES_CATALOG } from "@/lib/siteConfig";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { AdSlot } from "@/components/platform/AdSlot";

export const metadata: Metadata = {
  title: "Games Catalogue",
  description:
    "Explore SkillVerse educational simulation games for software engineering, distributed systems, finance, and security.",
};

export default function GamesCataloguePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold text-white">Games Catalogue</h1>
        <p className="mt-2 text-sm text-slate-300">
          Interactive browser simulations built to teach practical engineering and decision-making.
        </p>
      </div>

      <AdSlot placement="catalogue" />

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {GAMES_CATALOG.map((game) => {
          const isLive = game.status === "live";
          return (
            <Card
              key={game.slug}
              className={`flex flex-col justify-between ${
                isLive ? "border-emerald-500/40" : "opacity-80"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={isLive ? "emerald" : "slate"}>
                    {isLive ? "Playable Now" : "Upcoming"}
                  </Badge>
                  <span className="text-xs text-slate-400">{game.category}</span>
                </div>
                <h2 className="mt-3 text-xl font-semibold text-white">{game.title}</h2>
                <p className="mt-2 text-sm text-slate-300">{game.tagline}</p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4 text-xs text-slate-400">
                <span>
                  {game.players} · {game.duration}
                </span>
                {isLive ? (
                  <Link
                    href={`/games/${game.slug}`}
                    className="font-semibold text-emerald-400 hover:underline"
                  >
                    Open Game
                  </Link>
                ) : (
                  <span className="text-slate-500">In Roadmap</span>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
