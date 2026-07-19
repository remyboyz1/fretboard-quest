import { describe, expect, it } from "vitest";
import { initial } from "./engine";
import {
  createLessonRuntime,
  recordAttempt,
  type LessonActivity,
} from "./lesson-coach";
import { localDateKey, notificationDefaults, reminderDue } from "./reminders";
import { migrateProfile } from "./store";

const drill: LessonActivity = {
  id: "stress.drill",
  stage: "Play",
  title: "Stress drill",
  instruction: "Play cleanly.",
  primaryAction: "Try",
  kind: "structured-performance",
  validation: "structured-self-assessment",
  assistance: "memory",
  independent: true,
  target: { cleanRepetitions: 4 },
};

describe("release adversarial stress boundaries", () => {
  it("records 500 failed attempts without granting mastery or corrupting order", () => {
    let runtime = createLessonRuntime(
      "stress.lesson",
      "stress.course",
      "chords",
      "Stress project",
      undefined,
      1,
    );
    for (let index = 0; index < 500; index += 1)
      runtime = recordAttempt(
        runtime,
        drill,
        { cleanRepetitions: 0 },
        { type: "retry", feedback: "not yet" },
        undefined,
        index + 2,
      );
    expect(runtime.attempts).toHaveLength(500);
    expect(runtime.attempts.every((attempt) => !attempt.success)).toBe(true);
    expect(runtime.mastery).not.toBe("mastered");
  });

  it("repairs 100 malformed legacy payloads without throwing", () => {
    for (let index = 0; index < 100; index += 1) {
      const profile = migrateProfile({
        ...initial,
        name: `Learner ${index}`,
        sessions: index % 2 ? "bad" : [],
        coach: {
          ...initial.coach,
          songs: index % 3 ? null : [],
          journal: index % 5 ? {} : [],
        },
      });
      expect(profile.schema).toBe(4);
      expect(profile.name).toBe(`Learner ${index}`);
    }
  });

  it("suppresses 99 duplicate reminder checks after the first delivery", () => {
    const now = new Date(2026, 6, 20, 18, 5),
      delivered = {
        ...notificationDefaults,
        enabled: true,
        time: "18:00",
        lastNotifiedDate: localDateKey(now),
      };
    expect(
      Array.from({ length: 99 }).every(() => !reminderDue(delivered, now)),
    ).toBe(true);
  });
});
