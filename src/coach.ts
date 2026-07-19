import type { SongPracticeBlock, SongProject, SongSetlist } from "./songs";
import { notificationDefaults, type NotificationSettings } from "./reminders";

export type Experience =
  | "complete-beginner"
  | "beginner"
  | "early-intermediate"
  | "intermediate"
  | "advanced";
export type Instrument = "acoustic" | "electric" | "both";
export type CoachSkill =
  | "warmup"
  | "fretboard"
  | "technique"
  | "scales"
  | "chords"
  | "rhythm"
  | "ear"
  | "improvisation"
  | "song"
  | "review";
export type GuitarProfile = {
  version: 1;
  complete: boolean;
  experience: Experience;
  goals: string[];
  styles: string[];
  instrument: Instrument;
  strings: number;
  tuning: string;
  handedness: "right" | "left";
  selfAssessment: Record<string, boolean>;
};
export type LearningGoal = {
  id: string;
  title: string;
  target: number;
  progress: number;
  unit: string;
  deadline: string;
  notes: string;
  complete: boolean;
  createdAt: number;
};
export type JournalEntry = {
  id: string;
  date: number;
  practiced: string[];
  improved: string;
  difficult: string;
  next: string;
  mood: "low" | "steady" | "great";
  energy: 1 | 2 | 3 | 4 | 5;
  fatigue: 1 | 2 | 3 | 4 | 5;
  confidence: 1 | 2 | 3 | 4 | 5;
};
export type CoachActivity = {
  id: string;
  skill: CoachSkill;
  title: string;
  minutes: number;
  instruction: string;
  success: string;
  completed: boolean;
};
export type CoachSession = {
  id: string;
  date: number;
  minutes: number;
  focus: string;
  activities: CoachActivity[];
  completed: boolean;
  reflection?: {
    easy: string;
    difficult: string;
    review: string;
    clean: boolean;
    inTime: boolean;
  };
};
export type WeeklyReview = {
  week: string;
  minutes: number;
  sessions: number;
  strongest: string;
  weakest: string;
  conclusion: string;
};
export type CoachData = {
  version: 1;
  profile: GuitarProfile;
  goals: LearningGoal[];
  journal: JournalEntry[];
  sessions: CoachSession[];
  theoryMastery: Record<string, number>;
  tempoRecords: Record<string, number>;
  metronomeSettings: {
    bpm: number;
    signature: "4/4" | "3/4" | "6/8" | "2/4" | "12/8";
    subdivision: 1 | 2 | 3 | 4;
    volume: number;
    patternId: string;
  };
  audioSettings: {
    confidenceThreshold: number;
    centsTolerance: number;
    stableDurationMs: number;
    favoriteTunings: string[];
    customTuning: number[];
  };
  improvisation: {
    completedConstraints: number;
    minutes: number;
    favoriteProgressions: string[];
  };
  songs: SongProject[];
  setlists: SongSetlist[];
  songPracticeQueue: {
    songId: string;
    songTitle: string;
    blocks: SongPracticeBlock[];
    createdAt: number;
  } | null;
  notifications: NotificationSettings;
};
export const coachInitial: CoachData = {
  version: 1,
  profile: {
    version: 1,
    complete: false,
    experience: "beginner",
    goals: ["Learn the fretboard"],
    styles: ["Rock"],
    instrument: "both",
    strings: 6,
    tuning: "Standard",
    handedness: "right",
    selfAssessment: {},
  },
  goals: [],
  journal: [],
  sessions: [],
  theoryMastery: {},
  tempoRecords: {},
  metronomeSettings: {
    bpm: 70,
    signature: "4/4",
    subdivision: 1,
    volume: 0.55,
    patternId: "quarters-4",
  },
  audioSettings: {
    confidenceThreshold: 0.82,
    centsTolerance: 35,
    stableDurationMs: 250,
    favoriteTunings: ["Standard"],
    customTuning: [40, 45, 50, 55, 59, 64],
  },
  improvisation: {
    completedConstraints: 0,
    minutes: 0,
    favoriteProgressions: [],
  },
  songs: [],
  setlists: [],
  songPracticeQueue: null,
  notifications: notificationDefaults,
};
const templates: Record<CoachSkill, [string, string, string]> = {
  warmup: [
    "Gentle warm-up",
    "Play 1–2–3–4 slowly on each string. Stop if anything hurts.",
    "Relaxed hands and six clean strings",
  ],
  fretboard: [
    "Fretboard recall",
    "Complete an adaptive note-recall round.",
    "Name notes without guessing",
  ],
  technique: [
    "Clean movement",
    "Alternate-pick slowly while keeping unused strings quiet.",
    "Even volume with no tension",
  ],
  scales: [
    "Scale application",
    "Play a familiar scale slowly and say each root aloud.",
    "Resolve cleanly to the root",
  ],
  chords: [
    "Chord changes",
    "Loop two familiar chords with minimal finger lift.",
    "Eight clean changes without stopping",
  ],
  rhythm: [
    "Time and groove",
    "Mute the strings and strum steady eighth notes.",
    "Stay aligned with every pulse",
  ],
  ear: [
    "Listen first",
    "Play two notes and decide which is higher before looking.",
    "Five deliberate comparisons",
  ],
  improvisation: [
    "Three-note phrase",
    "Create a phrase with only three notes and one beat of silence.",
    "Repeat it once with one change",
  ],
  song: [
    "Song section",
    "Loop the hardest short section of your current song.",
    "Three clean repetitions",
  ],
  review: [
    "Reflect and reset",
    "Write one win and one specific next step.",
    "A useful note for tomorrow",
  ],
};
export type StartingPath = {
  title: string;
  focus: CoachSkill;
  summary: string;
  recommendation: string;
  progression: string;
  rhythm: string;
  songSuggestion: string;
  techniqueAdvice: string;
};

