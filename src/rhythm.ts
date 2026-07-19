export type TimeSignature = "4/4" | "3/4" | "6/8" | "2/4" | "12/8";
export type Subdivision = 1 | 2 | 3 | 4;
export type RhythmPattern = {
  id: string;
  name: string;
  signature: TimeSignature;
  subdivision: Subdivision;
  steps: boolean[];
  accents: number[];
  count: string;
};
export const RHYTHMS: RhythmPattern[] = [
  {
    id: "quarters-4",
    name: "Steady quarters",
    signature: "4/4",
    subdivision: 1,
    steps: [true, true, true, true],
    accents: [0],
    count: "1 2 3 4",
  },
  {
    id: "eighths-4",
    name: "Straight eighths",
    signature: "4/4",
    subdivision: 2,
    steps: [true, true, true, true, true, true, true, true],
    accents: [0, 4],
    count: "1 & 2 & 3 & 4 &",
  },
  {
    id: "syncopated-4",
    name: "Syncopated groove",
    signature: "4/4",
    subdivision: 2,
    steps: [true, false, true, true, false, true, true, false],
    accents: [0, 3, 6],
    count: "1 & 2 & 3 & 4 &",
  },
  {
    id: "sixteenths-4",
    name: "Sixteenth control",
    signature: "4/4",
    subdivision: 4,
    steps: Array.from({ length: 16 }, () => true),
    accents: [0, 4, 8, 12],
    count: "1 e & a 2 e & a 3 e & a 4 e & a",
  },
  {
    id: "waltz-3",
    name: "Waltz pulse",
    signature: "3/4",
    subdivision: 1,
    steps: [true, true, true],
    accents: [0],
    count: "1 2 3",
  },
  {
    id: "six-eight",
    name: "6/8 two-pulse feel",
    signature: "6/8",
    subdivision: 1,
    steps: [true, true, true, true, true, true],
    accents: [0, 3],
    count: "1 2 3 4 5 6",
  },
  {
    id: "twelve-eight",
    name: "12/8 shuffle grid",
    signature: "12/8",
    subdivision: 1,
    steps: Array.from({ length: 12 }, () => true),
    accents: [0, 3, 6, 9],
    count: "1 & a 2 & a 3 & a 4 & a",
  },
];
export const beatsPerBar = (signature: TimeSignature) =>
  Number(signature.split("/")[0]);
export const beatIntervalMs = (bpm: number) =>
  60000 / Math.max(30, Math.min(240, bpm));
export const subdivisionIntervalMs = (bpm: number, subdivision: Subdivision) =>
  beatIntervalMs(bpm) / subdivision;
export function tapTempo(taps: number[]) {
  if (taps.length < 2) return 0;
  const recent = taps.slice(-6),
    intervals = recent
      .slice(1)
      .map((x, i) => x - recent[i])
      .filter((x) => x > 150 && x < 2000);
  if (!intervals.length) return 0;
  return Math.round(
    60000 / (intervals.reduce((a, b) => a + b) / intervals.length),
  );
}
export function nextTempo(
  current: number,
  cleanStreak: number,
  mistakes: number,
  step = 5,
) {
  if (cleanStreak >= 3) return Math.min(240, current + step);
  if (mistakes >= 2) return Math.max(30, current - step);
  return current;
}
export const patternDurationMs = (pattern: RhythmPattern, bpm: number) =>
  pattern.steps.length * subdivisionIntervalMs(bpm, pattern.subdivision);
export type MetronomeOptions = {
  bpm: number;
  signature: TimeSignature;
  subdivision: Subdivision;
  volume: number;
  accentFirst: boolean;
  vibrate: boolean;
  countInBars: number;
  patternSteps?: boolean[];
  patternAccents?: number[];
  onPulse?: (step: number, accent: boolean) => void;
};
export const countInStepCount = (signature: TimeSignature, bars: number) =>
  beatsPerBar(signature) * Math.max(0, Math.floor(bars));
export const shouldPlayStep = (steps: boolean[] | undefined, step: number) =>
  !steps?.length || steps[step % steps.length];
export class LocalMetronome {
  private context: AudioContext | null = null;
  private timer: number | undefined;
  private nextTime = 0;
  private step = 0;
  private countInRemaining = 0;
  private running = false;
  constructor(private options: MetronomeOptions) {}
  update(options: MetronomeOptions) {
    this.options = options;
  }
  isRunning() {
    return this.running;
  }
  start() {
    if (this.running) return;
    this.context = new AudioContext();
    void this.context.resume();
    this.running = true;
    this.nextTime = this.context.currentTime + 0.08;
    this.step = 0;
    this.countInRemaining = countInStepCount(
      this.options.signature,
      this.options.countInBars,
    );
    this.timer = window.setInterval(() => this.schedule(), 25);
  }
  stop() {
    this.running = false;
    if (this.timer !== undefined) clearInterval(this.timer);
    this.timer = undefined;
    void this.context?.close();
    this.context = null;
  }
  private schedule() {
    if (!this.context) return;
    const steps =
      this.options.patternSteps?.length ||
      beatsPerBar(this.options.signature) * this.options.subdivision;
    while (this.nextTime < this.context.currentTime + 0.1) {
      if (this.countInRemaining > 0) {
        const countStep =
            countInStepCount(this.options.signature, this.options.countInBars) -
            this.countInRemaining,
          accent = countStep % beatsPerBar(this.options.signature) === 0;
        const pulseStep = -this.countInRemaining;
        this.click(this.nextTime, accent);
        const delay = Math.max(
          0,
          (this.nextTime - this.context.currentTime) * 1000,
        );
        window.setTimeout(
          () => this.options.onPulse?.(pulseStep, accent),
          delay,
        );
        this.nextTime += 60 / this.options.bpm;
        this.countInRemaining -= 1;
        continue;
      }
      const scheduledStep = this.step,
        accent =
          (this.options.patternAccents?.includes(scheduledStep) ?? false) ||
          scheduledStep % steps === 0 ||
          (this.options.signature === "6/8" && scheduledStep % 6 === 3) ||
          (this.options.signature === "12/8" && scheduledStep % 3 === 0);
      if (shouldPlayStep(this.options.patternSteps, scheduledStep))
        this.click(this.nextTime, accent);
      const delay = Math.max(
        0,
        (this.nextTime - this.context.currentTime) * 1000,
      );
      window.setTimeout(() => {
        this.options.onPulse?.(scheduledStep, accent);
        if (this.options.vibrate && navigator.vibrate)
          navigator.vibrate(accent ? 24 : 10);
      }, delay);
      this.nextTime += 60 / this.options.bpm / this.options.subdivision;
      this.step = (scheduledStep + 1) % steps;
    }
  }
  private click(time: number, accent: boolean) {
    if (!this.context) return;
    const osc = this.context.createOscillator(),
      gain = this.context.createGain();
    osc.frequency.value =
      accent && this.options.accentFirst ? 1050 : accent ? 850 : 620;
    gain.gain.setValueAtTime(Math.max(0.001, this.options.volume * 0.12), time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
    osc.connect(gain);
    gain.connect(this.context.destination);
    osc.start(time);
    osc.stop(time + 0.05);
  }
}
