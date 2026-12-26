import type { Metadata } from "next";
import { siteConfig } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "SkillVerse privacy policy.",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-white">Privacy Policy</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-300">
        <p>
          {siteConfig.name} is designed with privacy first. In our current release, you can play
          without creating an account, and we do not collect personal information, tracking
          cookies, or behavioral profiles.
        </p>
        <p>
          Shareable result links encode only your simulation outcome (scenario, score, grade,
          time, budget, and seed) directly in the URL.
        </p>
        <p>
          Your best grades and daily streak are saved only in your own browser. They are never sent
          to us, and clearing your browser data removes them.
        </p>
        <p>
          For privacy questions, contact{" "}
          <a href={`mailto:${siteConfig.contactEmail}`} className="text-emerald-400 underline">
            {siteConfig.contactEmail}
          </a>
          .
        </p>
      </div>
    </div>
  );
}
