import { describe, expect, it } from "vitest";
import {
  RHYTHMS,
  beatIntervalMs,
  beatsPerBar,
  nextTempo,
  patternDurationMs,
  countInStepCount,
  shouldPlayStep,
  subdivisionIntervalMs,
  tapTempo,
} from "./rhythm";
describe("rhythm engine", () => {
  it("calculates beat intervals", () => {
    expect(beatIntervalMs(60)).toBe(1000);
    expect(beatIntervalMs(120)).toBe(500);
  });
  it("calculates subdivisions", () =>
    expect(subdivisionIntervalMs(120, 4)).toBe(125));
  it("parses time signatures", () => {
    expect(beatsPerBar("6/8")).toBe(6);
    expect(beatsPerBar("3/4")).toBe(3);
  });
  it("averages tap tempo", () =>
    expect(tapTempo([0, 500, 1000, 1500])).toBe(120));
  it("ignores implausible taps", () => expect(tapTempo([0, 20])).toBe(0));
  it("moves the tempo ladder supportively", () => {
    expect(nextTempo(60, 3, 0)).toBe(65);
    expect(nextTempo(60, 0, 2)).toBe(55);
    expect(nextTempo(30, 0, 2)).toBe(30);
  });
  it("calculates pattern duration", () =>
    expect(patternDurationMs(RHYTHMS[1], 120)).toBe(2000));
});
describe("pattern playback", () => {
  it("respects rests instead of clicking every subdivision", () => {
    expect(
      [0, 1, 2, 3].map((step) =>
        shouldPlayStep([true, false, true, false], step),
      ),
    ).toEqual([true, false, true, false]);
  });
  it("calculates count-in beats from meter and bars", () => {
    expect(countInStepCount("4/4", 1)).toBe(4);
    expect(countInStepCount("3/4", 2)).toBe(6);
  });
});
