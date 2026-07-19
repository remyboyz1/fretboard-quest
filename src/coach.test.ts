import { describe, expect, it } from "vitest";
import {
  coachInitial,
  diagnosticPlan,
  makeDailyCoach,
  repairActivities,
  startingPath,
  weeklyReview,
} from "./coach";
describe("personal practice coach", () => {
  it("fits the exact time budget", () => {
    for (const m of [5, 10, 20, 45])
      expect(
        makeDailyCoach(m, coachInitial.profile, 1).activities.reduce(
          (a, x) => a + x.minutes,
          0,
        ),
      ).toBe(m);
  });
  it("adapts to goals", () => {
    const p = {
      ...coachInitial.profile,
      goals: ["Improve rhythm", "Play by ear"],
    };
    const skills = makeDailyCoach(20, p, 2).activities.map((x) => x.skill);
    expect(skills).toContain("rhythm");
    expect(skills).toContain("ear");
  });
  it("creates a truthful empty review", () =>
    expect(weeklyReview(coachInitial).sessions).toBe(0));
  it("changes diagnostic depth with experience", () => {
    const beginner = diagnosticPlan({
      ...coachInitial.profile,
      experience: "complete-beginner",
    });
    const advanced = diagnosticPlan({
      ...coachInitial.profile,
      experience: "advanced",
    });
    expect(beginner.count).toBeLessThan(advanced.count);
    expect(beginner.fretTo).toBeLessThan(advanced.fretTo);
    expect(beginner.markerRatio).toBeGreaterThan(advanced.markerRatio);
  });
  it("puts a selected goal into a short plan", () => {
    const activities = makeDailyCoach(5, {
      ...coachInitial.profile,
      goals: ["Play by ear"],
    }).activities;
    expect(activities.map((activity) => activity.skill)).toEqual([
      "warmup",
      "ear",
      "review",
    ]);
  });
  it("advances past introductory skills already self-assessed", () => {
    const skills = makeDailyCoach(20, {
      ...coachInitial.profile,
      goals: ["Understand theory"],
      selfAssessment: { "Play scales": true },
    }).activities.map((activity) => activity.skill);
    expect(skills).not.toContain("scales");
    expect(skills).toContain("improvisation");
  });
  it("creates style and instrument-specific guidance", () => {
    const path = startingPath({
      ...coachInitial.profile,
      goals: ["Play songs"],
      styles: ["Jazz"],
      instrument: "electric",
    });
    expect(path.progression).toBe("2m–5–1");
    expect(path.songSuggestion).toContain("jazz");
    expect(path.techniqueAdvice).toContain("string muting");
  });
  it("prioritizes the selected saved routine after warm-up", () => {
    expect(
      makeDailyCoach(20, coachInitial.profile, 4, "rhythm").activities[1].skill,
    ).toBe("rhythm");
    expect(
      makeDailyCoach(20, coachInitial.profile, 4, "chords").activities[1].skill,
    ).toBe("chords");
    expect(
      makeDailyCoach(20, coachInitial.profile, 4, "lead").activities[1].skill,
    ).toBe("improvisation");
  });
  it("honors selected routines in five-minute emergency plans", () => {
    expect(
      makeDailyCoach(5, coachInitial.profile, 4, "rhythm").activities[1].skill,
    ).toBe("rhythm");
    expect(
      makeDailyCoach(5, coachInitial.profile, 4, "chords").activities[1].skill,
    ).toBe("chords");
    expect(
      makeDailyCoach(5, coachInitial.profile, 4, "song").activities[1].skill,
    ).toBe("song");
  });
  it("inserts repair and retry work without exceeding the activity budget", () => {
    const source = makeDailyCoach(10, coachInitial.profile, 1, "rhythm")
        .activities[1],
      repaired = repairActivities(source, 10);
    expect(repaired.reduce((sum, item) => sum + item.minutes, 0)).toBe(
      source.minutes,
    );
    expect(repaired[0].title).toContain("Repair:");
    if (source.minutes > 1) expect(repaired[1].title).toContain("Retry:");
  });
});
