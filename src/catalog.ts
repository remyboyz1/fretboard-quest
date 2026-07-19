import type { Mode } from "./engine";
import { meetGuitarPhase2Module, phase2Courses } from "./catalog-phase2";
import { phase3Courses } from "./catalog-phase3";
import { phase4Courses } from "./catalog-phase4";

export type SkillLevelId =
  | "complete-beginner"
  | "beginner"
  | "advanced-beginner"
  | "early-intermediate"
  | "intermediate"
  | "upper-intermediate"
  | "advanced";
export type SkillId =
  | "instrument"
  | "technique"
  | "rhythm"
  | "chords"
  | "fretboard"
  | "scales"
  | "theory"
  | "ear"
  | "triads"
  | "arpeggios"
  | "improvisation"
  | "repertoire"
  | "songwriting"
  | "performance";
export type MasteryStatus =
  | "not-started"
  | "introduced"
  | "practicing"
  | "familiar"
  | "strong"
  | "mastered"
  | "review-due";
export type LessonSection = {
  kind: "explanation" | "demonstration" | "mistakes";
  title: string;
  content: string;
};
export type LearningObjective = {
  id: string;
  statement: string;
  skill: SkillId;
};
export type Exercise = {
  id: string;
  title: string;
  type: "guided" | "play" | "recall";
  instruction: string;
  mode?: Mode;
};
export type Assessment = {
  id: string;
  type: "knowledge" | "fretboard" | "playing" | "ear" | "musical";
  prompt: string;
  retryLessonIds: string[];
};
export type Prerequisite = {
  lessonId: string;
  reason: string;
  optional?: boolean;
};
export type MasteryRequirement = {
  metric: "accuracy" | "tempo" | "cleanliness" | "recall" | "timing";
  target: number;
  unit: "percent" | "bpm" | "sessions" | "self-check";
};
export type PracticeAssignment = {
  instruction: string;
  minutes: number;
  application: string;
};
export type Lesson = {
  id: string;
  title: string;
  level: SkillLevelId;
  duration: number;
  objective: LearningObjective;
  whyItMatters: string;
  prerequisites: Prerequisite[];
  sections: LessonSection[];
  exercises: Exercise[];
  application: PracticeAssignment;
  commonMistakes: string[];
  completionCheck: string;
  mastery: MasteryRequirement[];
  nextLessonId?: string;
  skills: SkillId[];
  genres: string[];
  goals: string[];
  equipment: string[];
  microphone: "none" | "optional" | "required";
};
export type Module = { id: string; title: string; lessons: Lesson[] };
export type Course = {
  id: string;
  title: string;
  level: SkillLevelId;
  description: string;
  modules: Module[];
  assessment: Assessment;
};
export type SkillLevel = {
  id: SkillLevelId;
  order: number;
  title: string;
  requiredSkills: SkillId[];
  recommendedSkills: SkillId[];
  completionRequirement: string;
};
export type LearningPath = {
  id: string;
  title: string;
  goal: string;
  courseIds: string[];
};
export type CatalogProgress = {
  lessonId: string;
  status: MasteryStatus;
  viewed: boolean;
  guidedCompleted: boolean;
  practiceCompleted: boolean;
  recallPassed: boolean;
  applicationCompleted: boolean;
  assessmentPassed: boolean;
  successfulSessions: number;
  bestTempo?: number;
  bestAccuracy?: number;
  confidence?: 1 | 2 | 3 | 4 | 5;
  reviewDue?: number;
  lastDemonstratedAt?: number;
};
export type LessonBookmark = { lessonId: string; createdAt: number };
export type LessonNote = { lessonId: string; text: string; updatedAt: number };
export type SkillDependency = {
  skill: SkillId;
  requires: SkillId[];
  reason: string;
};
export type RecommendedNextLesson = {
  lessonId: string;
  category:
    | "continue"
    | "weak-foundation"
    | "review"
    | "application"
    | "challenge"
    | "goal"
    | "song"
    | "short";
  reason: string;
};

