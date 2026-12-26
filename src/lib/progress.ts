import { z } from "zod";

const gradeSchema = z.enum(["S", "A", "B", "C", "D"]);
const resultSchema = z.object({ score: z.number(), grade: gradeSchema });
const progressSchema = z.object({
  best: z.record(z.string(), resultSchema),
  daily: resultSchema.extend({ lastDay: z.number(), streak: z.number() }).nullable(),
});

export type Grade = z.infer<typeof gradeSchema>;
export type Progress = z.infer<typeof progressSchema>;

export const PROGRESS_KEY = "skillverse-progress-v1";
export const EMPTY_PROGRESS: Progress = { best: {}, daily: null };

export function parseProgress(raw: string | null): Progress {
  if (!raw) return EMPTY_PROGRESS;
  try {
    const parsed = progressSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : EMPTY_PROGRESS;
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function recordScenario(p: Progress, id: string, score: number, grade: Grade): Progress {
  if ((p.best[id]?.score ?? -1) >= score) return p;
  return { ...p, best: { ...p.best, [id]: { score, grade } } };
}

/** The first attempt of a day is the one that counts. */
export function recordDaily(p: Progress, day: number, score: number, grade: Grade): Progress {
  if (p.daily && p.daily.lastDay >= day) return p;
  const streak = p.daily?.lastDay === day - 1 ? p.daily.streak + 1 : 1;
  return { ...p, daily: { lastDay: day, streak, score, grade } };
}

export function currentStreak(p: Progress, today: number): number {
  return p.daily && p.daily.lastDay >= today - 1 ? p.daily.streak : 0;
}
