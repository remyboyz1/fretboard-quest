import { SHARPS } from "./music";
import { chordPitches, majorProgression } from "./harmony";
import { scale, scalePitches, type ScaleId } from "./theory";

export type BackingStyle =
  | "Blues"
  | "Rock"
  | "Worship"
  | "Pop"
  | "Funk"
  | "Ballad"
  | "Minor groove"
  | "Major groove";

export type ProgressionPreset = {
  id: string;
  name: string;
  degrees: number[];
  minor?: boolean;
};

export const PROGRESSIONS: ProgressionPreset[] = [
  { id: "1564", name: "I–V–vi–IV", degrees: [1, 5, 6, 4] },
  { id: "6415", name: "vi–IV–I–V", degrees: [6, 4, 1, 5] },
  { id: "145", name: "I–IV–V", degrees: [1, 4, 5, 4] },
  { id: "251", name: "ii–V–I", degrees: [2, 5, 1, 1] },
  {
    id: "minor-6717",
    name: "i–VI–III–VII",
    degrees: [1, 6, 3, 7],
    minor: true,
  },
  {
    id: "blues-12",
    name: "Twelve-bar blues",
    degrees: [1, 1, 1, 1, 4, 4, 1, 1, 5, 4, 1, 5],
  },
];

export type ImprovConstraint = {
  id: string;
  key: number;
  scaleId: ScaleId;
  notes: number[];
  technique: string;
  phraseBars: number;
  targetPitch: number;
  rhythm: string;
  instruction: string;
};

const techniques = [
  "Slide",
  "Hammer-on",
  "Pull-off",
  "Vibrato",
  "Bend",
  "Space",
];
const rhythms = [
  "Quarter notes",
  "Eighth-note motif",
  "Leave beat 4 silent",
  "Long-short phrasing",
];
const scaleIds: ScaleId[] = [
  "minor-pentatonic",
  "major-pentatonic",
  "blues",
  "major",
  "natural-minor",
];
const seeded = (seed: number) => () => {
  seed = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  seed ^= seed + Math.imul(seed ^ (seed >>> 7), 61 | seed);
  return ((seed ^ (seed >>> 14)) >>> 0) / 4294967296;
};

export function generateConstraint(
  seed = Date.now(),
  key?: number,
): ImprovConstraint {
  const random = seeded(seed),
    root = key ?? Math.floor(random() * 12),
    scaleId = scaleIds[Math.floor(random() * scaleIds.length)],
    available = scalePitches(root, scaleId),
    noteCount = 3 + Math.floor(random() * Math.min(3, available.length - 2)),
    notes = [...available].sort(() => random() - 0.5).slice(0, noteCount),
    targetPitch = notes[Math.floor(random() * notes.length)],
    technique = techniques[Math.floor(random() * techniques.length)],
    phraseBars = random() > 0.5 ? 2 : 1,
    rhythm = rhythms[Math.floor(random() * rhythms.length)];
  return {
    id: `constraint-${seed}`,
    key: root,
    scaleId,
    notes,
    technique,
    phraseBars,
    targetPitch,
    rhythm,
    instruction: `Create a ${phraseBars}-bar phrase, use ${technique.toLowerCase()}, and resolve to ${SHARPS[targetPitch]}.`,
  };
}

export function parseCustomProgression(value: string) {
  const degrees = value
    .split(/[,.\s-]+/)
    .map(Number)
    .filter((degree) => Number.isInteger(degree) && degree >= 1 && degree <= 7);
  return degrees.length ? degrees.slice(0, 16) : [1, 5, 6, 4];
}

const naturalMinorOffsets = [0, 2, 3, 5, 7, 8, 10];
const minorQualities = [
  "minor",
  "diminished",
  "major",
  "minor",
  "minor",
  "major",
  "major",
] as const;