export const skillLevels: SkillLevel[] = [
  ["complete-beginner", "Level 0 · Complete Beginner"],
  ["beginner", "Level 1 · Beginner"],
  ["advanced-beginner", "Level 2 · Advanced Beginner"],
  ["early-intermediate", "Level 3 · Early Intermediate"],
  ["intermediate", "Level 4 · Intermediate"],
  ["upper-intermediate", "Level 5 · Upper Intermediate"],
  ["advanced", "Level 6 · Advanced"],
].map(([id, title], order) => ({
  id: id as SkillLevelId,
  order,
  title,
  requiredSkills: order ? ["technique", "rhythm"] : [],
  recommendedSkills: ["fretboard", "ear"],
  completionRequirement:
    "Pass the level checkpoint and demonstrate its core skills in separate sessions.",
}));

export const skillDependencies: SkillDependency[] = [
  {
    skill: "triads",
    requires: ["theory", "fretboard"],
    reason: "Triads require root, third, fifth, and note-location knowledge.",
  },
  {
    skill: "arpeggios",
    requires: ["triads", "technique"],
    reason: "Arpeggios apply chord construction across playable shapes.",
  },
  {
    skill: "improvisation",
    requires: ["rhythm", "scales"],
    reason: "Phrasing needs both pitch vocabulary and time control.",
  },
  {
    skill: "songwriting",
    requires: ["chords", "rhythm", "theory"],
    reason: "Songs combine harmony, form, and rhythmic motion.",
  },
  {
    skill: "performance",
    requires: ["repertoire", "rhythm"],
    reason: "Performance builds on complete material played in time.",
  },
];

