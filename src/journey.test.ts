import { describe, expect, it } from "vitest";
import { initial } from "./engine";
import {
  annualHeatmap,
  guitarIdentity,
  journeyMilestones,
  journeyPersonalRecords,
  journeyReview,
  practiceStory,
  skillTrees,
  totalPracticeMinutes,
} from "./journey";

describe("Phase 4 guitar journey engine", () => {
  it("builds weekly and monthly reviews from local practice evidence", () => {
    const now = 1_800_000_000_000,
      profile = {
        ...initial,
        coach: {
          ...initial.coach,
          sessions: [
            {
              id: "session",
              date: now - 1000,
              minutes: 15,
              focus: "rhythm",
              completed: true,
              activities: [
                {
                  id: "rhythm-1",
                  skill: "rhythm" as const,
                  title: "Groove",
                  minutes: 15,
                  instruction: "Play",
                  success: "Steady",
                  completed: true,
                },
              ],
            },
          ],
        },
      };
    expect(journeyReview(profile, "week", now).minutes).toBe(15);
    expect(journeyReview(profile, "month", now).activeDays).toBe(1);
    expect(totalPracticeMinutes(profile)).toBe(15);
  });

  it("unlocks milestones only from demonstrated evidence", () => {
    const runtime = {
      version: 1 as const,
      lessonId: "lesson",
      courseId: "course",
      pilot: "chords" as const,
      state: "completed-today" as const,
      activityIndex: 1,
      assistance: "memory" as const,
      tempo: 60,
      paused: false,
      attemptStartedAt: null,
      attempts: [
        {
          id: "attempt",
          activityId: "application",
          startedAt: 1,
          completedAt: 2,
          sessionKey: "day",
          success: true,
          validation: "recorded-evidence" as const,
          assistance: "memory" as const,
          metrics: { durationSeconds: 30 },
          measured: [],
          reported: [],
          feedback: "Applied",
          independent: true,
          application: true,
        },
      ],
      mastery: "applied" as const,
      retentionDueAt: 3,
      retentionCompletedAt: null,
      legacyEvidence: {
        guidedReported: false,
        playingReported: false,
        applicationReported: false,
        recallCount: 0,
      },
      project: {
        courseId: "course",
        title: "Project",
        evidenceActivityIds: ["application"],
        recordingIds: [],
        updatedAt: 2,
      },
      updatedAt: 2,
    };
    const profile = {
      ...initial,
      lessonCoach: { version: 1 as const, runtimes: { course: runtime } },
    };
    const ids = journeyMilestones(profile).map((item) => item.id);
    expect(ids).toContain("first-independent");
    expect(ids).toContain("first-application");
    expect(ids).not.toContain("first-retention");
  });

  it("creates meaningful skill-tree states", () => {
    const trees = skillTrees(initial);
    expect(trees.map((tree) => tree.title)).toEqual([
      "Fretboard",
      "Rhythm",
      "Lead Guitar",
    ]);
    expect(trees.every((tree) => tree.nodes.length >= 6)).toBe(true);
    expect(
      trees
        .flatMap((tree) => tree.nodes)
        .every((node) =>
          ["locked", "in-progress", "mastered", "retention-due"].includes(
            node.status,
          ),
        ),
    ).toBe(true);
  });

  it("builds records and a 365-day heatmap without cloud analytics", () => {
    expect(journeyPersonalRecords(initial).length).toBeGreaterThanOrEqual(7);
    expect(annualHeatmap(initial).length).toBe(365);
  });

  it("derives identity and story from saved learner data", () => {
    const profile = {
      ...initial,
      coach: {
        ...initial.coach,
        profile: {
          ...initial.coach.profile,
          goals: ["Play at church"],
          styles: ["Worship"],
        },
      },
    };
    expect(guitarIdentity(profile).role).toBe("Worship Guitarist");
    expect(practiceStory(profile)).toContain("guitar story");
  });
});
