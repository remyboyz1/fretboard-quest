import { allLessons, skillLevels, type SkillId } from "./catalog";
import type { Profile } from "./engine";
import {
  practiceDays,
  practiceMinutes,
  skillBreakdown,
  timeDistribution,
} from "./progress";

export type JourneyMilestone = {
  id: string;
  title: string;
  detail: string;
  earnedAt: number;
  category: "foundation" | "independence" | "retention" | "music" | "advanced";
};

export type JourneyReview = {
  period: "week" | "month";
  minutes: number;
  activeDays: number;
  sessions: number;
  retentionCompleted: number;
  masteredLessons: number;
  strongest: string;
  weakest: string;
  biggestImprovement: string;
  mostPracticedGenre: string;
  highlight: string;
  recommendation: string;
};

export type SkillTreeNode = {
  id: string;
  title: string;
  status: "locked" | "in-progress" | "mastered" | "retention-due";
  lessonId?: string;
};

const treeSpecs: Record<
  string,
  { id: string; title: string; terms: string[] }[]
> = {
  Fretboard: [
    ["open-strings", "Open strings", ["string names", "open strings"]],
    ["naturals", "Natural notes", ["natural note", "musical alphabet"]],
    ["accidentals", "Accidentals", ["accidental", "sharps", "flats"]],
    ["octaves", "Octaves", ["octave"]],
    ["intervals", "Intervals", ["interval"]],
    ["roots", "Root mapping", ["root"]],
    ["chord-tones", "Chord tones", ["chord tone"]],
    ["full-neck", "Full neck mastery", ["full neck", "fretboard connection"]],
  ].map(([id, title, terms]) => ({
    id: id as string,
    title: title as string,
    terms: terms as string[],
  })),
  Rhythm: [
    ["quarters", "Quarter notes", ["quarter"]],
    ["eighths", "Eighth notes", ["eighth"]],
    ["sixteenths", "Sixteenth notes", ["sixteenth"]],
    ["syncopation", "Syncopation", ["syncopation"]],
    ["groove", "Groove", ["groove"]],
    ["polyrhythm", "Polyrhythm", ["polyrhythm"]],
  ].map(([id, title, terms]) => ({
    id: id as string,
    title: title as string,
    terms: terms as string[],
  })),
  "Lead Guitar": [
    ["pentatonic", "Pentatonics", ["pentatonic"]],
    ["phrasing", "Phrasing", ["phrasing"]],
    ["bends", "Bends", ["bend"]],
    ["vibrato", "Vibrato", ["vibrato"]],
    ["targeting", "Chord tones", ["chord tone"]],
    ["modes", "Modal playing", ["mode", "modal"]],
    ["advanced-improv", "Advanced improvisation", ["advanced improvisation"]],
  ].map(([id, title, terms]) => ({
    id: id as string,
    title: title as string,
    terms: terms as string[],
  })),
};

export function totalPracticeMinutes(profile: Profile) {
  const coached = profile.coach.sessions.reduce(
      (sum, session) =>
        sum +
        session.activities
          .filter((activity) => activity.completed)
          .reduce((subtotal, activity) => subtotal + activity.minutes, 0),
      0,
    ),
    fretboard = profile.sessions.reduce(
      (sum, session) =>
        sum + Math.max(0, (session.ended - session.started) / 60000),
      0,
    );
  return Math.round(coached + fretboard);
}

export function currentJourneyLevel(profile: Profile) {
  let result = skillLevels[0];
  for (const level of skillLevels) {
    const lessons = allLessons.filter((lesson) => lesson.level === level.id),
      demonstrated = lessons.filter((lesson) =>
        ["strong", "mastered", "review-due"].includes(
          profile.catalogProgress[lesson.id]?.status ?? "",
        ),
      ).length;
    if (lessons.length && demonstrated / lessons.length >= 0.35) result = level;
  }
  return result;
}

