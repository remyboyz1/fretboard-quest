import { describe, expect, it } from "vitest";
import {
  allLessons,
  courses,
  filterLessons,
  lockedReason,
  nextCatalogLesson,
  recordLessonEvidence,
  type CatalogProgress,
  validateCatalog,
} from "./catalog";
import { capstoneProjects } from "./catalog-phase4";

describe("learning catalog", () => {
  it("passes structural and dependency validation", () => {
    expect(validateCatalog()).toEqual([]);
    expect(new Set(allLessons.map((lesson) => lesson.id)).size).toBe(
      allLessons.length,
    );
  });

  it("gives every course an assessment and every lesson interaction and application", () => {
    for (const course of courses) {
      expect(course.assessment.prompt).toBeTruthy();
      for (const module of course.modules)
        for (const lesson of module.lessons) {
          expect(
            lesson.exercises.some((exercise) => exercise.type === "guided"),
          ).toBe(true);
          expect(
            lesson.exercises.some((exercise) => exercise.type === "play"),
          ).toBe(true);
          expect(
            lesson.exercises.some((exercise) => exercise.type === "recall"),
          ).toBe(true);
          expect(lesson.application.instruction).toBeTruthy();
        }
    }
  });

  it("delivers the complete Phase 2 course map without placeholder lessons", () => {
    const byLevel = (level: string) =>
      courses.filter((course) => course.level === level);
    expect(byLevel("complete-beginner")).toHaveLength(5);
    expect(byLevel("beginner")).toHaveLength(7);
    expect(byLevel("advanced-beginner")).toHaveLength(7);
    expect(allLessons.length).toBeGreaterThanOrEqual(50);
    for (const lesson of allLessons) {
      expect(lesson.whyItMatters.length).toBeGreaterThan(80);
      expect(lesson.commonMistakes.length).toBeGreaterThanOrEqual(2);
      expect(lesson.mastery.length).toBeGreaterThan(0);
    }
  });

  it("delivers every Phase 3 early-intermediate and intermediate course", () => {
    expect(
      courses.filter((course) => course.level === "early-intermediate"),
    ).toHaveLength(8);
    expect(
      courses.filter((course) => course.level === "intermediate"),
    ).toHaveLength(8);
    expect(allLessons.length).toBeGreaterThanOrEqual(100);
    const phase3Skills = new Set(
      courses
        .filter((item) =>
          ["early-intermediate", "intermediate"].includes(item.level),
        )
        .flatMap((item) =>
          item.modules.flatMap((module) =>
            module.lessons.flatMap((lesson) => lesson.skills),
          ),
        ),
    );
    for (const skill of [
      "scales",
      "triads",
      "arpeggios",
      "rhythm",
      "theory",
      "ear",
      "improvisation",
    ])
      expect(phase3Skills.has(skill as never)).toBe(true);
  });

  it("delivers Phase 4 advanced courses and complete capstone evidence", () => {
    expect(
      courses.filter((item) => item.level === "upper-intermediate"),
    ).toHaveLength(7);
    expect(courses.filter((item) => item.level === "advanced")).toHaveLength(7);
    expect(capstoneProjects.length).toBeGreaterThanOrEqual(7);
    for (const project of capstoneProjects) {
      expect(project.evidence).toContain("Final performance");
      expect(project.evidence).toContain(
        "Reflection and future improvement plan",
      );
    }
  });

  it("searches and combines level, topic, and duration filters", () => {
    const results = filterLessons({
      query: "octave",
      level: "beginner",
      topic: "fretboard",
      duration: "medium",
      microphone: "none",
    });
    expect(results.map((lesson) => lesson.id)).toContain(
      "fretboard.octaves.fret-12",
    );
    expect(
      results.every(
        (lesson) =>
          lesson.level === "beginner" &&
          lesson.skills.includes("fretboard") &&
          lesson.duration > 7,
      ),
    ).toBe(true);
  });

  it("explains a missing prerequisite and unlocks after mastery", () => {
    const target = allLessons.find(
      (lesson) => lesson.id === "foundations.fretboard.half-steps",
    )!;
    expect(lockedReason(target, {})).toContain("one string");
    expect(
      lockedReason(target, {
        "foundations.orientation.string-numbering": {
          lessonId: "foundations.orientation.string-numbering",
          status: "mastered",
          viewed: true,
          guidedCompleted: true,
          practiceCompleted: true,
          recallPassed: true,
          applicationCompleted: true,
          assessmentPassed: true,
          successfulSessions: 3,
        },
      }),
    ).toBe("");
  });

  it("requires complete evidence before mastery unlocks prerequisites", () => {
    const base = {
      lessonId: "lesson",
      status: "not-started" as const,
      viewed: false,
      guidedCompleted: false,
      practiceCompleted: false,
      recallPassed: false,
      applicationCompleted: false,
      assessmentPassed: false,
      successfulSessions: 0,
    };
    const guided = recordLessonEvidence(base, "guided", 1),
      played = recordLessonEvidence(guided, "practice", 2),
      applied = recordLessonEvidence(played, "application", 3),
      recalledOnce = recordLessonEvidence(applied, "recall", 4);
    expect(recalledOnce.status).toBe("strong");
    const sameSession = recordLessonEvidence(recalledOnce, "recall", 5);
    expect(sameSession.status).toBe("strong");
    expect(sameSession.successfulSessions).toBe(1);
    const later = 4 + 20 * 60 * 60 * 1000;
    const mastered = recordLessonEvidence(recalledOnce, "recall", later);
    expect(mastered.status).toBe("mastered");
    expect(mastered.reviewDue).toBe(later + 3 * 86400000);
  });

  it("cannot gain catalog mastery by repeatedly pressing recall", () => {
    const ready = {
      lessonId: "lesson",
      status: "strong" as const,
      viewed: true,
      guidedCompleted: true,
      practiceCompleted: true,
      recallPassed: true,
      applicationCompleted: true,
      assessmentPassed: false,
      successfulSessions: 1,
      lastDemonstratedAt: 1000,
    };
    const repeated = Array.from({ length: 100 }).reduce<CatalogProgress>(
      (progress, _, index) =>
        recordLessonEvidence(progress, "recall", 1001 + index),
      ready,
    );
    expect(repeated.successfulSessions).toBe(1);
    expect(repeated.status).not.toBe("mastered");
  });

  it("hands a completed lesson to its linked next lesson", () => {
    const first = allLessons[0],
      next = nextCatalogLesson(first);
    expect(next?.id).toBe(first.nextLessonId);
    expect(nextCatalogLesson(allLessons.at(-1)!)).toBeNull();
  });
});
