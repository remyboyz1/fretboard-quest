import { describe, expect, it } from "vitest";
import {
  chordToneTargets,
  generateConstraint,
  parseCustomProgression,
  progressionChords,
  suggestedScale,
} from "./improv";

describe("improvisation coach", () => {
  it("generates deterministic, playable constraints", () => {
    const a = generateConstraint(42, 9),
      b = generateConstraint(42, 9);
    expect(a).toEqual(b);
    expect(a.key).toBe(9);
    expect(a.notes).toContain(a.targetPitch);
    expect(a.notes.length).toBeGreaterThanOrEqual(3);
  });
  it("parses and bounds custom scale degrees", () => {
    expect(parseCustomProgression("1, 5, 6, 4")).toEqual([1, 5, 6, 4]);
    expect(parseCustomProgression("0 9 nope")).toEqual([1, 5, 6, 4]);
  });
  it("transposes major progressions", () => {
    expect(progressionChords(0, [1, 4, 5]).map((x) => x.name)).toEqual([
      "C",
      "F",
      "G",
    ]);
  });
  it("builds natural-minor harmony", () => {
    expect(progressionChords(9, [1, 6, 3, 7], true).map((x) => x.name)).toEqual(
      ["Am", "F", "C", "G"],
    );
  });
  it("returns chord-tone targets", () => {
    expect(chordToneTargets(0, "major")).toEqual([0, 4, 7]);
    expect(chordToneTargets(2, "minor")).toEqual([2, 5, 9]);
    expect(chordToneTargets(11, "diminished")).toEqual([11, 2, 5]);
  });
  it("selects musically appropriate starter scales", () => {
    expect(suggestedScale(false, "Blues")).toBe("blues");
    expect(suggestedScale(true, "Rock")).toBe("minor-pentatonic");
    expect(suggestedScale(false, "Pop")).toBe("major-pentatonic");
  });
});
