import {
  OPEN_MIDI,
  SHARPS,
  FLATS,
  fretboard,
  midiAt,
  type Position,
  type Spelling,
} from "./music";
export type ChordQuality =
  | "major"
  | "minor"
  | "dominant-7"
  | "major-7"
  | "minor-7"
  | "sus2"
  | "sus4"
  | "add9"
  | "power";
export type ChordDefinition = {
  id: ChordQuality;
  name: string;
  symbol: string;
  formula: number[];
  degrees: string[];
  use: string;
};
export const CHORDS: ChordDefinition[] = [
  {
    id: "major",
    name: "Major",
    symbol: "",
    formula: [0, 4, 7],
    degrees: ["1", "3", "5"],
    use: "Stable major harmony and the I, IV, or V chord.",
  },
  {
    id: "minor",
    name: "Minor",
    symbol: "m",
    formula: [0, 3, 7],
    degrees: ["1", "♭3", "5"],
    use: "Minor-key harmony and the ii, iii, or vi chord.",
  },
  {
    id: "dominant-7",
    name: "Dominant 7",
    symbol: "7",
    formula: [0, 4, 7, 10],
    degrees: ["1", "3", "5", "♭7"],
    use: "Creates tension that usually resolves down a fifth.",
  },
  {
    id: "major-7",
    name: "Major 7",
    symbol: "maj7",
    formula: [0, 4, 7, 11],
    degrees: ["1", "3", "5", "7"],
    use: "Warm major color common in jazz, soul, and worship.",
  },
  {
    id: "minor-7",
    name: "Minor 7",
    symbol: "m7",
    formula: [0, 3, 7, 10],
    degrees: ["1", "♭3", "5", "♭7"],
    use: "Smooth minor color used in ii–V–I and modern grooves.",
  },
  {
    id: "sus2",
    name: "Suspended 2",
    symbol: "sus2",
    formula: [0, 2, 7],
    degrees: ["1", "2", "5"],
    use: "Open sound with the third replaced by the second.",
  },
  {
    id: "sus4",
    name: "Suspended 4",
    symbol: "sus4",
    formula: [0, 5, 7],
    degrees: ["1", "4", "5"],
    use: "Tension that often resolves from the fourth to the third.",
  },
  {
    id: "add9",
    name: "Add 9",
    symbol: "add9",
    formula: [0, 4, 7, 2],
    degrees: ["1", "3", "5", "9"],
    use: "Major chord with an added ninth and no seventh.",
  },
  {
    id: "power",
    name: "Power Chord",
    symbol: "5",
    formula: [0, 7],
    degrees: ["1", "5"],
    use: "Root and fifth for rock rhythm and movable shapes.",
  },
];
export const chord = (quality: ChordQuality) =>
  CHORDS.find((x) => x.id === quality)!;
export const chordPitches = (root: number, quality: ChordQuality) =>
  chord(quality).formula.map((x) => (root + x) % 12);
