import { describe, expect, it } from "vitest";
import {
  EMPTY_PROGRESS,
  currentStreak,
  parseProgress,
  recordDaily,
  recordScenario,
} from "@/lib/progress";

describe("Local progress", () => {
  it("keeps only the best score per scenario", () => {
    let p = recordScenario(EMPTY_PROGRESS, "retry-storm", 80, "A");
    p = recordScenario(p, "retry-storm", 60, "C");
    expect(p.best["retry-storm"]).toEqual({ score: 80, grade: "A" });
    p = recordScenario(p, "retry-storm", 95, "S");
    expect(p.best["retry-storm"]).toEqual({ score: 95, grade: "S" });
  });

  it("extends the streak on consecutive days and restarts it after a gap", () => {
    let p = recordDaily(EMPTY_PROGRESS, 100, 70, "B");
    p = recordDaily(p, 101, 90, "S");
    expect(p.daily?.streak).toBe(2);
    p = recordDaily(p, 104, 90, "S");
    expect(p.daily?.streak).toBe(1);
  });

  it("counts only the first daily attempt of the day", () => {
    const first = recordDaily(EMPTY_PROGRESS, 100, 55, "C");
    expect(recordDaily(first, 100, 98, "S")).toBe(first);
  });

  it("ignores a daily run that was finished after a newer one", () => {
    const newer = recordDaily(EMPTY_PROGRESS, 101, 55, "C");
    expect(recordDaily(newer, 100, 98, "S")).toBe(newer);
  });

  it("shows a streak until a whole day has been missed", () => {
    const p = recordDaily(EMPTY_PROGRESS, 100, 70, "B");
    expect(currentStreak(p, 100)).toBe(1);
    expect(currentStreak(p, 101)).toBe(1);
    expect(currentStreak(p, 102)).toBe(0);
  });

  it("falls back to empty progress for missing or corrupt data", () => {
    expect(parseProgress(null)).toEqual(EMPTY_PROGRESS);
    expect(parseProgress("{nope")).toEqual(EMPTY_PROGRESS);
    expect(parseProgress('{"best":{"x":{"score":"9"}},"daily":null}')).toEqual(EMPTY_PROGRESS);
  });
});
