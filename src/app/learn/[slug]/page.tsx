import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Play } from "lucide-react";
import { LEARN_GUIDES, getGuideBySlug } from "@/lib/guides";
import { Badge } from "@/components/ui/Badge";

export async function generateStaticParams() {
  return LEARN_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) return { title: "Guide Not Found" };
  return {
    title: guide.title,
    description: guide.summary,
  };
}

export default async function LearnDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) notFound();

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Link
        href="/learn"
        className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Guides
      </Link>

      <div className="mt-4 flex items-center gap-2">
        <Badge variant="cyan">{guide.category}</Badge>
        <span className="text-xs text-slate-400">{guide.readTimeMinutes} min read</span>
      </div>

      <h1 className="mt-3 text-3xl font-bold text-white">{guide.title}</h1>
      <p className="mt-3 text-base text-slate-300">{guide.summary}</p>

      <div className="mt-8 space-y-8">
        {guide.sections.map((section) => (
          <section
            key={section.heading}
            className="rounded-xl border border-slate-800 bg-slate-900/60 p-6"
          >
            <h2 className="text-lg font-semibold text-white">{section.heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{section.body}</p>
            {section.takeaway && (
              <p className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-300">
                Key takeaway: {section.takeaway}
              </p>
            )}
          </section>
        ))}
      </div>

      <div className="mt-10 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-5">
        <div>
          <p className="text-sm font-semibold text-white">Practice this concept live</p>
          <p className="text-xs text-slate-300">
            Test your diagnosis in the matching Production Down scenario.
          </p>
        </div>
        <Link
          href={`/play/production-down?scenario=${guide.relatedScenarioSlug}`}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
        >
          <Play className="h-4 w-4" /> Play Scenario
        </Link>
      </div>
    </article>
  );
}
