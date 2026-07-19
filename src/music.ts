export type Spelling = "sharps" | "flats" | "both";
export type Position = {
  id: string;
  string: 1 | 2 | 3 | 4 | 5 | 6;
  fret: number;
  pitch: number;
  note: string;
};
export const SHARPS = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
] as const;
export const FLATS = [
  "C",
  "Db",
  "D",
  "Eb",
  "E",
  "F",
  "Gb",
  "G",
  "Ab",
  "A",
  "Bb",
  "B",
] as const;
export const OPEN_PITCHES = [4, 11, 7, 2, 9, 4] as const; // strings 1 through 6
export const OPEN_MIDI = [64, 59, 55, 50, 45, 40] as const;
export const midiAt = (string: number, fret: number) =>
  OPEN_MIDI[string - 1] + fret;
export const isNextHigherOctave = (
  source: Pick<Position, "string" | "fret">,
  target: Pick<Position, "string" | "fret">,
) =>
  midiAt(target.string, target.fret) - midiAt(source.string, source.fret) ===
  12;
export function noteAt(
  string: number,
  fret: number,
  spelling: Spelling = "sharps",
) {
  const p = (OPEN_PITCHES[string - 1] + fret) % 12;
  return spelling === "flats"
    ? FLATS[p]
    : spelling === "both" && SHARPS[p] !== FLATS[p]
      ? `${SHARPS[p]}/${FLATS[p]}`
      : SHARPS[p];
}
export function position(
  string: number,
  fret: number,
  spelling: Spelling = "sharps",
): Position {
  return {
    id: `string-${string}-fret-${fret}`,
    string: string as Position["string"],
    fret,
    pitch: (OPEN_PITCHES[string - 1] + fret) % 12,
    note: noteAt(string, fret, spelling),
  };
}
export function fretboard(max = 12, spelling: Spelling = "sharps") {
  return Array.from({ length: 6 }, (_, s) =>
    Array.from({ length: max + 1 }, (_, f) => position(s + 1, f, spelling)),
  ).flat();
}
export function locations(pitch: number, max = 12) {
  return fretboard(max).filter((p) => p.pitch === pitch);
}
export const isNatural = (pitch: number) =>
  [0, 2, 4, 5, 7, 9, 11].includes(pitch);