export function guitarIdentity(profile: Profile) {
  const goals = profile.coach.profile.goals.join(" ").toLowerCase(),
    styles = profile.coach.profile.styles,
    role = /worship|church/.test(goals)
      ? "Worship Guitarist"
      : /blues/.test(goals)
        ? "Blues Player"
        : /lead|solo|improvis/.test(goals)
          ? "Lead Guitarist"
          : /write|compos/.test(goals)
            ? "Songwriter"
            : /perform|stage|band/.test(goals)
              ? "Future Performer"
              : "Developing Guitarist";
  return {
    role,
    description: styles.length
      ? `You are developing as a ${role} with ${styles.slice(0, 2).join(" and ")} influences.`
      : `You are developing as a ${role}. Your next demonstrated skills will make this identity more specific.`,
  };
}

export function journeyMilestones(profile: Profile): JourneyMilestone[] {
  const mastered = allLessons.filter(
      (lesson) => profile.catalogProgress[lesson.id]?.status === "mastered",
    ),
    lessonDate = (matcher: (text: string, skills: SkillId[]) => boolean) => {
      const lesson = mastered.find((item) =>
        matcher(
          `${item.title} ${item.objective.statement}`.toLowerCase(),
          item.skills,
        ),
      );
      return lesson
        ? (profile.catalogProgress[lesson.id]?.lastDemonstratedAt ?? 0)
        : 0;
    },
    runtimes = Object.values(profile.lessonCoach.runtimes),
    retained = runtimes.filter((runtime) => runtime.retentionCompletedAt),
    firstIndependent = runtimes
      .flatMap((runtime) => runtime.attempts)
      .filter((attempt) => attempt.success && attempt.independent)
      .sort((a, b) => a.completedAt - b.completedAt)[0],
    firstApplication = runtimes
      .flatMap((runtime) => runtime.attempts)
      .filter((attempt) => attempt.success && attempt.application)
      .sort((a, b) => a.completedAt - b.completedAt)[0],
    capstone = Object.entries(profile.capstonePlans).find(
      ([, plan]) => plan.status === "complete",
    ),
    latestPracticeAt = Math.max(
      0,
      ...profile.sessions.map((session) => session.ended),
      ...profile.coach.sessions.map((session) => session.date),
    ),
    candidates: JourneyMilestone[] = [
      milestone(
        "first-lesson",
        "First lesson mastered",
        "Your first skill survived independent practice and retention.",
        mastered[0]
          ? (profile.catalogProgress[mastered[0].id]?.lastDemonstratedAt ?? 0)
          : 0,
        "foundation",
      ),
      milestone(
        "open-strings",
        "Open-string map learned",
        "You can orient yourself on all six strings.",
        lessonDate((text) => /string names|open strings/.test(text)),
        "foundation",
      ),
      milestone(
        "first-chord",
        "First chord learned",
        "A fretted shape became a demonstrated musical skill.",
        lessonDate((_text, skills) => skills.includes("chords")),
        "foundation",
      ),
      milestone(
        "first-song",
        "First song completed",
        "You carried a song or section through a complete performance.",
        lessonDate((_text, skills) => skills.includes("repertoire")),
        "music",
      ),
      milestone(
        "barre-chord",
        "First barre chord",
        "You demonstrated a movable barre shape.",
        lessonDate((text) => /barre/.test(text)),
        "independence",
      ),
      milestone(
        "first-solo",
        "First solo",
        "You applied scale vocabulary as an original phrase.",
        lessonDate(
          (text, skills) =>
            /solo|improvis/.test(text) || skills.includes("improvisation"),
        ),
        "music",
      ),
      milestone(
        "first-independent",
        "First independent performance",
        "You succeeded without active assistance.",
        firstIndependent?.completedAt ?? 0,
        "independence",
      ),
      milestone(
        "first-application",
        "First musical application",
        "A drill became music you could use.",
        firstApplication?.completedAt ?? 0,
        "music",
      ),
      milestone(
        "first-retention",
        "First retained skill",
        "You remembered a skill in a later session.",
        retained.sort(
          (a, b) =>
            (a.retentionCompletedAt ?? 0) - (b.retentionCompletedAt ?? 0),
        )[0]?.retentionCompletedAt ?? 0,
        "retention",
      ),
      milestone(
        "ten-retentions",
        "Ten retention reviews",
        "Ten skills were successfully recalled later.",
        retained.length >= 10 ? (retained[9].retentionCompletedAt ?? 0) : 0,
        "retention",
      ),
      milestone(
        "ten-hours",
        "First 10 hours",
        "You invested ten focused hours in guitar.",
        totalPracticeMinutes(profile) >= 600 ? latestPracticeAt : 0,
        "music",
      ),
      milestone(
        "first-capstone",
        "First capstone",
        capstone ? `Completed ${capstone[0]}.` : "",
        capstone?.[1].startedAt ?? 0,
        "advanced",
      ),
      milestone(
        "first-composition",
        "First composition",
        "You completed original composition work.",
        lessonDate(
          (text, skills) =>
            /compos|original song/.test(text) || skills.includes("songwriting"),
        ),
        "advanced",
      ),
    ];
  return candidates
    .filter((item) => item.earnedAt)
    .sort((a, b) => b.earnedAt - a.earnedAt);
}

