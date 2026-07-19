import { fretboard, isNatural, type Position, type Spelling } from "./music";
import { coachInitial, type CoachData } from "./coach";
import type { CatalogProgress, LessonBookmark, LessonNote } from "./catalog";
import { emptyLessonCoachData, type LessonCoachData } from "./lesson-coach";
export type Mode =
  "name" | "find" | "string" | "zone" | "hunt" | "octave" | "survival";
export type SkillDimension = {
  pitch: number;
  string: number;
  zone: number;
  mode: Mode;
  markers: boolean;
  accidental: boolean;
};
export type Mastery = {
  score: number;
  correct: number;
  wrong: number;
  streak: number;
  last: number;
  due: number;
  avgMs: number;
  sessions: number;
  lastSession: string;
  hints: number;
  markerFreeCorrect: number;
};
export type Question = {
  id: string;
  mode: Mode;
  position: Position;
  targetPitch: number;
  choices: number[];
  phase: "warmup" | "overdue" | "learn" | "retry" | "challenge";
  allPositions?: Position[];
};
export type Attempt = {
  questionId: string;
  key: string;
  correct: boolean;
  ms: number;
  hints: number;
  answerPitch: number;
  at: number;
};
export type SessionRecord = {
  id: string;
  mode: Mode;
  started: number;
  ended: number;
  attempts: Attempt[];
  accuracy: number;
  avgMs: number;
  bestStreak: number;
  xp: number;
  insight: string;
};
export type Achievement = { id: string; title: string; earnedAt: number };
export type Profile = {
  schema: 4;
  updatedAt: number;
  onboarded: boolean;
  diagnosed: boolean;
  diagnosticReport: string;
  name: string;
  notation: Spelling;
  dailyMinutes: number;
  naturalFirst: boolean;
  maxFret: 12 | 24;
  xp: number;
  streak: number;
  answered: number;
  correct: number;
  mastery: Record<string, Mastery>;
  sessions: SessionRecord[];
  achievements: Achievement[];
  theme: "dark" | "light" | "contrast";
  leftHanded: boolean;
  markers: boolean;
  reducedMotion: boolean;
  sound: boolean;
  haptics: boolean;
  largeText: boolean;
  lastPracticeDay: string;
  streakFreeze: number;
  coach: CoachData;
  catalogProgress: Record<string, CatalogProgress>;
  lessonBookmarks: LessonBookmark[];
  lessonNotes: LessonNote[];
  recentlyViewedLessons: string[];
  capstonePlans: Record<
    string,
    { startedAt: number; status: "planning" | "practicing" | "complete" }
  >;
  lessonCoach: LessonCoachData;
  journeyWidgets: string[];
};
export const initial: Profile = {
  schema: 4,
  updatedAt: 0,
  onboarded: false,
  diagnosed: false,
  diagnosticReport: "",
  name: "Explorer",
  notation: "sharps",
  dailyMinutes: 5,
  naturalFirst: true,
  maxFret: 12,
  xp: 0,
  streak: 0,
  answered: 0,
  correct: 0,
  mastery: {},
  sessions: [],
  achievements: [],
  theme: "dark",
  leftHanded: false,
  markers: true,
  reducedMotion: false,
  sound: false,
  haptics: false,
  largeText: false,
  lastPracticeDay: "",
  streakFreeze: 1,
  coach: coachInitial,
  catalogProgress: {},
  lessonBookmarks: [],
  lessonNotes: [],
  recentlyViewedLessons: [],
  capstonePlans: {},
  lessonCoach: emptyLessonCoachData(),
  journeyWidgets: [
    "identity",
    "summary",
    "recommendation",
    "goals",
    "records",
    "milestones",
  ],
};
export const zoneOf = (fret: number) => Math.floor(Math.max(0, fret - 1) / 4);
export const masteryKey = (p: Position, mode: Mode, markers = true) =>
  `pc${p.pitch}:s${p.string}:z${zoneOf(p.fret)}:${mode}:m${markers ? 1 : 0}`;
