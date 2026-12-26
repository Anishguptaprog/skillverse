import { hashSeed, shuffleWithSeed } from "@/lib/prng";
import type { ScenarioDefinition } from "../types";
import { PRODUCTION_DOWN_SCENARIOS } from "./index";
import { TWISTS, applyTwist } from "./twists";

export const DAILY_SLUG = "daily";
export const DAILY_ID = "daily-incident";

/** Whole UTC days since 1970, so the incident changes at the same moment for everyone. */
export function dayNumber(now: number): number {
  return Math.floor(now / 86_400_000);
}

export function getDailyIncident(day: number) {
  const count = PRODUCTION_DOWN_SCENARIOS.length;
  // Each block of days is its own shuffle, so every scenario comes up once per block.
  const block = Math.floor(day / count);
  const base = shuffleWithSeed(PRODUCTION_DOWN_SCENARIOS, block)[day % count]!;
  const twist = TWISTS[hashSeed(`twist-${day}`) % TWISTS.length]!;
  const scenario: ScenarioDefinition = {
    ...applyTwist(base, twist.id),
    id: DAILY_ID,
    slug: DAILY_SLUG,
    title: "Daily Incident",
    subtitle: twist.detail,
  };
  return { scenario, twist, seed: day };
}