const lesson = (data: Lesson): Lesson => data;
const coreCourses: Course[] = [
  {
    id: "foundations.meet-the-guitar",
    title: "Meet the Guitar",
    level: "complete-beginner",
    description:
      "Build safe, confident orientation before learning chords or songs.",
    modules: [
      {
        id: "foundations.orientation",
        title: "Instrument orientation",
        lessons: [
          lesson({
            id: "foundations.orientation.string-numbering",
            title: "String names and numbering",
            level: "complete-beginner",
            duration: 6,
            objective: {
              id: "obj.open-strings",
              statement:
                "Name and number all six open strings in both directions.",
              skill: "instrument",
            },
            whyItMatters:
              "String numbers are the map used by tuners, chord diagrams, and teachers. Knowing them removes guesswork from every later exercise.",
            prerequisites: [],
            sections: [
              {
                kind: "explanation",
                title: "The map",
                content:
                  "String 1 is the thinnest, highest-sounding E. String 6 is the thickest, lowest-sounding E. From 6 to 1 the names are E–A–D–G–B–E.",
              },
              {
                kind: "demonstration",
                title: "Touch and say",
                content:
                  "Touch each string from 6 to 1 while saying its number and name aloud.",
              },
              {
                kind: "mistakes",
                title: "Common mix-up",
                content:
                  "Physical height is not the numbering rule: the thinnest string is always string 1.",
              },
            ],
            exercises: [
              {
                id: "ex.open-strings.guided",
                title: "Guided string walk",
                type: "guided",
                instruction:
                  "Touch strings 6 through 1 and say E, A, D, G, B, E.",
              },
              {
                id: "ex.open-strings.play",
                title: "Hear the strings",
                type: "play",
                instruction: "Pick each open string once with an even sound.",
              },
              {
                id: "ex.open-strings.recall",
                title: "Open-string recall",
                type: "recall",
                instruction:
                  "Without looking at the list, name a randomly chosen string.",
                mode: "string",
              },
            ],
            application: {
              instruction:
                "Create a six-note open-string phrase and say each string number as you play.",
              minutes: 2,
              application: "Original open-string phrase",
            },
            commonMistakes: [
              "Reversing strings 1 and 6",
              "Skipping the B string",
            ],
            completionCheck:
              "Can you name any open string within three seconds?",
            mastery: [{ metric: "recall", target: 3, unit: "sessions" }],
            nextLessonId: "foundations.fretboard.half-steps",
            skills: ["instrument", "fretboard"],
            genres: [],
            goals: ["start guitar"],
            equipment: ["guitar"],
            microphone: "none",
          }),
          lesson({
            id: "foundations.fretboard.half-steps",
            title: "Frets, half steps, and pitch",
            level: "complete-beginner",
            duration: 8,
            objective: {
              id: "obj.half-step",
              statement:
                "Explain and demonstrate how moving one or two frets changes pitch.",
              skill: "theory",
            },
            whyItMatters:
              "Every scale, chord, and melody is built from distances. The fretboard makes those distances visible and playable.",
            prerequisites: [
              {
                lessonId: "foundations.orientation.string-numbering",
                reason:
                  "You need to keep one string constant while comparing frets.",
              },
            ],
            sections: [
              {
                kind: "explanation",
                title: "One fret at a time",
                content:
                  "Moving one fret toward the guitar body raises pitch by one half step. Two frets make a whole step.",
              },
              {
                kind: "demonstration",
                title: "Hear the rise",
                content:
                  "Play one string open, then at frets 1 and 2. Listen for two equal upward steps.",
              },
              {
                kind: "mistakes",
                title: "Keep the comparison fair",
                content:
                  "Stay on one string; changing strings changes both pitch and position.",
              },
            ],
            exercises: [
              {
                id: "ex.half-step.guided",
                title: "0–1–2 walk",
                type: "guided",
                instruction:
                  "Play open, fret 1, and fret 2 slowly on string 6.",
              },
              {
                id: "ex.half-step.play",
                title: "Whole-step pairs",
                type: "play",
                instruction: "Play fret pairs 1–3, 3–5, and 5–7.",
              },
              {
                id: "ex.half-step.recall",
                title: "Distance recall",
                type: "recall",
                instruction:
                  "Answer whether shown fret pairs are half or whole steps.",
                mode: "name",
              },
            ],
            application: {
              instruction:
                "Make a four-note melody using only frets 0, 1, and 2 on one string.",
              minutes: 3,
              application: "Original one-string melody",
            },
            commonMistakes: [
              "Counting the starting fret as a step",
              "Moving across strings",
            ],
            completionCheck:
              "Can you demonstrate a half step and a whole step without prompting?",
            mastery: [{ metric: "accuracy", target: 80, unit: "percent" }],
            nextLessonId: "fretboard.naturals.bc-ef",
            skills: ["fretboard", "theory"],
            genres: [],
            goals: ["understand the fretboard"],
            equipment: ["guitar"],
            microphone: "none",
          }),
        ],
      },
      meetGuitarPhase2Module,
    ],
    assessment: {
      id: "assess.orientation",
      type: "playing",
      prompt:
        "Name all open strings, then demonstrate a half step and whole step.",
      retryLessonIds: [
        "foundations.orientation.string-numbering",
        "foundations.fretboard.half-steps",
      ],
    },
  },
  {
    id: "fretboard.natural-note-foundations",
    title: "Natural-Note Foundations",
    level: "beginner",
    description:
      "Use the musical alphabet and octave landmarks to navigate the neck.",
    modules: [
      {
        id: "fretboard.natural-patterns",
        title: "Natural-note patterns",
        lessons: [
          lesson({
            id: "fretboard.naturals.bc-ef",
            title: "The B–C and E–F landmarks",
            level: "beginner",
            duration: 7,
            objective: {
              id: "obj.bc-ef",
              statement:
                "Locate and recall the natural-note pairs separated by one fret.",
              skill: "fretboard",
            },
            whyItMatters:
              "B–C and E–F are the two natural-note pairs without a fret between them. They anchor the entire natural-note map.",
            prerequisites: [
              {
                lessonId: "foundations.fretboard.half-steps",
                reason: "These pairs are practical examples of half steps.",
              },
            ],
            sections: [
              {
                kind: "explanation",
                title: "The exceptions that organize the neck",
                content:
                  "Most neighboring natural letters are two frets apart. B–C and E–F are one fret apart.",
              },
              {
                kind: "demonstration",
                title: "Find the pairs",
                content:
                  "On each string, locate an E and play the adjacent F; repeat with B and C.",
              },
              {
                kind: "mistakes",
                title: "Do not invent E sharp",
                content:
                  "In this beginner map, move directly from E to F and B to C.",
              },
            ],
            exercises: [
              {
                id: "ex.bc-ef.guided",
                title: "Pair walk",
                type: "guided",
                instruction: "Find one E–F and one B–C pair on three strings.",
              },
              {
                id: "ex.bc-ef.play",
                title: "Ascending pairs",
                type: "play",
                instruction: "Play each pair cleanly and say both note names.",
              },
              {
                id: "ex.bc-ef.recall",
                title: "Natural-note challenge",
                type: "recall",
                instruction: "Name natural notes in frets 0–4.",
                mode: "name",
              },
            ],
            application: {
              instruction:
                "Create a phrase that uses both an E–F and B–C movement.",
              minutes: 3,
              application: "Two-landmark phrase",
            },
            commonMistakes: [
              "Leaving two frets between B and C",
              "Confusing fret count with finger number",
            ],
            completionCheck:
              "Can you find both landmark pairs on a named string?",
            mastery: [
              { metric: "accuracy", target: 85, unit: "percent" },
              { metric: "recall", target: 2, unit: "sessions" },
            ],
            nextLessonId: "fretboard.octaves.fret-12",
            skills: ["fretboard", "theory"],
            genres: [],
            goals: ["fretboard mastery"],
            equipment: ["guitar"],
            microphone: "none",
          }),
          lesson({
            id: "fretboard.octaves.fret-12",
            title: "Fret 12 and octave shapes",
            level: "beginner",
            duration: 10,
            objective: {
              id: "obj.octaves",
              statement:
                "Find octave equivalents using fret 12 and common cross-string shapes.",
              skill: "fretboard",
            },
            whyItMatters:
              "Octaves shrink a large fretboard into repeating landmarks. They help you transfer notes, riffs, and chord tones to new registers.",
            prerequisites: [
              {
                lessonId: "fretboard.naturals.bc-ef",
                reason:
                  "Natural-note landmarks make octave verification meaningful.",
              },
            ],
            sections: [
              {
                kind: "explanation",
                title: "The repeating string",
                content:
                  "Fret 12 repeats the open-string note one octave higher. Cross-string octave shapes let you find the same note elsewhere.",
              },
              {
                kind: "demonstration",
                title: "Compare the sound",
                content:
                  "Play string 6 open and at fret 12, then compare their shared E identity.",
              },
              {
                kind: "mistakes",
                title: "Account for the B string",
                content:
                  "Shapes crossing the B string shift by one fret because standard tuning changes there.",
              },
            ],
            exercises: [
              {
                id: "ex.octave.guided",
                title: "Open-to-12",
                type: "guided",
                instruction:
                  "Play every open string followed by its fret-12 octave.",
              },
              {
                id: "ex.octave.play",
                title: "Shape transfer",
                type: "play",
                instruction: "Move one octave shape through three root notes.",
              },
              {
                id: "ex.octave.recall",
                title: "Octave Explorer",
                type: "recall",
                instruction: "Find the octave partner for each target.",
                mode: "octave",
              },
            ],
            application: {
              instruction:
                "Play a short phrase, then move its key notes to a higher octave.",
              minutes: 4,
              application: "Octave-displaced phrase",
            },
            commonMistakes: [
              "Using the unshifted shape across the B string",
              "Matching position without listening",
            ],
            completionCheck:
              "Can you find two octave locations for a note without a diagram?",
            mastery: [
              { metric: "accuracy", target: 85, unit: "percent" },
              { metric: "recall", target: 3, unit: "sessions" },
            ],
            skills: ["fretboard", "theory"],
            genres: ["Rock", "Worship"],
            goals: ["fretboard mastery", "lead guitar"],
            equipment: ["guitar"],
            microphone: "none",
          }),
        ],
      },
    ],
    assessment: {
      id: "assess.natural-notes",
      type: "fretboard",
      prompt:
        "Name natural notes and find their octave partners at 85% accuracy.",
      retryLessonIds: ["fretboard.naturals.bc-ef", "fretboard.octaves.fret-12"],
    },
  },
];

