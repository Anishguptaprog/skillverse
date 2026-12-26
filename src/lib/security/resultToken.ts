import { shareableResultSchema, type ShareableResult } from "../validation/result";

/**
 * Encode a validated result into a compact URL-safe query string.
 */
export function encodeResultSearchParams(result: ShareableResult): string {
  const valid = shareableResultSchema.parse(result);
  const params = new URLSearchParams({
    s: valid.scenarioId,
    o: valid.outcome,
    sc: String(valid.score),
    g: valid.grade,
    t: String(valid.elapsedSec),
    b: String(valid.budgetLeft),
    seed: String(valid.seed),
  });
  return params.toString();
}

/**
 * Decode and strictly validate URL search params into a ShareableResult.
 * Returns null for malformed or untrusted inputs.
 */
export function decodeResultSearchParams(
  raw: Record<string, string | string[] | undefined>,
): ShareableResult | null {
  const pick = (key: string): string | undefined => {
    const val = raw[key];
    return Array.isArray(val) ? val[0] : val;
  };

  const parsed = shareableResultSchema.safeParse({
    scenarioId: pick("s"),
    outcome: pick("o"),
    score: Number(pick("sc")),
    grade: pick("g"),
    elapsedSec: Number(pick("t")),
    budgetLeft: Number(pick("b")),
    seed: Number(pick("seed")),
  });

  return parsed.success ? parsed.data : null;
}
