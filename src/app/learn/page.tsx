import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { LEARN_GUIDES } from "@/lib/guides";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Engineering Guides",
  description:
    "Concise guides on database bottlenecks, queue backpressure, and cache stampede prevention.",
};

export default function LearnIndexPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="flex items-center gap-2 text-emerald-400">
        <BookOpen className="h-5 w-5" />
        <span className="text-xs font-semibold uppercase tracking-wider">Field Guides</span>
      </div>
      <h1 className="mt-2 text-3xl font-bold text-white">Engineering Guides</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-300">
        Practical concepts behind every incident in Production Down.
      </p>

      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {LEARN_GUIDES.map((guide) => (
          <Card key={guide.slug} className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <Badge variant="cyan">{guide.category}</Badge>
                <span className="text-xs text-slate-500">{guide.readTimeMinutes} min read</span>
              </div>
              <h2 className="mt-3 text-lg font-semibold text-white">{guide.title}</h2>
              <p className="mt-2 text-sm text-slate-300">{guide.summary}</p>
            </div>
            <Link
              href={`/learn/${guide.slug}`}
              className="mt-5 text-sm font-semibold text-emerald-400 hover:underline"
            >
              Read Guide
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
}
