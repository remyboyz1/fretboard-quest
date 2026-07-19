import { describe, expect, it } from "vitest";
import {
  bestVoiceLeading,
  chordDegree,
  chordNotes,
  chordPitches,
  inversionOf,
  majorProgression,
  triadVoicings,
  voiceLeadingMovement,
} from "./harmony";
describe("chord engine", () => {
  it("builds major, minor, and seventh chords", () => {
    expect(chordNotes(0, "major")).toEqual(["C", "E", "G"]);
    expect(chordNotes(9, "minor")).toEqual(["A", "C", "E"]);
    expect(chordNotes(7, "dominant-7")).toEqual(["G", "B", "D", "F"]);
  });
  it("maps chord tones", () => expect(chordDegree(4, 0, "major")).toBe("3"));
  it("transposes a major progression", () =>
    expect(majorProgression(7, [1, 5, 6, 4]).map((x) => x.name)).toEqual([
      "G",
      "D",
      "Em",
      "C",
    ]));
});
describe("triad engine", () => {
  it("identifies inversions", () => {
    expect(inversionOf(0, 0, "major")).toBe("root");
    expect(inversionOf(4, 0, "major")).toBe("first");
    expect(inversionOf(7, 0, "major")).toBe("second");
  });
  it("generates playable three-note voicings", () => {
    const v = triadVoicings(0, "major", [1, 2, 3]);
    expect(v.length).toBeGreaterThan(0);
    expect(
      v.every(
        (x) =>
          new Set(x.positions.map((p) => p.pitch)).size === 3 && x.span <= 4,
      ),
    ).toBe(true);
  });
  it("chooses minimum movement", () => {
    const from = triadVoicings(9, "minor", [1, 2, 3])[0],
      options = triadVoicings(5, "major", [1, 2, 3]),
      best = bestVoiceLeading(from, options);
    expect(voiceLeadingMovement(from, best)).toBe(
      Math.min(...options.map((x) => voiceLeadingMovement(from, x))),
    );
  });
});
