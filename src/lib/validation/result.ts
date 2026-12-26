import { z } from "zod";

export const shareableResultSchema = z.object({
  scenarioId: z.string().min(1).max(64),
  outcome: z.enum(["resolved", "failed"]),
  score: z.number().int().min(0).max(100),
  grade: z.enum(["S", "A", "B", "C", "D"]),
  elapsedSec: z.number().int().min(0).max(7200),
  budgetLeft: z.number().int().min(0).max(100000),
  seed: z.number().int().min(0),
});

export type ShareableResult = z.infer<typeof shareableResultSchema>;
