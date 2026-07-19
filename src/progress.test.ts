import { describe, expect, it } from "vitest";
import { initial } from "./engine";
import {
  adaptivePracticeMix,
  nextProgressAction,
  practiceDays,
  readinessScores,
  skillBreakdown,
} from "./progress";

describe("progress coaching", () => {
  it("returns eight distinct guitar skill scores", () => {
    expect(Object.keys(skillBreakdown(initial))).toHaveLength(8);
  });

  it("keeps the adaptive plan at exactly 100 percent", () => {
    expect(
      adaptivePracticeMix(initial).reduce((sum, item) => sum + item.percent, 0),
    ).toBe(100);
  });

  it("builds a fixed-length practice calendar", () => {
    expect(practiceDays(initial, 28)).toHaveLength(28);
  });

  it("does not inflate readiness without evidence", () => {
    expect(readinessScores(initial)).toEqual({
      knowledge: 0,
      retention: 0,
      tempo: 0,
      consistency: 0,
      performance: 0,
    });
  });

  it("always provides a useful next action", () => {
    expect(nextProgressAction(initial).title).toBeTruthy();
  });
});
