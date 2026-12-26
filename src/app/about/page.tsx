import type { Metadata } from "next";
import { siteConfig } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "About",
  description: "About SkillVerse and our mission to teach practical skills through simulations.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-white">About {siteConfig.name}</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-300">
        <p>
          {siteConfig.name} is an educational gaming platform built to teach real-world
          engineering, systems thinking, and decision-making through interactive simulations.
        </p>
        <p>
          Instead of passive multiple-choice quizzes, every game models realistic cause and effect
          using deterministic simulations and fictional datasets—so you can experiment freely, see
          why bad fixes backfire, and learn from detailed post-game explanations.
        </p>
        <p>
          All games are free to play in your browser with no mandatory account or installation.
        </p>
      </div>
    </div>
  );
}
