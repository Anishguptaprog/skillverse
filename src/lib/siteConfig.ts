export interface GameCatalogEntry {
  slug: string;
  title: string;
  tagline: string;
  category: string;
  status: "live" | "upcoming";
  players: string;
  duration: string;
  accent: string;
}

export const siteConfig = {
  name: "SkillVerse",
  tagline: "Learn real-world engineering and systems thinking through playable simulations.",
  description:
    "Free browser-based simulation games where you debug outages, design distributed systems, and master practical engineering skills.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  contactEmail: "contact@skillverse.app",
  adsEnabled: process.env.NEXT_PUBLIC_ADS_ENABLED === "true",
};

export const GAMES_CATALOG: GameCatalogEntry[] = [
  {
    slug: "production-down",
    title: "Production Down",
    tagline: "Investigate live outages, trace metrics and logs, and restore service under SLA pressure.",
    category: "Debugging & SRE",
    status: "live",
    players: "Solo (Co-op M2)",
    duration: "5–15 min",
    accent: "emerald",
  },
  {
    slug: "system-design-tycoon",
    title: "System Design Tycoon",
    tagline: "Architect scalable distributed systems, balance latency and cost, and survive traffic spikes.",
    category: "Distributed Systems",
    status: "upcoming",
    players: "Solo / Co-op",
    duration: "10–20 min",
    accent: "cyan",
  },
  {
    slug: "startup-simulator",
    title: "Startup Simulator",
    tagline: "Manage runway, shipping speed, hiring, and product-market fit under uncertainty.",
    category: "Entrepreneurship",
    status: "upcoming",
    players: "Solo / Co-op",
    duration: "10–15 min",
    accent: "violet",
  },
  {
    slug: "moneylife",
    title: "MoneyLife",
    tagline: "Navigate taxes, compounding, debt, and risk across realistic life milestones.",
    category: "Personal Finance",
    status: "upcoming",
    players: "Solo",
    duration: "10 min",
    accent: "amber",
  },
  {
    slug: "cyber-defense-hq",
    title: "Cyber Defense HQ",
    tagline: "Detect intrusions, isolate compromised nodes, and harden production networks.",
    category: "Security",
    status: "upcoming",
    players: "Solo / Co-op",
    duration: "10–15 min",
    accent: "rose",
  },
  {
    slug: "data-investigator",
    title: "Data Investigator",
    tagline: "Solve business mysteries using SQL queries, anomaly detection, and funnel analysis.",
    category: "SQL & Analytics",
    status: "upcoming",
    players: "Solo",
    duration: "8–12 min",
    accent: "sky",
  },
  {
    slug: "city-council",
    title: "City Council",
    tagline: "Balance transit, housing, energy budgets, and civic satisfaction.",
    category: "Economics & Policy",
    status: "upcoming",
    players: "Solo / Co-op",
    duration: "15 min",
    accent: "teal",
  },
  {
    slug: "mission-control",
    title: "Mission Control",
    tagline: "Manage orbital mechanics, telemetry anomalies, and launch abort decisions.",
    category: "Physics & Engineering",
    status: "upcoming",
    players: "Solo / Co-op",
    duration: "10–15 min",
    accent: "indigo",
  },
];
