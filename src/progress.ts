import type { Profile } from "./engine";
import type { SkillId } from "./catalog";
import { allLessons } from "./catalog";
import { sectionReadiness } from "./songs";

export type ProgressSkill =
  | "fretboard"
  | "chords"
  | "rhythm"
  | "theory"
  | "ear"
  | "technique"
  | "songs"
  | "performance";

export type ProgressAction = {
  type: "fretboard" | "practice" | "song" | "lesson";
  title: string;
  detail: string;
};

const lessonSkills: Record<ProgressSkill, SkillId[]> = {
  fretboard: ["fretboard"],
  chords: ["chords", "triads", "arpeggios"],
  rhythm: ["rhythm"],
  theory: ["theory", "scales"],
  ear: ["ear"],
  technique: ["technique", "instrument"],
  songs: ["repertoire", "songwriting"],
  performance: ["performance", "improvisation"],
};

export function lessonCompletion(profile: Profile, skill: ProgressSkill) {
  const ids = new Set(
    allLessons
      .filter((lesson) =>
        lesson.skills.some((item) => lessonSkills[skill].includes(item)),
      )
      .map((lesson) => lesson.id),
  );
  const relevant = Object.values(profile.catalogProgress).filter((item) =>
    ids.has(item.lessonId),
  );
  if (!relevant.length) return 0;
  const weights: number[] = relevant.map((item) => {
    if (item.status === "mastered") return 100;
    if (item.status === "strong") return 85;
    if (item.status === "familiar") return 65;
    if (item.status === "practicing" || item.status === "review-due") return 45;
    return item.status === "introduced" ? 20 : 0;
  });
  return Math.round(
    weights.reduce((sum, value) => sum + value, 0) / weights.length,
  );
}

export function skillBreakdown(
  profile: Profile,
): Record<ProgressSkill, number> {
  const mastery = Object.values(profile.mastery);
  const fretboard = mastery.length
    ? Math.round(
        mastery.reduce((sum, item) => sum + item.score, 0) / mastery.length,
      )
    : 0;
  const coached = (skill: string) => {
    const activities = profile.coach.sessions.flatMap((session) =>
      session.activities.filter((activity) => activity.skill === skill),
    );
    return activities.length
      ? Math.round(
          (activities.filter((activity) => activity.completed).length /
            activities.length) *
            100,
        )
      : 0;
  };
  const theory = Object.values(profile.coach.theoryMastery);
  const songs = profile.coach.songs;
  const songScore = songs.length
    ? Math.round(
        songs.reduce((sum, song) => sum + song.completion, 0) / songs.length,
      )
    : 0;
  const performanceEvidence = songs
    .flatMap((song) => song.sections)
    .filter((section) => section.evidence?.fullPerformance).length;
  const sectionCount = songs.flatMap((song) => song.sections).length;
  return {
    fretboard,
    chords: Math.max(lessonCompletion(profile, "chords"), coached("chords")),
    rhythm: Math.max(lessonCompletion(profile, "rhythm"), coached("rhythm")),
    theory: Math.max(
      lessonCompletion(profile, "theory"),
      theory.length
        ? Math.round(theory.reduce((a, b) => a + b, 0) / theory.length)
        : 0,
    ),
    ear: Math.max(lessonCompletion(profile, "ear"), coached("ear")),
    technique: Math.max(
      lessonCompletion(profile, "technique"),
      coached("technique"),
    ),
    songs: Math.max(lessonCompletion(profile, "songs"), songScore),
    performance: Math.max(
      lessonCompletion(profile, "performance"),
      sectionCount ? Math.round((performanceEvidence / sectionCount) * 100) : 0,
    ),
  };
}

export function practiceMinutes(profile: Profile, days = 7, now = Date.now()) {
  return profile.coach.sessions
    .filter((session) => now - session.date < days * 86400000)
    .reduce(
      (sum, session) =>
        sum +
        session.activities
          .filter((activity) => activity.completed)
          .reduce((minutes, activity) => minutes + activity.minutes, 0),
      0,
    );
}

export function practiceDays(profile: Profile, days = 28, now = Date.now()) {
  return Array.from({ length: days }, (_, offset) => {
    const date = new Date(now - (days - 1 - offset) * 86400000);
    const key = date.toISOString().slice(0, 10);
    const minutes = profile.coach.sessions
      .filter(
        (session) => new Date(session.date).toISOString().slice(0, 10) === key,
      )
      .reduce(
        (sum, session) =>
          sum +
          session.activities
            .filter((activity) => activity.completed)
            .reduce((subtotal, activity) => subtotal + activity.minutes, 0),
        0,
      );
    const fretboardSessions = profile.sessions.filter(
      (session) => new Date(session.ended).toISOString().slice(0, 10) === key,
    ).length;
    return { key, minutes, sessions: fretboardSessions };
  });
}

export function nextProgressAction(
  profile: Profile,
  now = Date.now(),
): ProgressAction {
  const overdue = Object.entries(profile.mastery)
    .filter(([, item]) => item.due <= now)
    .sort((a, b) => a[1].score - b[1].score)[0];
  if (overdue)
    return {
      type: "fretboard",
      title: "Recover an overdue fretboard skill",
      detail: `${overdue[0]} is due and currently ${overdue[1].score}% reliable.`,
    };
  const difficultSong = profile.coach.songs.find((song) =>
    song.sections.some(
      (section) => section.difficult || section.status !== "ready",
    ),
  );
  if (difficultSong) {
    const section = difficultSong.sections.find(
      (item) => item.difficult || item.status !== "ready",
    )!;
    return {
      type: "song",
      title: `Repair ${difficultSong.title} · ${section.name}`,
      detail: `${sectionReadiness(section)}/5 readiness evidence collected.`,
    };
  }
  const dueLesson = Object.values(profile.catalogProgress).find(
    (item) =>
      item.status === "review-due" || (item.reviewDue ?? Infinity) <= now,
  );
  if (dueLesson)
    return {
      type: "lesson",
      title: "Refresh a fading lesson",
      detail:
        "A previously learned concept is due for a short retention check.",
    };
  return {
    type: "practice",
    title: "Build a balanced practice session",
    detail: "No urgent review is due, so reinforce your least-practiced skill.",
  };
}