function milestone(
  id: string,
  title: string,
  detail: string,
  earnedAt: number,
  category: JourneyMilestone["category"],
): JourneyMilestone {
  return { id, title, detail, earnedAt, category };
}

export function journeyReview(
  profile: Profile,
  period: "week" | "month",
  now = Date.now(),
): JourneyReview {
  const days = period === "week" ? 7 : 30,
    dayData = practiceDays(profile, days, now),
    activities = profile.coach.sessions
      .filter((session) => now - session.date < days * 86400000)
      .flatMap((session) =>
        session.activities.filter((activity) => activity.completed),
      ),
    completedRuntimes = Object.values(profile.lessonCoach.runtimes).filter(
      (runtime) =>
        runtime.retentionCompletedAt &&
        now - runtime.retentionCompletedAt < days * 86400000,
    ),
    catalog = Object.values(profile.catalogProgress).filter(
      (item) =>
        item.lastDemonstratedAt &&
        now - item.lastDemonstratedAt < days * 86400000,
    ),
    scores = Object.entries(skillBreakdown(profile)).sort(
      (a, b) => b[1] - a[1],
    ),
    genres = genreDistribution(profile),
    distribution = timeDistribution(profile, days, now),
    strongest = scores[0]?.[0] ?? "No evidence yet",
    weakest = scores.at(-1)?.[0] ?? "No evidence yet",
    minutes = practiceMinutes(profile, days, now),
    highlight = completedRuntimes.length
      ? `You retained ${completedRuntimes.length} skill${completedRuntimes.length === 1 ? "" : "s"} in a later session.`
      : catalog.length
        ? `You demonstrated ${catalog.length} developing lesson${catalog.length === 1 ? "" : "s"}.`
        : "Your next completed practice block will begin this review.";
  return {
    period,
    minutes,
    activeDays: dayData.filter((day) => day.minutes || day.sessions).length,
    sessions: new Set(activities.map((activity) => activity.id.split("-")[0]))
      .size,
    retentionCompleted: completedRuntimes.length,
    masteredLessons: catalog.filter((item) => item.status === "mastered")
      .length,
    strongest,
    weakest,
    biggestImprovement: distribution[0]
      ? `${distribution[0][0]} received the most focused practice.`
      : "Complete a session to measure improvement.",
    mostPracticedGenre: genres[0]?.[0] ?? "No genre evidence yet",
    highlight,
    recommendation: `Give ${weakest} one short focused block, then continue ${strongest} through musical application.`,
  };
}

export function genreDistribution(profile: Profile) {
  const totals = new Map<string, number>();
  for (const lesson of allLessons) {
    const progress = profile.catalogProgress[lesson.id];
    if (!progress || progress.status === "not-started") continue;
    for (const genre of lesson.genres)
      totals.set(
        genre,
        (totals.get(genre) ?? 0) + (progress.status === "mastered" ? 2 : 1),
      );
  }
  return [...totals.entries()].sort((a, b) => b[1] - a[1]);
}