export function goalSkill(profile: GuitarProfile): CoachSkill {
  const goals = profile.goals.join(" ").toLowerCase();
  if (/ear/.test(goals)) return "ear";
  if (/lead|improvis/.test(goals)) return "improvisation";
  if (/rhythm/.test(goals)) return "rhythm";
  if (/song|worship/.test(goals)) return "song";
  if (/theory/.test(goals)) return "scales";
  return "fretboard";
}

export function diagnosticPlan(profile: GuitarProfile) {
  const plans: Record<
    Experience,
    { count: number; fretTo: number; markerRatio: number; label: string }
  > = {
    "complete-beginner": {
      count: 6,
      fretTo: 5,
      markerRatio: 1,
      label: "gentle landmark check",
    },
    beginner: {
      count: 8,
      fretTo: 7,
      markerRatio: 0.75,
      label: "foundations check",
    },
    "early-intermediate": {
      count: 10,
      fretTo: 9,
      markerRatio: 0.5,
      label: "mixed recall check",
    },
    intermediate: {
      count: 12,
      fretTo: 12,
      markerRatio: 0.5,
      label: "full-fretboard check",
    },
    advanced: {
      count: 16,
      fretTo: 12,
      markerRatio: 0.25,
      label: "fast marker-free challenge",
    },
  };
  return plans[profile.experience];
}

export function startingPath(profile: GuitarProfile): StartingPath {
  const focus = goalSkill(profile);
  const style = profile.styles[0] ?? "Rock";
  const styleGuide: Record<string, [string, string, string]> = {
    Worship: [
      "1–5–6m–4",
      "steady eighth-note lift",
      "a verse-to-chorus worship arrangement",
    ],
    Rock: ["1–♭7–4", "driving eighth notes", "a riff-based rock song"],
    Blues: ["12-bar I–IV–V", "swung eighth notes", "a 12-bar blues"],
    Pop: ["1–5–6m–4", "even pop backbeat", "a four-chord pop song"],
    Gospel: ["1–4–2m–5", "syncopated gospel pocket", "a gospel turnaround"],
    "R&B": ["2m–5–1", "laid-back sixteenths", "an R&B groove"],
    Jazz: ["2m–5–1", "swing quarter-note pulse", "a jazz standard section"],
    Country: ["1–4–5", "train-beat eighth notes", "a three-chord country song"],
    Acoustic: [
      "1–5–6m–4",
      "alternating bass and strum",
      "an acoustic song section",
    ],
  };
  const [progression, rhythm, songSuggestion] =
    styleGuide[style] ?? styleGuide.Rock;
  const techniqueAdvice =
    profile.instrument === "acoustic"
      ? "Use relaxed fretting pressure and even pick or fingerstyle volume."
      : profile.instrument === "electric"
        ? "Use light fretting pressure, alternate picking, and deliberate string muting."
        : "Build clean fretting first, then compare acoustic dynamics with electric muting.";
  const titles: Record<CoachSkill, string> = {
    warmup: "Build a relaxed foundation",
    fretboard: "Map the fretboard",
    technique: "Clean up your technique",
    scales: "Connect theory to the neck",
    chords: "Strengthen chord fluency",
    rhythm: "Lock in time and groove",
    ear: "Train your ear first",
    improvisation: "Build lead-guitar vocabulary",
    song: "Learn through complete songs",
    review: "Review and consolidate",
  };
  return {
    title: titles[focus],
    focus,
    summary: `${profile.experience.replaceAll("-", " ")} · ${style} · ${profile.instrument}`,
    recommendation: `Start with ${titles[focus].toLowerCase()}, using a ${rhythm}.`,
    progression,
    rhythm,
    songSuggestion,
    techniqueAdvice,
  };
}

