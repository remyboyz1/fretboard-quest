import { describe, expect, it } from "vitest";
import {
  degreeAt,
  intervalBetween,
  makeScaleExercise,
  scaleNotes,
  scalePitches,
  scalePositions,
  transpose,
} from "./theory";
import { position } from "./music";
describe("scale engine", () => {
  it("generates C major", () =>
    expect(scaleNotes(0, "major")).toEqual([
      "C",
      "D",
      "E",
      "F",
      "G",
      "A",
      "B",
    ]));
  it("generates A minor pentatonic", () =>
    expect(scaleNotes(9, "minor-pentatonic")).toEqual([
      "A",
      "C",
      "D",
      "E",
      "G",
    ]));
  it("generates blues blue note", () =>
    expect(scaleNotes(9, "blues")).toContain("D#"));
  it("maps scale degrees", () =>
    expect(degreeAt(position(6, 5), 9, "minor-pentatonic")).toBe("1"));
  it("finds only scale positions", () => {
    const pitches = scalePitches(7, "major");
    expect(
      scalePositions(7, "major").every((p) => pitches.includes(p.pitch)),
    ).toBe(true);
  });
  it("transposes safely", () => expect(transpose(0, -1)).toBe(11));
  it("builds reproducible exercises", () =>
    expect(makeScaleExercise(9, "minor-pentatonic", "phrase", 3)).toEqual(
      makeScaleExercise(9, "minor-pentatonic", "phrase", 3),
    ));
});
describe("interval engine", () => {
  it("names ascending intervals", () => {
    expect(intervalBetween(0, 7).short).toBe("P5");
    expect(intervalBetween(11, 0).short).toBe("m2");
  });
});
