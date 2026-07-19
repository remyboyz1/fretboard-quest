import { SHARPS } from "./music";

export type AudioDetectionResult = {
  frequency: number;
  midi: number;
  pitchClass: number;
  note: string;
  octave: number;
  cents: number;
  confidence: number;
  stableMs: number;
  accepted: boolean;
};

export type PitchDetectionSettings = {
  minFrequency: number;
  maxFrequency: number;
  confidenceThreshold: number;
  centsTolerance: number;
  stableDurationMs: number;
};

export const DEFAULT_PITCH_SETTINGS: PitchDetectionSettings = {
  minFrequency: 65,
  maxFrequency: 1200,
  confidenceThreshold: 0.82,
  centsTolerance: 35,
  stableDurationMs: 250,
};

export const frequencyToMidi = (frequency: number) =>
  69 + 12 * Math.log2(frequency / 440);
export const midiToFrequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
export const centsFromMidi = (frequency: number, midi: number) =>
  1200 * Math.log2(frequency / midiToFrequency(midi));

export function describePitch(frequency: number) {
  const exactMidi = frequencyToMidi(frequency);
  const midi = Math.round(exactMidi);
  const pitchClass = ((midi % 12) + 12) % 12;
  return {
    frequency,
    midi,
    pitchClass,
    note: SHARPS[pitchClass],
    octave: Math.floor(midi / 12) - 1,
    cents: Math.round(centsFromMidi(frequency, midi)),
  };
}

export function detectPitch(
  samples: Float32Array,
  sampleRate: number,
  settings = DEFAULT_PITCH_SETTINGS,
) {
  let rms = 0;
  for (const sample of samples) rms += sample * sample;
  rms = Math.sqrt(rms / samples.length);
  if (rms < 0.008) return null;

  const minLag = Math.floor(sampleRate / settings.maxFrequency);
  const maxLag = Math.min(
    Math.floor(sampleRate / settings.minFrequency),
    samples.length >> 1,
  );
  let bestLag = 0;
  let bestCorrelation = -1;
  const correlations = new Float32Array(maxLag + 1);
  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let correlation = 0;
    let energyA = 0;
    let energyB = 0;
    for (let i = 0; i < samples.length - lag; i += 1) {
      const a = samples[i];
      const b = samples[i + lag];
      correlation += a * b;
      energyA += a * a;
      energyB += b * b;
    }
    correlation /= Math.sqrt(energyA * energyB) || 1;
    correlations[lag] = correlation;
    if (correlation > bestCorrelation) {
      bestCorrelation = correlation;
      bestLag = lag;
    }
  }
  if (!bestLag || bestCorrelation < 0.55) return null;

  // A periodic signal also correlates at two, three, and more whole periods.
  // Choosing the absolute maximum can therefore report a subharmonic (for
  // example B3 as E2). Prefer the earliest strong local peak, which represents
  // the shortest repeating period while retaining the global confidence gate.
  const strongPeak = Math.max(0.55, bestCorrelation * 0.92);
  for (let lag = minLag + 1; lag < maxLag; lag += 1) {
    if (
      correlations[lag] >= strongPeak &&
      correlations[lag] >= correlations[lag - 1] &&
      correlations[lag] >= correlations[lag + 1]
    ) {
      bestLag = lag;
      bestCorrelation = correlations[lag];
      break;
    }
  }

  return {
    frequency: sampleRate / bestLag,
    confidence: Math.max(0, Math.min(1, bestCorrelation)),
  };
}

export class StableNoteTracker {
  private pitchClass: number | null = null;
  private since = 0;
  update(
    frequency: number,
    confidence: number,
    now: number,
    settings = DEFAULT_PITCH_SETTINGS,
  ): AudioDetectionResult {
    const pitch = describePitch(frequency);
    const inRange =
      frequency >= settings.minFrequency && frequency <= settings.maxFrequency;
    const candidate =
      inRange &&
      confidence >= settings.confidenceThreshold &&
      Math.abs(pitch.cents) <= settings.centsTolerance;
    if (!candidate || pitch.pitchClass !== this.pitchClass) {
      this.pitchClass = candidate ? pitch.pitchClass : null;
      this.since = candidate ? now : 0;
    }
    const stableMs = this.since ? Math.max(0, now - this.since) : 0;
    return {
      ...pitch,
      confidence,
      stableMs,
      accepted: candidate && stableMs >= settings.stableDurationMs,
    };
  }
  reset() {
    this.pitchClass = null;
    this.since = 0;
  }
}

export const validatesTarget = (
  result: AudioDetectionResult | null,
  targetPitchClass: number,
) => Boolean(result?.accepted && result.pitchClass === targetPitchClass);
export const validatesStrictTarget = (
  result: AudioDetectionResult | null,
  targetPitchClass: number,
) =>
  Boolean(
    result?.accepted &&
    result.pitchClass === targetPitchClass &&
    Math.abs(result.cents) <= 15 &&
    result.stableMs >= 500 &&
    result.confidence >= 0.9,
  );

export const microphoneSupport = () =>
  typeof navigator !== "undefined" &&
  Boolean(navigator.mediaDevices?.getUserMedia) &&
  typeof AudioContext !== "undefined";

export class LocalPitchDetector {
  private context: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  private frame = 0;
  private tracker = new StableNoteTracker();
  async start(
    onResult: (result: AudioDetectionResult | null) => void,
    settings = DEFAULT_PITCH_SETTINGS,
  ) {
    if (!microphoneSupport()) throw new Error("unsupported");
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
    this.context = new AudioContext();
    await this.context.resume();
    const source = this.context.createMediaStreamSource(this.stream);
    this.analyser = this.context.createAnalyser();
    this.analyser.fftSize = 4096;
    source.connect(this.analyser);
    const samples = new Float32Array(this.analyser.fftSize);
    const read = () => {
      if (!this.analyser || !this.context) return;
      this.analyser.getFloatTimeDomainData(samples);
      const detected = detectPitch(samples, this.context.sampleRate, settings);
      onResult(
        detected
          ? this.tracker.update(
              detected.frequency,
              detected.confidence,
              performance.now(),
              settings,
            )
          : null,
      );
      this.frame = requestAnimationFrame(read);
    };
    read();
  }
  stop() {
    cancelAnimationFrame(this.frame);
    this.stream?.getTracks().forEach((track) => track.stop());
    void this.context?.close();
    this.context = null;
    this.stream = null;
    this.analyser = null;
    this.tracker.reset();
  }
}