export function weaknessInbox(profile: Profile, now = Date.now()) {
  const fretboard = Object.entries(profile.mastery)
    .map(([id, item]) => ({
      id,
      area: "Fretboard",
      title:
        item.due <= now ? "Review overdue position" : "Slow recall position",
      detail: `${item.score}% confidence · ${(item.avgMs / 1000).toFixed(1)}s response`,
      priority:
        (item.due <= now ? 100 : 0) + (100 - item.score) + item.avgMs / 1000,
    }))
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 3);
  const songs = profile.coach.songs.flatMap((song) =>
    song.sections
      .filter((section) => section.difficult || section.status !== "ready")
      .map((section) => ({
        id: `${song.id}:${section.id}`,
        area: "Song",
        title: `${song.title} · ${section.name}`,
        detail: `${sectionReadiness(section)}/5 evidence · ${section.bestCleanBpm || "no"} clean BPM`,
        priority: 80 - sectionReadiness(section) * 10,
      })),
  );
  return [...fretboard, ...songs]
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 6);
}

export function timeDistribution(
  profile: Profile,
  days = 30,
  now = Date.now(),
) {
  const result = new Map<string, number>();
  profile.coach.sessions
    .filter((session) => now - session.date < days * 86400000)
    .flatMap((session) =>
      session.activities.filter((activity) => activity.completed),
    )
    .forEach((activity) =>
      result.set(
        activity.skill,
        (result.get(activity.skill) ?? 0) + activity.minutes,
      ),
    );
  return [...result.entries()].sort((a, b) => b[1] - a[1]);
}

export function readinessScores(profile: Profile) {
  const mastery = Object.values(profile.mastery);
  const knowledge = mastery.length
    ? Math.round(
        mastery.reduce((sum, item) => sum + item.score, 0) / mastery.length,
      )
    : 0;
  const retention = mastery.length
    ? Math.round(
        (mastery.filter((item) => item.sessions >= 2).length / mastery.length) *
          100,
      )
    : 0;
  const tempo = Object.values(profile.coach.tempoRecords);
  const tempoScore = tempo.length
    ? Math.min(100, Math.round(tempo.reduce((a, b) => a + b, 0) / tempo.length))
    : 0;
  const consistency = Math.min(
    100,
    practiceDays(profile, 14).filter((day) => day.minutes || day.sessions)
      .length * 14,
  );
  const sections = profile.coach.songs.flatMap((song) => song.sections);
  const performance = sections.length
    ? Math.round(
        (sections.filter((section) => section.evidence?.fullPerformance)
          .length /
          sections.length) *
          100,
      )
    : 0;
  return { knowledge, retention, tempo: tempoScore, consistency, performance };
}

export function personalRecords(profile: Profile) {
  const accuracy = profile.sessions.map((session) => session.accuracy);
  const speed = profile.sessions
    .map((session) => session.avgMs)
    .filter(Boolean);
  const tempos = Object.values(profile.coach.tempoRecords);
  return [
    ["Best accuracy", `${Math.max(0, ...accuracy)}%`],
    [
      "Fastest clean recall",
      speed.length ? `${(Math.min(...speed) / 1000).toFixed(1)}s` : "—",
    ],
    ["Longest current streak", `${profile.streak} days`],
    ["Highest saved tempo", tempos.length ? `${Math.max(...tempos)} BPM` : "—"],
    ["Most practice in 7 days", `${practiceMinutes(profile, 7)} min`],
  ] as const;
}

export function milestoneTimeline(profile: Profile) {
  const lessons = Object.values(profile.catalogProgress)
    .filter((item) => item.status === "mastered" || item.assessmentPassed)
    .map((item) => ({
      at: item.lastDemonstratedAt ?? 0,
      title: "Lesson mastered",
      detail: item.lessonId,
    }));
  const recordings = profile.coach.songs.flatMap((song) =>
    song.recordings.map((recording) => ({
      at: recording.createdAt,
      title: "Recording saved",
      detail: `${song.title} · ${recording.name}`,
    })),
  );
  const achievements = profile.achievements.map((item) => ({
    at: item.earnedAt,
    title: item.title,
    detail: "Achievement unlocked",
  }));
  return [...lessons, ...recordings, ...achievements]
    .filter((item) => item.at)
    .sort((a, b) => b.at - a.at)
    .slice(0, 12);
}

export function adaptivePracticeMix(profile: Profile) {
  const scores = skillBreakdown(profile);
  const weakest =
    (Object.entries(scores) as [ProgressSkill, number][]).sort(
      (a, b) => a[1] - b[1],
    )[0]?.[0] ?? "fretboard";
  return [
    { label: "Current goal", percent: 40 },
    { label: `Weakest skill · ${weakest}`, percent: 30 },
    { label: "Song work", percent: 20 },
    { label: "Retention review", percent: 10 },
  ];
}