export function journeyPersonalRecords(profile: Profile) {
  const sessions = profile.sessions,
    attempts = Object.values(profile.lessonCoach.runtimes).flatMap(
      (runtime) => runtime.attempts,
    ),
    accuracies = [
      ...sessions.map((session) => session.accuracy),
      ...attempts.map((attempt) => attempt.metrics.accuracy ?? 0),
    ],
    response = [
      ...sessions.map((session) => session.avgMs),
      ...attempts.map((attempt) => attempt.metrics.responseMs ?? 0),
    ].filter(Boolean),
    tempos = [
      ...Object.values(profile.coach.tempoRecords),
      ...attempts.map((attempt) => attempt.metrics.tempo ?? 0),
    ].filter(Boolean),
    durations = attempts.map((attempt) => attempt.metrics.durationSeconds ?? 0),
    retention = attempts.filter(
      (attempt) => attempt.success && attempt.retention,
    ).length,
    monthDays = practiceDays(profile, 30).filter(
      (day) => day.minutes || day.sessions,
    ).length,
    longestSession = profile.coach.sessions.reduce(
      (best, session) =>
        Math.max(
          best,
          session.activities
            .filter((item) => item.completed)
            .reduce((sum, item) => sum + item.minutes, 0),
        ),
      0,
    );
  return [
    [
      "Fastest note recall",
      response.length ? `${(Math.min(...response) / 1000).toFixed(1)}s` : "—",
    ],
    ["Highest accuracy", `${Math.max(0, ...accuracies)}%`],
    ["Longest practice session", `${longestSession} min`],
    [
      "Best metronome tempo",
      tempos.length ? `${Math.max(...tempos)} BPM` : "—",
    ],
    ["Retention reviews", `${retention}`],
    ["Days practiced this month", `${monthDays}`],
    ["Longest independent performance", `${Math.max(0, ...durations)} sec`],
  ] as const;
}

export function skillTrees(profile: Profile) {
  return Object.entries(treeSpecs).map(([title, specs]) => ({
    title,
    nodes: specs.map((spec, index): SkillTreeNode => {
      const lesson = allLessons.find((item) => {
          const text =
            `${item.title} ${item.objective.statement}`.toLowerCase();
          return spec.terms.some((term) => text.includes(term));
        }),
        progress = lesson ? profile.catalogProgress[lesson.id] : undefined,
        prior = specs[index - 1],
        priorLesson = prior
          ? allLessons.find((item) => {
              const text =
                `${item.title} ${item.objective.statement}`.toLowerCase();
              return prior.terms.some((term) => text.includes(term));
            })
          : undefined,
        priorReady =
          !priorLesson ||
          ["strong", "mastered", "review-due"].includes(
            profile.catalogProgress[priorLesson.id]?.status ?? "",
          );
      const status: SkillTreeNode["status"] =
        progress?.status === "mastered"
          ? "mastered"
          : progress?.status === "review-due"
            ? "retention-due"
            : progress && progress.status !== "not-started"
              ? "in-progress"
              : priorReady
                ? "in-progress"
                : "locked";
      return { id: spec.id, title: spec.title, status, lessonId: lesson?.id };
    }),
  }));
}

export function practiceStory(profile: Profile) {
  const minutes = totalPracticeMinutes(profile),
    milestones = journeyMilestones(profile),
    retained = Object.values(profile.lessonCoach.runtimes).filter(
      (runtime) => runtime.retentionCompletedAt,
    ).length,
    first = milestones.at(-1),
    latest = milestones[0];
  if (!first)
    return "Your guitar story begins with the first skill you demonstrate independently and remember later.";
  return `Your journey began with “${first.title}.” You have invested ${minutes} focused minutes, completed ${retained} retention review${retained === 1 ? "" : "s"}, and most recently reached “${latest.title}.”`;
}

export function annualHeatmap(profile: Profile, now = Date.now()) {
  return practiceDays(profile, 365, now);
}

export function capstoneShowcase(profile: Profile) {
  return Object.entries(profile.capstonePlans)
    .filter(([, plan]) => plan.status === "complete")
    .map(([id, plan]) => ({
      id,
      completedAt: plan.startedAt,
      recordings: profile.coach.songs
        .flatMap((song) => song.recordings)
        .filter((recording) => recording.createdAt >= plan.startedAt),
      skills: allLessons
        .filter((lesson) => lesson.skills.includes("performance"))
        .flatMap((lesson) => lesson.skills),
    }));
}
