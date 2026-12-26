import { describe, expect, it } from "vitest";
import {
  decodeResultSearchParams,
  encodeResultSearchParams,
} from "@/lib/security/resultToken";

describe("Shareable result URL validation", () => {
  it("round-trips valid shareable results", () => {
    const qs = encodeResultSearchParams({
      scenarioId: "black-friday-meltdown",
      outcome: "resolved",
      score: 92,
      grade: "S",
      elapsedSec: 140,
      budgetLeft: 750,
      seed: 12345,
    });
    const params = Object.fromEntries(new URLSearchParams(qs).entries());
    const decoded = decodeResultSearchParams(params);
    expect(decoded).toEqual({
      scenarioId: "black-friday-meltdown",
      outcome: "resolved",
      score: 92,
      grade: "S",
      elapsedSec: 140,
      budgetLeft: 750,
      seed: 12345,
    });
  });

  it("rejects out-of-range or malformed inputs", () => {
    expect(
      decodeResultSearchParams({
        s: "black-friday-meltdown",
        o: "resolved",
        sc: "999",
        g: "S",
        t: "10",
        b: "100",
        seed: "1",
      }),
    ).toBeNull();

    expect(
      decodeResultSearchParams({
        s: "<script>alert(1)</script>",
        o: "hacked",
      }),
    ).toBeNull();
  });
});