export const courses: Course[] = [
  ...coreCourses,
  ...phase2Courses,
  ...phase3Courses,
  ...phase4Courses,
];

export const learningPaths: LearningPath[] = [
  {
    id: "path.first-steps",
    title: "First Steps",
    goal: "start guitar",
    courseIds: [
      "foundations.meet-the-guitar",
      "fretboard.natural-note-foundations",
    ],
  },
  {
    id: "path.fretboard",
    title: "Fretboard Mastery",
    goal: "fretboard mastery",
    courseIds: ["fretboard.natural-note-foundations"],
  },
  ...[
    [
      "worship",
      "Worship Guitar",
      "worship guitar",
      ["worship", "ambient", "6/8"],
    ],
    ["blues", "Blues Guitar", "blues guitar", ["blues", "bend", "shuffle"]],
    ["rock", "Rock Guitar", "rock guitar", ["rock", "power chord", "riff"]],
    [
      "acoustic",
      "Acoustic Guitar",
      "acoustic guitar",
      ["acoustic", "fingerstyle", "strum"],
    ],
    [
      "gospel-rnb",
      "Gospel and R&B",
      "gospel and r&b",
      ["gospel", "r&b", "neo-soul", "groove"],
    ],
    ["funk", "Funk Guitar", "funk guitar", ["funk", "muting", "sixteenth"]],
    [
      "jazz",
      "Jazz Foundations",
      "jazz guitar",
      ["jazz", "seventh", "voice leading"],
    ],
    [
      "fretboard-complete",
      "Fretboard Mastery",
      "fretboard mastery",
      ["fretboard", "caged", "triad"],
    ],
    [
      "ear-complete",
      "Ear Training Mastery",
      "ear training",
      ["ear", "interval", "transcribe"],
    ],
  ].map(([id, title, goal, keywords]) => ({
    id: `path.${id as string}`,
    title: title as string,
    goal: goal as string,
    courseIds: courses
      .filter((course) => {
        const text = [
          course.title,
          course.description,
          ...course.modules.flatMap((module) =>
            module.lessons.flatMap((item) => [
              item.title,
              ...item.genres,
              ...item.goals,
              ...item.skills,
            ]),
          ),
        ]
          .join(" ")
          .toLowerCase();
        return (keywords as string[]).some((keyword) =>
          text.includes(keyword.toLowerCase()),
        );
      })
      .map((course) => course.id),
  })),
];

