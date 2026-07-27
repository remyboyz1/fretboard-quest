import { describe, expect, it } from "vitest";
import { allLessons } from "./catalog";
import {
  coachForLesson,
  isBatchOneLesson,
  isMigratedLesson,
} from "./lesson-registry";
import { attemptMeetsTarget } from "./lesson-coach";

describe("Phase 3 Batch 1 lesson registry", () => {
  const batchOne = allLessons.filter(isBatchOneLesson);

  it("migrates every existing Level 0 and Level 1 lesson", () => {
    expect(batchOne.length).toBeGreaterThan(10);
    for (const lesson of batchOne)
      expect(coachForLesson(lesson)).not.toBeNull();
  });

  it("gives every migrated lesson the complete evidence sequence", () => {
    for (const lesson of batchOne) {
      const coach = coachForLesson(lesson)!;
      expect(coach.activities[0].kind).toBe("mission");
      expect(
        coach.activities.some((item) => item.id.includes("diagnostic")),
      ).toBe(true);
      expect(coach.activities.some((item) => item.repairOnly)).toBe(true);
      expect(coach.activities.some((item) => item.independent)).toBe(true);
      expect(coach.activities.some((item) => item.application)).toBe(true);
      expect(coach.activities.some((item) => item.schedulesRetention)).toBe(
        true,
      );
      expect(coach.activities.some((item) => item.retention)).toBe(true);
    }
  });

  it("uses distinct activity patterns for rhythm and fretboard learning", () => {
    const rhythm = batchOne.find((lesson) => lesson.skills.includes("rhythm")),
      fretboard = batchOne.find(
        (lesson) =>
          lesson.skills.includes("fretboard") &&
          !lesson.id.startsWith("beginner.fretboard."),
      );
    expect(rhythm).toBeDefined();
    expect(fretboard).toBeDefined();
    expect(
      coachForLesson(rhythm!)!.activities.some(
        (item) => item.kind === "metronome-play",
      ),
    ).toBe(true);
    expect(
      coachForLesson(fretboard!)!.activities.some(
        (item) => item.kind === "fretboard-selection",
      ),
    ).toBe(true);
  });

  it("keeps structured musical applications free of quiz-only requirements", () => {
    for (const lesson of allLessons) {
      const application = coachForLesson(lesson)!.activities.find(
        (item) => item.kind === "musical-application",
      );
      if (!application) continue;
      expect(application.target?.accuracy).toBeUndefined();
      expect(application.target?.maxResponseMs).toBeUndefined();
      expect(application.target?.minStrings).toBeUndefined();
      expect(application.target?.minRegions).toBeUndefined();
      expect(
        attemptMeetsTarget(application, {
          cleanRepetitions: application.target?.cleanRepetitions ?? 1,
          tempo: application.target?.tempo,
          durationSeconds: application.target?.durationSeconds,
          stopping: "never",
          diagramUse: "never",
          pain: "none",
        }),
      ).toBe(true);
    }
  });

  it("migrates every catalog lesson after Batch 5", () => {
    expect(allLessons.length).toBeGreaterThan(50);
    for (const lesson of allLessons)
      expect(coachForLesson(lesson)).not.toBeNull();
  });

  it("gives every migrated lesson performance evidence beyond navigation", () => {
    for (const lesson of allLessons) {
      const coach = coachForLesson(lesson)!;
      expect(
        coach.activities.some(
          (item) =>
            item.validation === "app-verified" ||
            item.validation === "recorded-evidence",
        ),
      ).toBe(true);
      if (coach.courseId.startsWith("lesson-coach."))
        expect(coach.activities.some((item) => item.kind === "recording")).toBe(
          true,
        );
    }
  });

  it("migrates every Level 6 lesson in Batch 5", () => {
    const lessons = allLessons.filter((lesson) => lesson.level === "advanced");
    expect(lessons.length).toBeGreaterThan(5);
    for (const lesson of lessons) {
      const coach = coachForLesson(lesson)!;
      expect(coach.activities.some((item) => item.independent)).toBe(true);
      expect(coach.activities.some((item) => item.application)).toBe(true);
      expect(coach.activities.some((item) => item.retention)).toBe(true);
    }
  });

  it("migrates every Level 5 lesson in Batch 4", () => {
    const lessons = allLessons.filter(
      (lesson) => lesson.level === "upper-intermediate",
    );
    expect(lessons.length).toBeGreaterThan(5);
    for (const lesson of lessons) {
      const coach = coachForLesson(lesson)!;
      expect(coach.activities.some((item) => item.repairOnly)).toBe(true);
      expect(coach.activities.some((item) => item.schedulesRetention)).toBe(
        true,
      );
    }
  });

  it("migrates every Level 4 lesson in Batch 3", () => {
    const batchThree = allLessons.filter(
      (lesson) => lesson.level === "intermediate",
    );
    expect(batchThree.length).toBeGreaterThan(5);
    for (const lesson of batchThree) {
      const coach = coachForLesson(lesson)!;
      expect(coach.activities.some((item) => item.independent)).toBe(true);
      expect(coach.activities.some((item) => item.application)).toBe(true);
      expect(coach.activities.some((item) => item.retention)).toBe(true);
    }
  });

  it("migrates every Level 2 and Level 3 lesson in Batch 2", () => {
    const batchTwo = allLessons.filter(
      (lesson) =>
        lesson.level === "advanced-beginner" ||
        lesson.level === "early-intermediate",
    );
    expect(batchTwo.length).toBeGreaterThan(10);
    for (const lesson of batchTwo) {
      expect(isMigratedLesson(lesson)).toBe(true);
      const coach = coachForLesson(lesson)!;
      expect(coach.activities.some((item) => item.diagnostic)).toBe(true);
      expect(coach.activities.some((item) => item.application)).toBe(true);
      expect(coach.activities.some((item) => item.retention)).toBe(true);
    }
  });
});
