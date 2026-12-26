import type { Metadata } from "next";
import { siteConfig } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "SkillVerse terms of service.",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-white">Terms of Service</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-300">
        <p>
          {siteConfig.name} provides educational browser simulations for learning and
          entertainment purposes. All companies, metrics, logs, and infrastructure in our games
          are fictional.
        </p>
        <p>
          You agree not to abuse, scrape, or disrupt the service. Content and game engines are
          provided &ldquo;as is&rdquo; without warranty.
        </p>
      </div>
    </div>
  );
}