export function chordNotes(
  root: number,
  quality: ChordQuality,
  spelling: Spelling = "sharps",
) {
  const names = spelling === "flats" ? FLATS : SHARPS;
  return chordPitches(root, quality).map((x) => names[x]);
}
export function chordPositions(
  root: number,
  quality: ChordQuality,
  maxFret = 12,
  spelling: Spelling = "sharps",
) {
  const pitches = chordPitches(root, quality);
  return fretboard(maxFret, spelling).filter((p) => pitches.includes(p.pitch));
}
export const chordDegree = (
  pitch: number,
  root: number,
  quality: ChordQuality,
) => {
  const i = chordPitches(root, quality).indexOf(pitch);
  return i < 0 ? "" : chord(quality).degrees[i];
};
export type TriadInversion = "root" | "first" | "second";
export type TriadVoicing = {
  id: string;
  root: number;
  quality: "major" | "minor";
  stringSet: number[];
  positions: Position[];
  inversion: TriadInversion;
  span: number;
};
export function inversionOf(
  lowestPitch: number,
  root: number,
  quality: "major" | "minor",
): TriadInversion {
  const pcs = chordPitches(root, quality);
  const i = pcs.indexOf(lowestPitch % 12);
  return i === 1 ? "first" : i === 2 ? "second" : "root";
}
export function triadVoicings(
  root: number,
  quality: "major" | "minor",
  stringSet = [1, 2, 3],
  maxFret = 12,
  spelling: Spelling = "sharps",
): TriadVoicing[] {
  const pitches = chordPitches(root, quality),
    per = stringSet.map((string) =>
      fretboard(maxFret, spelling).filter(
        (p) => p.string === string && pitches.includes(p.pitch),
      ),
    ),
    out: TriadVoicing[] = [];
  for (const a of per[0])
    for (const b of per[1])
      for (const c of per[2]) {
        const ps = [a, b, c];
        if (new Set(ps.map((p) => p.pitch)).size !== 3) continue;
        const frets = ps.map((p) => p.fret),
          span = Math.max(...frets) - Math.min(...frets);
        if (span > 4) continue;
        const low = [...ps].sort(
          (x, y) => midiAt(x.string, x.fret) - midiAt(y.string, y.fret),
        )[0];
        out.push({
          id: ps.map((p) => p.id).join("|"),
          root,
          quality,
          stringSet,
          positions: ps,
          inversion: inversionOf(low.pitch, root, quality),
          span,
        });
      }
  return out.sort(
    (a, b) =>
      a.span - b.span ||
      Math.min(...a.positions.map((p) => p.fret)) -
        Math.min(...b.positions.map((p) => p.fret)),
  );
}
export const voiceLeadingMovement = (a: TriadVoicing, b: TriadVoicing) =>
  a.positions.reduce(
    (sum, p, i) => sum + Math.abs(p.fret - b.positions[i].fret),
    0,
  );
export function bestVoiceLeading(
  from: TriadVoicing,
  candidates: TriadVoicing[],
) {
  return [...candidates].sort(
    (a, b) => voiceLeadingMovement(from, a) - voiceLeadingMovement(from, b),
  )[0];
}
export type ProgressionChord = {
  degree: number;
  roman: string;
  nashville: string;
  root: number;
  quality: "major" | "minor" | "diminished";
  name: string;
};
const majorQualities = [
    "major",
    "minor",
    "minor",
    "major",
    "major",
    "minor",
    "diminished",
  ] as const,
  romans = ["I", "ii", "iii", "IV", "V", "vi", "vii°"];
export function majorProgression(
  key: number,
  degrees: number[],
  spelling: Spelling = "sharps",
): ProgressionChord[] {
  const scale = [0, 2, 4, 5, 7, 9, 11],
    names = spelling === "flats" ? FLATS : SHARPS;
  return degrees.map((degree) => {
    const i = degree - 1,
      root = (key + scale[i]) % 12,
      quality = majorQualities[i];
    return {
      degree,
      roman: romans[i],
      nashville: String(degree),
      root,
      quality,
      name: `${names[root]}${quality === "minor" ? "m" : quality === "diminished" ? "°" : ""}`,
    };
  });
}
export type ChordDiagram = { frets: Array<number | "x">; name: string };
export const OPEN_CHORDS: Record<string, ChordDiagram> = {
  C: { name: "C", frets: ["x", 3, 2, 0, 1, 0] },
  A: { name: "A", frets: ["x", 0, 2, 2, 2, 0] },
  G: { name: "G", frets: [3, 2, 0, 0, 0, 3] },
  E: { name: "E", frets: [0, 2, 2, 1, 0, 0] },
  D: { name: "D", frets: ["x", "x", 0, 2, 3, 2] },
  Am: { name: "Am", frets: ["x", 0, 2, 2, 1, 0] },
  Em: { name: "Em", frets: [0, 2, 2, 0, 0, 0] },
  Dm: { name: "Dm", frets: ["x", "x", 0, 2, 3, 1] },
};