export function makeDailyCoach(
  minutes: number,
  profile: GuitarProfile,
  seed = new Date().getDate(),
  focus = "balanced",
): CoachSession {
  const focusSkill = goalSkill(profile),
    assessed = profile.selfAssessment;
  const skipIntro = (skill: CoachSkill) =>
    (skill === "chords" && assessed["Play open chords"]) ||
    (skill === "scales" && assessed["Play scales"]) ||
    (skill === "rhythm" && assessed["Use a metronome"]);
  const nextAfterIntro: Partial<Record<CoachSkill, CoachSkill>> = {
    chords: "song",
    scales: "improvisation",
    rhythm: "improvisation",
  };
  const advance = (skill: CoachSkill) =>
    skipIntro(skill) ? (nextAfterIntro[skill] ?? skill) : skill;
  const baseOrder: CoachSkill[] = [
    "warmup",
    "fretboard",
    profile.goals.some((g) => /rhythm/i.test(g)) ? "rhythm" : "technique",
    profile.goals.some((g) => /song|worship/i.test(g)) ? "song" : "scales",
    profile.goals.some((g) => /ear/i.test(g)) ? "ear" : "chords",
    profile.goals.some((g) => /lead|improv/i.test(g))
      ? "improvisation"
      : "rhythm",
    "review",
  ];
  const requested: Partial<Record<string, CoachSkill>> = {
    fretboard: "fretboard",
    rhythm: "rhythm",
    chords: "chords",
    lead: "improvisation",
    song: "song",
    performance: "song",
    ear: "ear",
    technique: "technique",
    theory: "scales",
  };
  const requestedSkill = requested[focus];
  const order: CoachSkill[] = requestedSkill
    ? [
        "warmup",
        requestedSkill,
        ...baseOrder.filter(
          (skill) =>
            skill !== requestedSkill &&
            skill !== "warmup" &&
            skill !== "review",
        ),
        "review",
      ]
    : baseOrder;
  const unique = [...new Set(order.map(advance))];
  const chosen =
    minutes <= 5
      ? ([
          "warmup",
          requestedSkill ?? advance(focusSkill),
          "review",
        ] as CoachSkill[])
      : minutes <= 10
        ? unique.slice(0, 4).concat("review")
        : unique;
  const weights: number[] = chosen.map((s) =>
      s === "warmup" || s === "review" ? 1 : 2,
    ),
    total = weights.reduce((a, b) => a + b, 0);
  let allocated = 0;
  const activities = chosen.map((skill, i) => {
    const remaining = minutes - allocated;
    const value =
      i === chosen.length - 1
        ? remaining
        : Math.max(1, Math.round((minutes * weights[i]) / total));
    allocated += value;
    const t = [...templates[skill]] as [string, string, string];
    const path = startingPath(profile);
    if (skill === "technique") t[1] = path.techniqueAdvice;
    if (skill === "rhythm")
      t[1] = `Practice ${path.rhythm} over ${path.progression}. ${t[1]}`;
    if (skill === "song")
      t[1] = `Choose ${path.songSuggestion} and loop its hardest short section.`;
    return {
      id: `${seed}-${i}-${skill}`,
      skill,
      title: t[0],
      minutes: value,
      instruction: t[1],
      success: t[2],
      completed: false,
    };
  });
  return {
    id: `coach-${Date.now()}`,
    date: Date.now(),
    minutes,
    focus,
    activities,
    completed: false,
  };
}

export function repairActivities(
  source: CoachActivity,
  now = Date.now(),
): CoachActivity[] {
  const repairMinutes = Math.min(1, source.minutes),
    repair: CoachActivity = {
      ...source,
      id: `${source.id}-repair-${now}`,
      title: `Repair: ${source.title}`,
      minutes: repairMinutes,
      instruction: `Reduce the tempo or difficulty. Isolate the smallest failing movement and complete three controlled repetitions. Original target: ${source.success}`,
      success:
        "Three controlled repetitions without repeating the original mistake.",
      completed: false,
    };
  if (source.minutes <= repairMinutes) return [repair];
  return [
    repair,
    {
      ...source,
      id: `${source.id}-retry-${now}`,
      title: `Retry: ${source.title}`,
      minutes: source.minutes - repairMinutes,
      completed: false,
    },
  ];
}
export function weeklyReview(data: CoachData, now = Date.now()): WeeklyReview {
  const recent = data.sessions.filter((s) => now - s.date < 7 * 86400000),
    minutes = recent.reduce(
      (a, s) =>
        a +
        s.activities
          .filter((x) => x.completed)
          .reduce((n, x) => n + x.minutes, 0),
      0,
    ),
    counts = new Map<string, number>();
  recent
    .flatMap((s) => s.activities.filter((a) => a.completed))
    .forEach((a) => counts.set(a.skill, (counts.get(a.skill) ?? 0) + 1));
  const ranked = [...counts].sort((a, b) => b[1] - a[1]);
  const strongest = ranked[0]?.[0] ?? "Start your first coached session",
    weakest = ranked.at(-1)?.[0] ?? "No weak area yet";
  return {
    week: new Date(now).toISOString().slice(0, 10),
    minutes,
    sessions: recent.filter((s) => s.completed).length,
    strongest,
    weakest,
    conclusion: recent.length
      ? `You invested ${minutes} focused minutes. Keep ${strongest} steady and give ${weakest} one extra short block next week.`
      : "Complete one short session to generate a useful weekly pattern.",
  };
}