export const allLessons = courses.flatMap((course) =>
  course.modules.flatMap((module) => module.lessons),
);

export function nextCatalogLesson(current: Lesson) {
  if (current.nextLessonId)
    return (
      allLessons.find((lesson) => lesson.id === current.nextLessonId) ?? null
    );
  const index = allLessons.findIndex((lesson) => lesson.id === current.id);
  return index >= 0 ? (allLessons[index + 1] ?? null) : null;
}

export type CatalogFilters = {
  query: string;
  level: "all" | SkillLevelId;
  topic: "all" | SkillId;
  duration: "all" | "short" | "medium";
  microphone: "all" | "none";
};
export function filterLessons(filters: CatalogFilters) {
  const query = filters.query.trim().toLowerCase();
  return allLessons.filter(
    (item) =>
      (!query ||
        [item.title, item.whyItMatters, ...item.skills, ...item.goals]
          .join(" ")
          .toLowerCase()
          .includes(query)) &&
      (filters.level === "all" || item.level === filters.level) &&
      (filters.topic === "all" || item.skills.includes(filters.topic)) &&
      (filters.duration === "all" ||
        (filters.duration === "short"
          ? item.duration <= 7
          : item.duration > 7)) &&
      (filters.microphone === "all" || item.microphone === "none"),
  );
}

