import { describe, expect, it } from "vitest";
import {
  attemptMeetsTarget,
  createLessonRuntime,
  evaluateAttempt,
  pauseRuntime,
  pilotMastered,
  recordAttempt,
  startAttempt,
  type LessonActivity,
} from "./lesson-coach";
import { pilotDefinitions } from "./lesson-pilots";

const activity = (patch: Partial<LessonActivity> = {}): LessonActivity => ({
  id: "test.play",
  stage: "Play",
  title: "Play target",
  instruction: "Play four clean repetitions.",
  primaryAction: "Start attempt",
  kind: "structured-performance",
  validation: "structured-self-assessment",
  assistance: "full",
  target: { cleanRepetitions: 4 },
  ...patch,
});

describe("interactive lesson coach engine", () => {
  it("reading and opening cannot master a lesson", () => {
    const runtime = createLessonRuntime(
      "lesson",
      "course",
      "chords",
      "Project",
      undefined,
      1,
    );
    expect(runtime.mastery).toBe("introduced");
    expect(startAttempt(runtime, 2).mastery).toBe("introduced");
  });

  it("a timer ending cannot mark success", () => {
    expect(attemptMeetsTarget(activity(), { cleanRepetitions: 0 })).toBe(false);
  });

  it("enforces recording duration when a performance target defines one", () => {
    expect(
      attemptMeetsTarget(activity({ target: { durationSeconds: 30 } }), {
        durationSeconds: 8,
      }),
    ).toBe(false);
    expect(
      attemptMeetsTarget(activity({ target: { durationSeconds: 30 } }), {
        durationSeconds: 30,
      }),
    ).toBe(true);
  });

  it("one self-reported value cannot satisfy a multi-metric target", () => {
    expect(
      attemptMeetsTarget(
        activity({ target: { cleanRepetitions: 4, tempo: 60 } }),
        {
          cleanRepetitions: 4,
          tempo: 40,
        },
      ),
    ).toBe(false);
  });

  it("keeps assisted performance distinct from independent performance", () => {
    const runtime = createLessonRuntime(
        "lesson",
        "course",
        "chords",
        "Project",
        undefined,
        1,
      ),
      target = activity(),
      decision = evaluateAttempt(target, { cleanRepetitions: 4 }, 0, 60, 2),
      next = recordAttempt(
        runtime,
        target,
        { cleanRepetitions: 4 },
        decision,
        undefined,
        2,
      );
    expect(next.mastery).toBe("assisted");
    expect(next.mastery).not.toBe("independent");
  });

  it("application is distinct from drill completion", () => {
    const runtime = createLessonRuntime(
        "lesson",
        "course",
        "chords",
        "Project",
        undefined,
        1,
      ),
      drill = activity({ assistance: "memory", independent: true }),
      decision = evaluateAttempt(drill, { cleanRepetitions: 4 }, 0, 60, 2),
      next = recordAttempt(
        runtime,
        drill,
        { cleanRepetitions: 4 },
        decision,
        undefined,
        2,
      );
    expect(next.mastery).toBe("independent");
    expect(next.project.evidenceActivityIds).toEqual([]);
  });

  it("retention requires a successful attempt on a later day", () => {
    const runtime = createLessonRuntime(
        "lesson",
        "course",
        "chords",
        "Project",
        undefined,
        1,
      ),
      application = activity({
        id: "test.application",
        assistance: "memory",
        application: true,
        independent: true,
      }),
      applied = recordAttempt(
        runtime,
        application,
        { cleanRepetitions: 4 },
        {
          type: "schedule-retention",
          feedback: "scheduled",
          dueAt: 86401000,
        },
        undefined,
        1000,
      ),
      retention = activity({
        id: "test.retention",
        assistance: "memory",
        retention: true,
        independent: true,
      }),
      sameDay = recordAttempt(
        applied,
        retention,
        { cleanRepetitions: 4 },
        { type: "advance", feedback: "retained" },
        undefined,
        2000,
      ),
      later = recordAttempt(
        applied,
        retention,
        { cleanRepetitions: 4 },
        { type: "advance", feedback: "retained" },
        undefined,
        86401000,
      );
    expect(pilotMastered(sameDay)).toBe(false);
    expect(pilotMastered(later)).toBe(true);
  });

  it("cannot master before the scheduled retention time", () => {
    const runtime = createLessonRuntime(
        "lesson",
        "course",
        "chords",
        "Project",
        undefined,
        1,
      ),
      application = activity({
        id: "test.application",
        assistance: "memory",
        application: true,
        independent: true,
      }),
      applied = recordAttempt(
        runtime,
        application,
        { cleanRepetitions: 4 },
        { type: "schedule-retention", feedback: "later", dueAt: 86400000 },
        undefined,
        1000,
      ),
      retention = activity({
        id: "test.retention",
        assistance: "memory",
        retention: true,
        independent: true,
      }),
      premature = recordAttempt(
        applied,
        retention,
        { cleanRepetitions: 4 },
        { type: "advance", feedback: "claimed" },
        undefined,
        82800000,
      );
    expect(pilotMastered(premature)).toBe(false);
  });

  it("cannot master retention without both independent and application evidence", () => {
    const runtime = createLessonRuntime(
        "lesson",
        "course",
        "chords",
        "Project",
        undefined,
        1,
      ),
      drill = activity({ assistance: "memory", independent: true }),
      drilled = recordAttempt(
        runtime,
        drill,
        { cleanRepetitions: 4 },
        { type: "advance", feedback: "independent" },
        undefined,
        1000,
      ),
      retention = activity({
        id: "test.retention",
        assistance: "memory",
        retention: true,
        independent: true,
      }),
      result = recordAttempt(
        drilled,
        retention,
        { cleanRepetitions: 4 },
        { type: "advance", feedback: "retained" },
        undefined,
        86401000,
      );
    expect(pilotMastered(result)).toBe(false);
  });

  it("blocks rapid self-reported success when playing time is below target", () => {
    expect(
      attemptMeetsTarget(
        activity({
          target: { cleanRepetitions: 4, tempo: 60, durationSeconds: 30 },
        }),
        {
          cleanRepetitions: 4,
          tempo: 60,
          durationSeconds: 2,
          stopping: "never",
        },
      ),
    ).toBe(false);
  });

  it("explains a premature timed attempt instead of blaming visual help", () => {
    const timed = activity({
      kind: "diagnostic",
      target: { cleanRepetitions: 3, durationSeconds: 25 },
    });
    expect(
      evaluateAttempt(
        timed,
        {
          cleanRepetitions: 3,
          durationSeconds: 4,
          diagramUse: "always",
        },
        0,
        60,
      ),
    ).toEqual({
      type: "retry",
      feedback:
        "Keep playing for the full 25 seconds before evaluating this attempt.",
    });
  });

  it("does not count paused time as active playing time", () => {
    const runtime = startAttempt(
      createLessonRuntime(
        "lesson",
        "course",
        "chords",
        "Project",
        undefined,
        1,
      ),
      10,
    );
    const paused = pauseRuntime(runtime, 20);
    expect(paused.attemptStartedAt).toBeNull();
    expect(paused.mastery).toBe("introduced");
  });

  it("enforces fretboard speed, string, and region thresholds", () => {
    const recall = activity({
      kind: "fretboard-selection",
      validation: "app-verified",
      target: {
        accuracy: 85,
        maxResponseMs: 5000,
        minStrings: 4,
        minRegions: 3,
      },
    });
    expect(
      attemptMeetsTarget(recall, {
        accuracy: 90,
        responseMs: 6500,
        stringsCovered: 5,
        regionsCovered: 3,
      }),
    ).toBe(false);
    expect(
      attemptMeetsTarget(recall, {
        accuracy: 90,
        responseMs: 4500,
        stringsCovered: 5,
        regionsCovered: 3,
      }),
    ).toBe(true);
  });

  it("does not downgrade applied evidence after a later independent activity", () => {
    const runtime = createLessonRuntime(
        "lesson",
        "course",
        "fretboard",
        "Project",
        undefined,
        1,
      ),
      application = activity({
        assistance: "memory",
        application: true,
        independent: true,
      }),
      applied = recordAttempt(
        runtime,
        application,
        { cleanRepetitions: 4 },
        { type: "advance", feedback: "applied" },
        undefined,
        2,
      ),
      independent = activity({ assistance: "memory", independent: true }),
      next = recordAttempt(
        applied,
        independent,
        { cleanRepetitions: 4 },
        { type: "advance", feedback: "independent" },
        undefined,
        3,
      );
    expect(next.mastery).toBe("applied");
  });

  it("repeated failure opens the focused repair activity", () => {
    expect(
      evaluateAttempt(
        activity({ repairActivityId: "repair" }),
        { cleanRepetitions: 0 },
        2,
        60,
      ),
    ).toMatchObject({ type: "open-repair", activityId: "repair" });
  });

  it("unstable timing reduces tempo before restarting the whole lesson", () => {
    expect(
      evaluateAttempt(
        activity(),
        { cleanRepetitions: 0, steadyPulse: false },
        0,
        60,
      ),
    ).toMatchObject({ type: "reduce-tempo", tempo: 50 });
  });

  it("pain always stops the lesson safely", () => {
    expect(
      evaluateAttempt(activity(), { cleanRepetitions: 4, pain: "stop" }, 0, 60),
    ).toMatchObject({ type: "stop-safely" });
  });

  it("legacy mastered flags do not create new performance mastery", () => {
    const runtime = createLessonRuntime(
      "lesson",
      "course",
      "chords",
      "Project",
      {
        lessonId: "lesson",
        status: "mastered",
        viewed: true,
        guidedCompleted: true,
        practiceCompleted: true,
        recallPassed: true,
        applicationCompleted: true,
        assessmentPassed: false,
        successfulSessions: 2,
      },
      10,
    );
    expect(runtime.legacyEvidence.status).toBe("mastered");
    expect(runtime.mastery).toBe("introduced");
    expect(runtime.retentionDueAt).toBe(10);
  });

  it("provides three distinct pilot experiences with guitar interactions", () => {
    expect(pilotDefinitions.map((pilot) => pilot.pilot)).toEqual([
      "chords",
      "fretboard",
      "pentatonic",
    ]);
    for (const pilot of pilotDefinitions) {
      expect(pilot.activities.length).toBeGreaterThanOrEqual(8);
      expect(
        pilot.activities.filter(
          (item) => !["mission", "demonstration"].includes(item.kind),
        ).length,
      ).toBeGreaterThanOrEqual(3);
      expect(pilot.activities.some((item) => item.retention)).toBe(true);
      expect(pilot.activities.some((item) => item.application)).toBe(true);
    }
  });
});
