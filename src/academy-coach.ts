import {
  allLessons,
  courses,
  skillLevels,
  type CatalogProgress,
  type Lesson,
  type SkillId,
  type SkillLevelId,
  type LearningPath,
} from "./catalog";
import type { Profile } from "./engine";

export type AcademyRecommendation = {
  lesson: Lesson;
  reason: string;
  priority: number;
};

export type DailyLessonBlock = AcademyRecommendation & {
  minutes: number;
  role: "retention" | "weakness" | "goal" | "continue";
};

export const placementDomains: { id: SkillId; title: string }[] = [
  { id: "chords", title: "Chords" },
  { id: "rhythm", title: "Rhythm" },
  { id: "fretboard", title: "Fretboard" },
  { id: "scales", title: "Scales" },
  { id: "theory", title: "Theory" },
  { id: "ear", title: "Ear" },
  { id: "improvisation", title: "Improvisation" },
];

export function coursesForPath(path: LearningPath) {
  return path.courseIds
    .map((id) => courses.find((course) => course.id === id))
    .filter((course) => course !== undefined);
}

export function recommendAcademyLessons(
  profile: Profile,
  now = Date.now(),
  limit = 5,
): AcademyRecommendation[] {
  const goals = profile.coach.profile.goals.map((item) => item.toLowerCase()),
    styles = profile.coach.profile.styles.map((item) => item.toLowerCase()),
    recent = new Set(profile.recentlyViewedLessons.slice(0, 8));
  return allLessons
    .filter(
      (lesson) => profile.catalogProgress[lesson.id]?.status !== "mastered",
    )
    .map((lesson) => {
      const progress = profile.catalogProgress[lesson.id],
        overdue = progress?.reviewDue && progress.reviewDue <= now ? 80 : 0,
        weak =
          progress && ["practicing", "review-due"].includes(progress.status)
            ? 45
            : 0,
        goalMatch = lesson.goals.some((goal) =>
          goals.some(
            (saved) =>
              goal.toLowerCase().includes(saved) ||
              saved.includes(goal.toLowerCase()),
          ),
        )
          ? 35
          : 0,
        styleMatch = lesson.genres.some((genre) =>
          styles.includes(genre.toLowerCase()),
        )
          ? 25
          : 0,
        continuation = recent.has(lesson.id) ? 30 : 0,
        priority =
          overdue +
          weak +
          goalMatch +
          styleMatch +
          continuation +
          (progress ? 5 : 0);
      return {
        lesson,
        priority,
        reason: overdue
          ? "Retention is due now"
          : weak
            ? "Repair a developing skill"
            : goalMatch
              ? "Matches your current goal"
              : styleMatch
                ? "Fits your preferred style"
                : continuation
                  ? "Continue where you left off"
                  : "Build the next foundation",
      };
    })
    .sort(
      (a, b) =>
        b.priority - a.priority || a.lesson.duration - b.lesson.duration,
    )
    .slice(0, limit);
}

export function buildDailyAcademyPlan(
  profile: Profile,
  now = Date.now(),
): DailyLessonBlock[] {
  const minutes = Math.max(5, profile.dailyMinutes),
    recommendations = recommendAcademyLessons(profile, now, 8),
    selected: DailyLessonBlock[] = [];
  let remaining = minutes;
  for (const item of recommendations) {
    if (
      remaining <= 0 ||
      selected.some((block) => block.lesson.id === item.lesson.id)
    )
      continue;
    const blockMinutes = Math.min(
      Math.max(3, Math.floor(minutes / 3)),
      remaining,
    );
    selected.push({
      ...item,
      minutes: blockMinutes,
      role: item.reason.includes("Retention")
        ? "retention"
        : item.reason.includes("Repair")
          ? "weakness"
          : item.reason.includes("goal") || item.reason.includes("style")
            ? "goal"
            : "continue",
    });
    remaining -= blockMinutes;
  }
  return selected;
}

export function placementLevel(scores: Record<string, number>): SkillLevelId {
  const values = placementDomains.map((domain) => scores[domain.id] ?? 0),
    average = values.reduce((sum, value) => sum + value, 0) / values.length,
    floor = Math.min(...values);
  if (average >= 2.7 && floor >= 2) return "intermediate";
  if (average >= 2.1 && floor >= 1) return "early-intermediate";
  if (average >= 1.4) return "advanced-beginner";
  if (average >= 0.7) return "beginner";
  return "complete-beginner";
}

export function applyPlacementResult(
  profile: Profile,
  scores: Record<string, number>,
  now = Date.now(),
): Profile {
  const level = placementLevel(scores),
    levelOrder = skillLevels.find((item) => item.id === level)?.order ?? 0,
    progress = { ...profile.catalogProgress };
  for (const lesson of allLessons) {
    const order =
      skillLevels.find((item) => item.id === lesson.level)?.order ?? 0;
    if (order >= levelOrder) continue;
    const old: CatalogProgress = progress[lesson.id] ?? {
      lessonId: lesson.id,
      status: "not-started",
      viewed: false,
      guidedCompleted: false,
      practiceCompleted: false,
      recallPassed: false,
      applicationCompleted: false,
      assessmentPassed: false,
      successfulSessions: 0,
    };
    progress[lesson.id] = {
      ...old,
      status: old.status === "mastered" ? "mastered" : "familiar",
      assessmentPassed: true,
    };
  }
  return {
    ...profile,
    diagnosed: true,
    diagnosticReport: `Academy placement: ${skillLevels.find((item) => item.id === level)?.title ?? level}. Earlier prerequisites are waived, not mastered.`,
    catalogProgress: progress,
    updatedAt: now,
  };
}