export function updateMastery(
  old: Mastery | undefined,
  correct: boolean,
  ms: number,
  hints = 0,
  sessionId = "session",
  markers = true,
): Mastery {
  const m = old ?? {
    score: 0,
    correct: 0,
    wrong: 0,
    streak: 0,
    last: 0,
    due: 0,
    avgMs: 0,
    sessions: 0,
    lastSession: "",
    hints: 0,
    markerFreeCorrect: 0,
  };
  const speed = Math.max(0, Math.min(1, (8000 - ms) / 6000));
  const stability = Math.min(m.streak, 4) / 4;
  const independence = Math.max(0, 1 - hints * 0.25);
  const quality = correct
    ? 0.4 + speed * 0.2 + stability * 0.15 + 0.15 + independence * 0.1
    : 0;
  const target = correct ? quality * 100 : Math.max(0, m.score - 22);
  const score = Math.round(m.score * 0.82 + target * 0.18);
  const streak = correct ? m.streak + 1 : 0;
  const day = Math.max(1, Math.round((score / 20 + streak) * 86400000));
  return {
    score,
    correct: m.correct + (correct ? 1 : 0),
    wrong: m.wrong + (correct ? 0 : 1),
    streak,
    last: Date.now(),
    due: Date.now() + (correct ? day : 90000),
    avgMs: m.avgMs ? Math.round(m.avgMs * 0.75 + ms * 0.25) : ms,
    sessions: m.sessions + (m.lastSession !== sessionId ? 1 : 0),
    lastSession: sessionId,
    hints: m.hints + hints,
    markerFreeCorrect: m.markerFreeCorrect + (correct && !markers ? 1 : 0),
  };
}
function seeded(seed: number) {
  return () =>
    ((seed = Math.imul(48271, seed) % 2147483647) & 2147483647) / 2147483647;
}
export type QuestionOptions = {
  mode?: Mode;
  count?: number;
  seed?: number;
  string?: number;
  zone?: number;
  diagnostic?: boolean;
  strings?: number[];
  fretFrom?: number;
  fretTo?: number;
  naturalOnly?: boolean;
};
export function makeQuestions(
  profile: Profile,
  countOrOptions: number | QuestionOptions = 10,
  legacyMode: Mode = "name",
  legacySeed = Date.now(),
): Question[] {
  const o =
    typeof countOrOptions === "number"
      ? { count: countOrOptions, mode: legacyMode, seed: legacySeed }
      : countOrOptions;
  const count = o.count ?? 10,
    mode = o.mode ?? "name",
    seed = o.seed ?? Date.now(),
    rand = seeded(Math.abs(seed) || 1);
  let pool = fretboard(profile.maxFret, profile.notation).filter(
    (p) =>
      (!(o.naturalOnly ?? profile.naturalFirst) || isNatural(p.pitch)) &&
      (!o.string || p.string === o.string) &&
      (!o.strings || o.strings.includes(p.string)) &&
      (!o.zone || zoneOf(p.fret) === o.zone - 1) &&
      (o.fretFrom === undefined || p.fret >= o.fretFrom) &&
      (o.fretTo === undefined || p.fret <= o.fretTo),
  );
  if (o.diagnostic)
    pool = fretboard(12, profile.notation).filter(
      (p, i) =>
        [0, 2, 5, 7, 10, 12].includes(p.fret) &&
        (o.fretTo === undefined || p.fret <= o.fretTo) &&
        (!(o.naturalOnly ?? profile.naturalFirst) || isNatural(p.pitch)) &&
        i % 2 === 0,
    );
  let ranked = pool
    .map((p) => {
      const m = profile.mastery[masteryKey(p, mode, profile.markers)];
      const overdue = m && m.due < Date.now() ? 45 : 0;
      const unseen = !m ? 30 : 0;
      const weak = 100 - (m?.score ?? 0);
      return { p, w: weak + overdue + unseen + rand() * 25 };
    })
    .sort((a, b) => b.w - a.w)
    .map((x) => x.p);
  if (mode === "string")
    ranked = [...pool].sort((a, b) =>
      seed % 2 ? a.fret - b.fret : b.fret - a.fret,
    );
  const phaseFor = (i: number): Question["phase"] => {
    const r = i / count;
    return r < 0.1
      ? "warmup"
      : r < 0.6
        ? "overdue"
        : r < 0.85
          ? "learn"
          : r < 0.95
            ? "overdue"
            : "challenge";
  };
  return Array.from({ length: count }, (_, i) => {
    const p = ranked[i % ranked.length];
    const choices = [
      p.pitch,
      (p.pitch + 1) % 12,
      (p.pitch + 11) % 12,
      (p.pitch + 5) % 12,
    ].sort(() => rand() - 0.5);
    return {
      id: `q-${seed}-${i}`,
      mode,
      position: p,
      targetPitch: p.pitch,
      choices,
      phase: o.diagnostic ? "challenge" : phaseFor(i),
      allPositions:
        mode === "hunt" ? pool.filter((x) => x.pitch === p.pitch) : undefined,
    };
  });
}
export function sessionInsight(attempts: Attempt[], profile: Profile) {
  if (!attempts.length) return "No answers recorded yet.";
  const misses = attempts.filter((a) => !a.correct);
  if (!misses.length)
    return `Perfect recall across ${new Set(attempts.map((a) => a.key.split(":")[1])).size} strings. Try marker-free practice next.`;
  const slow = [...attempts].sort((a, b) => b.ms - a.ms)[0];
  const key = misses[0]?.key ?? slow.key;
  const sm = /s(\d)/.exec(key)?.[1] ?? "?";
  return `String ${sm} produced the most useful review signal. Revisit its slow and missed positions next.`;
}
export function unlockedWorld(profile: Profile) {
  const records = Object.values(profile.mastery);
  const crossSession = records.filter(
    (m) => m.score >= 70 && m.sessions >= 2,
  ).length;
  return Math.min(10, 1 + Math.floor(crossSession / 8));
}
export function achievements(profile: Profile): Achievement[] {
  const earned = [...profile.achievements];
  const add = (id: string, title: string, ok: boolean) => {
    if (ok && !earned.some((a) => a.id === id))
      earned.push({ id, title, earnedAt: Date.now() });
  };
  add(
    "open",
    "Open String Expert",
    Object.values(profile.mastery).filter((m) => m.score >= 75).length >= 6,
  );
  add(
    "perfect25",
    "Perfect 25",
    profile.correct >= 25 && profile.correct === profile.answered,
  );
  add(
    "sub2",
    "Sub-Two-Second Recall",
    Object.values(profile.mastery).some(
      (m) => m.avgMs > 0 && m.avgMs < 2000 && m.correct >= 3,
    ),
  );
  add(
    "nomarker",
    "No-Marker Master",
    Object.values(profile.mastery).reduce(
      (a, m) => a + m.markerFreeCorrect,
      0,
    ) >= 20,
  );
  return earned;
}
export function label(score: number) {
  return score === 0
    ? "Unseen"
    : score < 25
      ? "Beginning"
      : score < 50
        ? "Learning"
        : score < 75
          ? "Familiar"
          : score < 90
            ? "Strong"
            : "Mastered";
}
