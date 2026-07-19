import { describe, expect, it } from "vitest";
import { initial } from "./engine";
import { learningPaths, lockedReason } from "./catalog";
import {
  applyPlacementResult,
  buildDailyAcademyPlan,
  coursesForPath,
  placementLevel,
  recommendAcademyLessons,
} from "./academy-coach";

describe("Phase 3 academy services", () => {
  it("provides all nine specialized learning paths with courses", () => {
    const required = [
      "path.worship",
      "path.blues",
      "path.rock",
      "path.acoustic",
      "path.gospel-rnb",
      "path.funk",
      "path.jazz",
      "path.fretboard-complete",
      "path.ear-complete",
    ];
    for (const id of required) {
      const path = learningPaths.find((item) => item.id === id);
      expect(path, id).toBeDefined();
      expect(path!.courseIds.length, id).toBeGreaterThan(0);
      expect(coursesForPath(path!).length, id).toBe(path!.courseIds.length);
      expect(
        coursesForPath(path!).flatMap((course) =>
          course.modules.flatMap((module) => module.lessons),
        ).length,
        id,
      ).toBeGreaterThan(0);
    }
  });

  it("prioritizes overdue retention in recommendations and daily practice", () => {
    const lessonId = "foundations.orientation.string-numbering";
    const profile = {
      ...initial,
      dailyMinutes: 15,
      catalogProgress: {
        [lessonId]: {
          lessonId,
          status: "review-due" as const,
          viewed: true,
          guidedCompleted: true,
          practiceCompleted: true,
          recallPassed: false,
          applicationCompleted: true,
          assessmentPassed: false,
          successfulSessions: 1,
          reviewDue: 10,
        },
      },
    };
    expect(recommendAcademyLessons(profile, 20)[0].lesson.id).toBe(lessonId);
    expect(buildDailyAcademyPlan(profile, 20)[0].role).toBe("retention");
  });

  it("uses goals and styles without exceeding available daily minutes", () => {
    const profile = {
      ...initial,
      dailyMinutes: 10,
      coach: {
        ...initial.coach,
        profile: {
          ...initial.coach.profile,
          goals: ["lead guitar"],
          styles: ["Rock"],
        },
      },
    };
    const plan = buildDailyAcademyPlan(profile);
    expect(plan.length).toBeGreaterThan(0);
    expect(
      plan.reduce((sum, item) => sum + item.minutes, 0),
    ).toBeLessThanOrEqual(10);
  });

  it("placement waives prerequisites without falsely granting mastery", () => {
    const scores = Object.fromEntries(
      [
        "chords",
        "rhythm",
        "fretboard",
        "scales",
        "theory",
        "ear",
        "improvisation",
      ].map((id) => [id, 2]),
    );
    expect(placementLevel(scores)).toBe("advanced-beginner");
    const placed = applyPlacementResult(initial, scores, 100),
      skipped =
        placed.catalogProgress["foundations.orientation.string-numbering"];
    expect(skipped.assessmentPassed).toBe(true);
    expect(skipped.status).toBe("familiar");
    expect(skipped.status).not.toBe("mastered");
  });

  it("placement waivers unlock prerequisites while preserving mastery truth", () => {
    const progress = {
      prerequisite: {
        lessonId: "prerequisite",
        status: "familiar" as const,
        viewed: false,
        guidedCompleted: false,
        practiceCompleted: false,
        recallPassed: false,
        applicationCompleted: false,
        assessmentPassed: true,
        successfulSessions: 0,
      },
    };
    expect(
      lockedReason(
        {
          id: "target",
          title: "Target",
          level: "beginner",
          duration: 5,
          objective: { id: "o", statement: "Play", skill: "chords" },
          whyItMatters: "Music",
          prerequisites: [{ lessonId: "prerequisite", reason: "Required" }],
          sections: [],
          exercises: [],
          application: { instruction: "Play", minutes: 1, application: "Play" },
          commonMistakes: [],
          completionCheck: "Play",
          mastery: [],
          skills: ["chords"],
          genres: [],
          goals: [],
          equipment: ["guitar"],
          microphone: "none",
        },
        progress,
      ),
    ).toBe("");
  });
});
