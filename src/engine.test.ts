import { describe, expect, it, vi } from "vitest";
import {
  initial,
  makeQuestions,
  masteryKey,
  sessionInsight,
  unlockedWorld,
  updateMastery,
  type Attempt,
} from "./engine";
import { position } from "./music";
describe("adaptive learning engine", () => {
  it("is deterministic with a seed", () =>
    expect(makeQuestions(initial, { seed: 7, count: 8 })).toEqual(
      makeQuestions(initial, { seed: 7, count: 8 }),
    ));
  it("tracks dimensions", () =>
    expect(masteryKey(position(6, 5), "name", false)).toBe(
      "pc9:s6:z1:name:m0",
    ));
  it("weights confidence", () =>
    expect(updateMastery(undefined, true, 1500).score).toBeLessThan(25));
  it("reduces hint credit", () =>
    expect(updateMastery(undefined, true, 2000, 3).score).toBeLessThan(
      updateMastery(undefined, true, 2000, 0).score,
    ));
  it("schedules mistakes soon", () => {
    vi.setSystemTime(1000);
    expect(updateMastery(undefined, false, 3000).due).toBe(91000);
    vi.useRealTimers();
  });
  it("requires cross-session strength", () => {
    const m = updateMastery(
      updateMastery(undefined, true, 1000, 0, "a"),
      true,
      1000,
      0,
      "b",
    );
    expect(
      unlockedWorld({
        ...initial,
        mastery: { x: { ...m, score: 80, sessions: 2 } },
      }),
    ).toBe(1);
  });
  it("creates evidence-based insights", () => {
    const a: Attempt = {
      questionId: "q",
      key: "pc0:s2:z0:name:m1",
      correct: false,
      ms: 4000,
      hints: 0,
      answerPitch: 1,
      at: 1,
    };
    expect(sessionInsight([a], initial)).toContain("String 2");
  });
  it("orders String Trainer positions along one string", () => {
    const qs = makeQuestions(initial, {
      mode: "string",
      string: 6,
      count: 8,
      seed: 3,
    });
    expect(qs.every((q) => q.position.string === 6)).toBe(true);
    const frets = qs.map((q) => q.position.fret);
    expect(frets).toEqual([...frets].sort((a, b) => a - b));
  });
  it("restricts Fret Zone questions", () => {
    expect(
      makeQuestions(initial, {
        mode: "zone",
        zone: 2,
        count: 8,
        seed: 4,
      }).every((q) => q.position.fret >= 5 && q.position.fret <= 8),
    ).toBe(true);
  });
  it("gives Note Hunt the complete answer set", () => {
    const q = makeQuestions(initial, { mode: "hunt", count: 1, seed: 8 })[0];
    expect(q.allPositions?.length).toBeGreaterThan(1);
    expect(q.allPositions?.every((p) => p.pitch === q.targetPitch)).toBe(true);
  });
  it("respects configurable strings and fret range", () => {
    const qs = makeQuestions(initial, {
      mode: "find",
      strings: [2, 3],
      fretFrom: 5,
      fretTo: 8,
      naturalOnly: false,
      count: 12,
      seed: 12,
    });
    expect(
      qs.every(
        (q) =>
          [2, 3].includes(q.position.string) &&
          q.position.fret >= 5 &&
          q.position.fret <= 8,
      ),
    ).toBe(true);
  });
  it("composes Daily Quest phases at the documented ratios", () => {
    const qs = makeQuestions(initial, { mode: "name", count: 20, seed: 13 });
    expect(qs.filter((q) => q.phase === "warmup")).toHaveLength(2);
    expect(qs.filter((q) => q.phase === "learn")).toHaveLength(5);
    expect(qs.filter((q) => q.phase === "challenge")).toHaveLength(1);
    expect(qs.filter((q) => q.phase === "overdue")).toHaveLength(12);
  });
});
