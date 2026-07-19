import {
  SHARPS,
  FLATS,
  fretboard,
  type Position,
  type Spelling,
} from "./music";
export type ScaleId =
  | "minor-pentatonic"
  | "major"
  | "natural-minor"
  | "major-pentatonic"
  | "blues"
  | "harmonic-minor"
  | "melodic-minor"
  | "dorian"
  | "mixolydian";
export type ScaleDefinition = {
  id: ScaleId;
  name: string;
  formula: number[];
  degrees: string[];
  priority: number;
  use: string;
};
export const SCALES: ScaleDefinition[] = [
  {
    id: "minor-pentatonic",
    name: "Minor Pentatonic",
    formula: [0, 3, 5, 7, 10],
    degrees: ["1", "♭3", "4", "5", "♭7"],
    priority: 1,
    use: "Rock, blues, worship lead, and concise melodic phrasing.",
  },
  {
    id: "major",
    name: "Major Scale",
    formula: [0, 2, 4, 5, 7, 9, 11],
    degrees: ["1", "2", "3", "4", "5", "6", "7"],
    priority: 2,
    use: "The foundation for keys, harmony, chord construction, and melody.",
  },
  {
    id: "natural-minor",
    name: "Natural Minor",
    formula: [0, 2, 3, 5, 7, 8, 10],
    degrees: ["1", "2", "♭3", "4", "5", "♭6", "♭7"],
    priority: 3,
    use: "Minor-key melody, rock, metal, pop, and emotional harmony.",
  },
  {
    id: "major-pentatonic",
    name: "Major Pentatonic",
    formula: [0, 2, 4, 7, 9],
    degrees: ["1", "2", "3", "5", "6"],
    priority: 4,
    use: "Country, gospel, pop, and bright melodic phrasing.",
  },
  {
    id: "blues",
    name: "Blues Scale",
    formula: [0, 3, 5, 6, 7, 10],
    degrees: ["1", "♭3", "4", "♭5", "5", "♭7"],
    priority: 5,
    use: "Blues vocabulary and expressive tension around the blue note.",
  },
  {
    id: "harmonic-minor",
    name: "Harmonic Minor",
    formula: [0, 2, 3, 5, 7, 8, 11],
    degrees: ["1", "2", "♭3", "4", "5", "♭6", "7"],
    priority: 6,
    use: "Strong minor-key dominant resolution.",
  },
  {
    id: "melodic-minor",
    name: "Melodic Minor",
    formula: [0, 2, 3, 5, 7, 9, 11],
    degrees: ["1", "2", "♭3", "4", "5", "6", "7"],
    priority: 7,
    use: "Modern minor harmony and jazz vocabulary.",
  },
  {
    id: "dorian",
    name: "Dorian",
    formula: [0, 2, 3, 5, 7, 9, 10],
    degrees: ["1", "2", "♭3", "4", "5", "6", "♭7"],
    priority: 8,
    use: "Minor grooves with a brighter natural sixth.",
  },
  {
    id: "mixolydian",
    name: "Mixolydian",
    formula: [0, 2, 4, 5, 7, 9, 10],
    degrees: ["1", "2", "3", "4", "5", "6", "♭7"],
    priority: 9,
    use: "Dominant harmony, rock, blues, and major-key jams.",
  },
];
export const scale = (id: ScaleId) => SCALES.find((x) => x.id === id)!;
export function scalePitches(root: number, id: ScaleId) {
  return scale(id).formula.map((x) => (root + x) % 12);
}
export function scaleNotes(
  root: number,
  id: ScaleId,
  spelling: Spelling = "sharps",
) {
  const names = spelling === "flats" ? FLATS : SHARPS;
  return scalePitches(root, id).map((x) => names[x]);
}
export function scalePositions(
  root: number,
  id: ScaleId,
  maxFret = 12,
  spelling: Spelling = "sharps",
) {
  const pitches = scalePitches(root, id);
  return fretboard(maxFret, spelling).filter((p) => pitches.includes(p.pitch));
}
export function degreeAt(position: Position, root: number, id: ScaleId) {
  const index = scalePitches(root, id).indexOf(position.pitch);
  return index < 0 ? "" : scale(id).degrees[index];
}
export type IntervalDefinition = {
  semitones: number;
  name: string;
  short: string;
};
export const INTERVALS: IntervalDefinition[] = [
  ["Unison", "P1"],
  ["Minor second", "m2"],
  ["Major second", "M2"],
  ["Minor third", "m3"],
  ["Major third", "M3"],
  ["Perfect fourth", "P4"],
  ["Tritone", "TT"],
  ["Perfect fifth", "P5"],
  ["Minor sixth", "m6"],
  ["Major sixth", "M6"],
  ["Minor seventh", "m7"],
  ["Major seventh", "M7"],
  ["Octave", "P8"],
].map(([name, short], semitones) => ({
  semitones,
  name: String(name),
  short: String(short),
}));
export const intervalBetween = (a: number, b: number) =>
  INTERVALS[(b - a + 12) % 12];
export function transpose(pitch: number, semitones: number) {
  return (((pitch + semitones) % 12) + 12) % 12;
}
export type ScaleExercise = {
  id: string;
  title: string;
  instruction: string;
  success: string;
  pattern: number[];
};
export function makeScaleExercise(
  root: number,
  id: ScaleId,
  kind: "ascending" | "descending" | "thirds" | "groups-3" | "phrase",
  seed = 1,
): ScaleExercise {
  const pitches = scalePitches(root, id);
  let pattern = [...pitches];
  if (kind === "descending") pattern = [...pitches].reverse();
  if (kind === "thirds")
    pattern = pitches.flatMap((p, i) => [p, pitches[(i + 2) % pitches.length]]);
  if (kind === "groups-3")
    pattern = pitches.flatMap((_, i) => [
      pitches[i % pitches.length],
      pitches[(i + 1) % pitches.length],
      pitches[(i + 2) % pitches.length],
    ]);
  if (kind === "phrase")
    pattern = Array.from(
      { length: 4 },
      (_, i) => pitches[(seed * (i + 2) + i) % pitches.length],
    );
  const title = {
    ascending: "Ascending control",
    descending: "Descending control",
    thirds: "Scale in thirds",
    "groups-3": "Groups of three",
    phrase: "Four-note phrase",
  }[kind];
  return {
    id: `${id}-${root}-${kind}-${seed}`,
    title,
    instruction:
      kind === "phrase"
        ? "Play the four notes, repeat them, then change only the ending."
        : `Play ${title.toLowerCase()} while naming every root and keeping an even pulse.`,
    success:
      "Three clean repetitions with relaxed hands and clear root awareness.",
    pattern,
  };
}
