import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { siteConfig } from "@/lib/siteConfig";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with SkillVerse.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-white">Contact</h1>
      <p className="mt-2 text-sm text-slate-300">
        Have feedback on a scenario, found a simulation edge case, or want to suggest a future game?
      </p>

      <Card className="mt-6 flex items-center gap-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
          <Mail className="h-5 w-5" />
        </span>
        <div>
          <p className="text-xs text-slate-400">Email</p>
          <a
            href={`mailto:${siteConfig.contactEmail}`}
            className="text-sm font-semibold text-white hover:text-emerald-400"
          >
            {siteConfig.contactEmail}
          </a>
        </div>
      </Card>
    </div>
  );
}
