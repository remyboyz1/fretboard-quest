import { describe, expect, it } from "vitest";
import {
  fretboard,
  isNextHigherOctave,
  locations,
  midiAt,
  noteAt,
  position,
} from "./music";
describe("music theory engine", () => {
  it("calculates standard tuning", () =>
    expect([1, 2, 3, 4, 5, 6].map((s) => noteAt(s, 0))).toEqual([
      "E",
      "B",
      "G",
      "D",
      "A",
      "E",
    ]));
  it.each([
    [6, 1, "F"],
    [6, 3, "G"],
    [5, 3, "C"],
    [4, 7, "A"],
    [3, 4, "B"],
    [2, 1, "C"],
    [1, 12, "E"],
  ])("string %i fret %i is %s", (s, f, n) => expect(noteAt(s, f)).toBe(n));
  it("repeats at fret 12", () => {
    for (let s = 1; s <= 6; s++) expect(noteAt(s, 12)).toBe(noteAt(s, 0));
  });
  it("spells accidentals", () => {
    expect(noteAt(6, 2, "sharps")).toBe("F#");
    expect(noteAt(6, 2, "flats")).toBe("Gb");
  });
  it("finds every location", () =>
    expect(locations(0).every((p) => p.note === "C")).toBe(true));
  it("creates stable ids", () =>
    expect(fretboard()[0].id).toBe("string-1-fret-0"));
});
describe("octave register math", () => {
  it("distinguishes a real octave from pitch-class equality", () => {
    expect(midiAt(6, 12) - midiAt(6, 0)).toBe(12);
    expect(Math.abs(midiAt(5, 7) - midiAt(6, 0))).toBe(12);
  });
  it("requires the next higher octave", () => {
    expect(isNextHigherOctave(position(6, 0), position(5, 7))).toBe(true);
    expect(isNextHigherOctave(position(5, 7), position(6, 0))).toBe(false);
    expect(isNextHigherOctave(position(6, 0), position(6, 24))).toBe(false);
  });
});