export function progressionChords(
  key: number,
  degrees: number[],
  minor = false,
) {
  if (!minor) return majorProgression(key, degrees);
  return degrees.map((degree) => {
    const index = degree - 1,
      root = (key + naturalMinorOffsets[index]) % 12,
      quality = minorQualities[index];
    return {
      degree,
      roman: ["i", "ii°", "III", "iv", "v", "VI", "VII"][index],
      nashville: String(degree),
      root,
      quality,
      name: `${SHARPS[root]}${quality === "minor" ? "m" : quality === "diminished" ? "°" : ""}`,
    };
  });
}

export function chordToneTargets(root: number, quality: string) {
  return quality === "diminished"
    ? [root, (root + 3) % 12, (root + 6) % 12]
    : chordPitches(root, quality === "minor" ? "minor" : "major");
}

export const suggestedScale = (minor: boolean, style: BackingStyle): ScaleId =>
  style === "Blues"
    ? "blues"
    : minor || style === "Minor groove"
      ? "minor-pentatonic"
      : "major-pentatonic";

export type BackingOptions = {
  key: number;
  bpm: number;
  style: BackingStyle;
  degrees: number[];
  minor: boolean;
  bars: number;
  loop: boolean;
  volume: number;
  onChord?: (index: number) => void;
  onStop?: () => void;
};

export class LocalBackingTrack {
  private context: AudioContext | null = null;
  private timer: number | undefined;
  private step = 0;
  private nextTime = 0;
  private running = false;
  constructor(private options: BackingOptions) {}
  start() {
    if (this.running) return;
    this.context = new AudioContext();
    void this.context.resume();
    this.running = true;
    this.nextTime = this.context.currentTime + 0.08;
    this.step = -4;
    this.timer = window.setInterval(() => this.schedule(), 25);
  }
  stop(notify = true) {
    this.running = false;
    if (this.timer !== undefined) window.clearInterval(this.timer);
    this.timer = undefined;
    void this.context?.close();
    this.context = null;
    if (notify) this.options.onStop?.();
  }
  private schedule() {
    if (!this.context) return;
    const beat = 60 / Math.max(40, Math.min(180, this.options.bpm));
    while (this.nextTime < this.context.currentTime + 0.12) {
      const scheduledStep = this.step;
      if (scheduledStep < 0) this.percussion(this.nextTime, true);
      else {
        const chordIndex =
          Math.floor(scheduledStep / 4) % this.options.degrees.length;
        if (scheduledStep % 4 === 0) {
          this.chord(this.nextTime, chordIndex);
          window.setTimeout(
            () => this.options.onChord?.(chordIndex),
            Math.max(0, (this.nextTime - this.context.currentTime) * 1000),
          );
        }
        this.percussion(this.nextTime, scheduledStep % 4 === 0);
      }
      this.nextTime += beat;
      this.step += 1;
      const total = this.options.bars * 4;
      if (this.step >= total) {
        if (this.options.loop) this.step = 0;
        else {
          window.setTimeout(
            () => this.stop(),
            Math.max(0, (this.nextTime - this.context.currentTime) * 1000),
          );
          break;
        }
      }
    }
  }
  private chord(time: number, index: number) {
    if (!this.context) return;
    const info = progressionChords(
      this.options.key,
      this.options.degrees,
      this.options.minor,
    )[index];
    const pitches = chordToneTargets(info.root, info.quality);
    pitches.forEach((pitch, voice) => {
      const oscillator = this.context!.createOscillator(),
        gain = this.context!.createGain();
      oscillator.type = this.options.style === "Rock" ? "sawtooth" : "triangle";
      oscillator.frequency.value =
        110 * 2 ** (((pitch - 9 + 12) % 12) / 12 + voice * 0.02);
      gain.gain.setValueAtTime(this.options.volume * 0.025, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 1.7);
      oscillator.connect(gain).connect(this.context!.destination);
      oscillator.start(time);
      oscillator.stop(time + 1.75);
    });
  }
  private percussion(time: number, accent: boolean) {
    if (!this.context) return;
    const oscillator = this.context.createOscillator(),
      gain = this.context.createGain();
    oscillator.frequency.value = accent ? 90 : 180;
    gain.gain.setValueAtTime(
      this.options.volume * (accent ? 0.08 : 0.035),
      time,
    );
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(time);
    oscillator.stop(time + 0.07);
  }
}
