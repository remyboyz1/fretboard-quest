import { describe, expect, it } from "vitest";
import {
  DEFAULT_PITCH_SETTINGS,
  StableNoteTracker,
  centsFromMidi,
  describePitch,
  detectPitch,
  frequencyToMidi,
  microphoneSupport,
  validatesTarget,
  validatesStrictTarget,
} from "./audio";

describe("local pitch analysis", () => {
  it("converts concert pitch to MIDI and note", () => {
    expect(frequencyToMidi(440)).toBe(69);
    expect(describePitch(440)).toMatchObject({
      note: "A",
      octave: 4,
      cents: 0,
    });
  });
  it("calculates cents sharp and flat", () => {
    expect(Math.round(centsFromMidi(445, 69))).toBe(20);
    expect(Math.round(centsFromMidi(435, 69))).toBe(-20);
  });
  it("detects a generated guitar-range sine wave", () => {
    const rate = 48000;
    const samples = Float32Array.from({ length: 4096 }, (_, i) =>
      Math.sin((2 * Math.PI * 220 * i) / rate),
    );
    const result = detectPitch(samples, rate);
    expect(result?.frequency).toBeCloseTo(220, -0.5);
    expect(result?.confidence).toBeGreaterThan(0.9);
  });
  it.each([
    [82.41, "E", 2],
    [110, "A", 2],
    [146.83, "D", 3],
    [196, "G", 3],
    [246.94, "B", 3],
    [329.63, "E", 4],
  ])("detects standard-tuning open string %s Hz", (frequency, note, octave) => {
    const rate = 48000;
    const samples = Float32Array.from({ length: 8192 }, (_, i) =>
      Math.sin((2 * Math.PI * frequency * i) / rate),
    );
    const result = detectPitch(samples, rate);
    expect(Math.abs(result!.frequency - frequency)).toBeLessThan(2);
    expect(describePitch(result!.frequency)).toMatchObject({ note, octave });
  });
  it("rejects silence", () => {
    expect(detectPitch(new Float32Array(4096), 48000)).toBeNull();
  });
  it("requires confidence, tuning tolerance, and stable duration", () => {
    const tracker = new StableNoteTracker();
    expect(tracker.update(440, 0.9, 1000).accepted).toBe(false);
    const stable = tracker.update(440, 0.9, 1300);
    expect(stable.accepted).toBe(true);
    expect(validatesTarget(stable, 9)).toBe(true);
    expect(validatesTarget(stable, 0)).toBe(false);
    expect(tracker.update(450, 0.9, 1400).accepted).toBe(false);
    expect(tracker.update(440, 0.2, 1500).accepted).toBe(false);
  });
  it("uses conservative guitar defaults", () => {
    expect(DEFAULT_PITCH_SETTINGS).toMatchObject({
      minFrequency: 65,
      centsTolerance: 35,
      stableDurationMs: 250,
    });
  });
  it("makes strict Guided Play materially stricter", () => {
    const result = {
      ...new StableNoteTracker().update(440, 0.95, 1000),
      accepted: true,
      pitchClass: 9,
      stableMs: 300,
      cents: 10,
    };
    expect(validatesTarget(result, 9)).toBe(true);
    expect(validatesStrictTarget(result, 9)).toBe(false);
    expect(validatesStrictTarget({ ...result, stableMs: 600 }, 9)).toBe(true);
  });
  it("reports unsupported microphone environments", () => {
    expect(microphoneSupport()).toBe(false);
  });
});