export function lockedReason(
  item: Lesson,
  progress: Record<string, CatalogProgress>,
) {
  const missing = item.prerequisites.find(
    (p) =>
      !p.optional &&
      progress[p.lessonId]?.status !== "mastered" &&
      !progress[p.lessonId]?.assessmentPassed,
  );
  return missing ? missing.reason : "";
}

export function recordLessonEvidence(
  current: CatalogProgress,
  evidence: "guided" | "practice" | "application" | "recall",
  now = Date.now(),
): CatalogProgress {
  const next = { ...current, viewed: true };
  if (evidence === "guided") next.guidedCompleted = true;
  if (evidence === "practice") next.practiceCompleted = true;
  if (evidence === "application") next.applicationCompleted = true;
  if (evidence === "recall") {
    next.recallPassed = true;
    // Retention evidence must be spaced. Repeated taps, refreshes, or retries in
    // one sitting are one demonstration, not multiple successful sessions.
    const spaced =
      next.lastDemonstratedAt === undefined ||
      now - next.lastDemonstratedAt >= 20 * 60 * 60 * 1000;
    if (spaced) {
      next.successfulSessions += 1;
      next.lastDemonstratedAt = now;
    }
  }
  const ready =
    next.guidedCompleted &&
    next.practiceCompleted &&
    next.applicationCompleted &&
    next.successfulSessions >= 2;
  next.status = ready
    ? "mastered"
    : next.successfulSessions
      ? "strong"
      : next.practiceCompleted
        ? "practicing"
        : "introduced";
  next.reviewDue = ready ? now + 3 * 86400000 : now + 86400000;
  return next;
}

export function validateCatalog(items: Course[] = courses): string[] {
  const errors: string[] = [],
    ids = new Set<string>();
  for (const course of items) {
    if (!course.modules.length)
      errors.push(`Course ${course.id} has no modules`);
    if (!course.assessment)
      errors.push(`Course ${course.id} has no assessment`);
    for (const module of course.modules) {
      if (!module.lessons.length)
        errors.push(`Module ${module.id} has no lessons`);
      for (const item of module.lessons) {
        if (!item.id) errors.push(`Lesson in ${module.id} has no ID`);
        if (ids.has(item.id)) errors.push(`Duplicate lesson ID: ${item.id}`);
        ids.add(item.id);
        if (!item.objective?.statement)
          errors.push(`${item.id} has no learning objective`);
        if (!item.exercises.length) errors.push(`${item.id} has no exercise`);
        if (!item.exercises.some((e) => e.type === "recall"))
          errors.push(`${item.id} has no recall exercise`);
        if (!item.application?.instruction)
          errors.push(`${item.id} has no application task`);
      }
    }
  }
  for (const item of items.flatMap((c) =>
    c.modules.flatMap((m) => m.lessons),
  )) {
    for (const prerequisite of item.prerequisites)
      if (!ids.has(prerequisite.lessonId))
        errors.push(
          `${item.id} references missing prerequisite ${prerequisite.lessonId}`,
        );
    if (item.nextLessonId && !ids.has(item.nextLessonId))
      errors.push(
        `${item.id} links to missing next lesson ${item.nextLessonId}`,
      );
  }
  for (const course of items)
    for (const retryId of course.assessment.retryLessonIds)
      if (!ids.has(retryId))
        errors.push(
          `${course.id} assessment references missing lesson ${retryId}`,
        );
  const lessonMap = new Map(
    items
      .flatMap((course) => course.modules.flatMap((module) => module.lessons))
      .map((item) => [item.id, item]),
  );
  const visiting = new Set<string>(),
    visited = new Set<string>();
  const visit = (id: string) => {
    if (visiting.has(id)) {
      errors.push(`Prerequisite cycle includes ${id}`);
      return;
    }
    if (visited.has(id)) return;
    visiting.add(id);
    for (const prerequisite of lessonMap.get(id)?.prerequisites ?? [])
      if (lessonMap.has(prerequisite.lessonId)) visit(prerequisite.lessonId);
    visiting.delete(id);
    visited.add(id);
  };
  for (const id of ids) visit(id);
  return errors;
}
