import { courses, type Lesson, type SkillId } from "./catalog";
import type {
  AssistanceLevel,
  LessonActivity,
  LessonActivityKind,
  ValidationLevel,
} from "./lesson-coach";
import { pilotForLesson, type PilotDefinition } from "./lesson-pilots";

const migratedLevels = new Set([
  "complete-beginner",
  "beginner",
  "advanced-beginner",
  "early-intermediate",
  "intermediate",
  "upper-intermediate",
  "advanced",
]);
const definitions = new Map<string, PilotDefinition>();

export function coachForLesson(lesson: Lesson): PilotDefinition | null {
  const pilot = pilotForLesson(lesson);
  if (pilot) return pilot;
  if (!migratedLevels.has(lesson.level)) return null;
  const cached = definitions.get(lesson.id);
  if (cached) return cached;
  const course = courses.find((candidate) =>
    candidate.modules.some((module) =>
      module.lessons.some((item) => item.id === lesson.id),
    ),
  );
  const definition = buildLessonDefinition(
    lesson,
    course?.title ?? "Guitar Foundations",
    course?.assessment.prompt ?? lesson.application.instruction,
  );
  definitions.set(lesson.id, definition);
  return definition;
}

export function isBatchOneLesson(lesson: Lesson) {
  return lesson.level === "complete-beginner" || lesson.level === "beginner";
}

export function isMigratedLesson(lesson: Lesson) {
  return migratedLevels.has(lesson.level);
}

function buildLessonDefinition(
  lesson: Lesson,
  courseTitle: string,
  projectTitle: string,
): PilotDefinition {
  const topic = topicFor(lesson.skills);
  return {
    pilot:
      topic === "fretboard" || topic === "theory"
        ? "fretboard"
        : topic === "scales" || topic === "improvisation"
          ? "pentatonic"
          : "chords",
    courseId: `lesson-coach.${lesson.id}`,
    courseTitle: `${courseTitle} · ${lesson.title}`,
    projectTitle,
    mission: lesson.whyItMatters,
    activities: topicActivities(lesson, topic),
  };
}

type CoachTopic =
  | "chords"
  | "rhythm"
  | "scales"
  | "fretboard"
  | "ear"
  | "theory"
  | "technique"
  | "songs"
  | "triads"
  | "arpeggios"
  | "improvisation"
  | "performance";

function topicFor(skills: SkillId[]): CoachTopic {
  if (skills.includes("ear")) return "ear";
  if (skills.includes("improvisation")) return "improvisation";
  if (skills.includes("triads")) return "triads";
  if (skills.includes("arpeggios")) return "arpeggios";
  if (skills.includes("performance") || skills.includes("songwriting"))
    return "performance";
  if (skills.includes("rhythm")) return "rhythm";
  if (skills.includes("chords")) return "chords";
  if (skills.includes("scales")) return "scales";
  if (skills.includes("fretboard")) return "fretboard";
  if (skills.includes("theory")) return "theory";
  if (skills.includes("repertoire")) return "songs";
  return "technique";
}

function topicActivities(lesson: Lesson, topic: CoachTopic): LessonActivity[] {
  const validation: ValidationLevel =
      topic === "fretboard" || topic === "theory"
        ? "app-verified"
        : "structured-self-assessment",
    guidedKind: LessonActivityKind =
      validation === "app-verified"
        ? "fretboard-selection"
        : topic === "rhythm"
          ? "metronome-play"
          : "structured-performance",
    openingHelp: AssistanceLevel =
      topic === "fretboard" ? "markers" : topic === "scales" ? "full" : "full",
    reducedHelp: AssistanceLevel =
      topic === "fretboard"
        ? "reduced-markers"
        : topic === "scales"
          ? "root-only"
          : "partial",
    target = performanceTarget(lesson, topic),
    applicationTarget: LessonActivity["target"] = {
      cleanRepetitions: target.cleanRepetitions ?? 1,
      tempo: target.tempo,
      durationSeconds: Math.max(30, lesson.application.minutes * 20),
    },
    guidedInstruction =
      lesson.exercises.find((item) => item.type === "guided")?.instruction ??
      lesson.sections[0]?.content ??
      lesson.objective.statement,
    playInstruction =
      lesson.exercises.find((item) => item.type === "play")?.instruction ??
      lesson.objective.statement;

  return [
    {
      id: `${lesson.id}.mission`,
      stage: "Mission",
      title: lesson.title,
      instruction: concise(lesson.whyItMatters),
      primaryAction: "Try the diagnostic",
      kind: "mission",
      validation,
      assistance: openingHelp,
    },
    attempt(
      lesson,
      "diagnostic",
      "Quick diagnostic",
      `Try this once before coaching: ${playInstruction}`,
      guidedKind,
      validation,
      openingHelp,
      target,
      { repairActivityId: `${lesson.id}.repair`, diagnostic: true },
    ),
    attempt(
      lesson,
      "guided",
      guidedStage(topic),
      guidedInstruction,
      guidedKind,
      validation,
      openingHelp,
      target,
      { repairActivityId: `${lesson.id}.repair` },
    ),
    attempt(
      lesson,
      "repair",
      "Focused repair",
      `Isolate the smallest difficult action. ${lesson.commonMistakes[0] ?? "Release tension and slow down."}`,
      "repair",
      "structured-self-assessment",
      openingHelp,
      { cleanRepetitions: 3, durationSeconds: 20 },
      { repairOnly: true },
    ),
    attempt(
      lesson,
      "fade",
      fadeStage(topic),
      `${playInstruction} Use fewer visual or verbal prompts this time.`,
      guidedKind,
      validation,
      reducedHelp,
      target,
      { repairActivityId: `${lesson.id}.repair` },
    ),
    attempt(
      lesson,
      "independent",
      "Independent challenge",
      lesson.exercises.find((item) => item.type === "recall")?.instruction ??
        `Without prompts, ${lesson.objective.statement.toLowerCase()}`,
      validation === "app-verified" ? "memory-challenge" : guidedKind,
      validation,
      "memory",
      target,
      { independent: true, repairActivityId: `${lesson.id}.repair` },
    ),
    attempt(
      lesson,
      "application",
      applicationStage(topic),
      lesson.application.instruction,
      "musical-application",
      "structured-self-assessment",
      "memory",
      applicationTarget,
      { application: true },
    ),
    {
      id: `${lesson.id}.recording`,
      stage: "Performance evidence",
      title: "Capture one useful take",
      instruction:
        "Record one uninterrupted application take, then review the exact moment that needs work. If recording is unsupported, stay here and complete the same honest self-review.",
      primaryAction: "Record application",
      kind: "recording",
      validation: "recorded-evidence",
      assistance: "memory",
      target: { durationSeconds: 20 },
      reported: [
        "steady rhythm",
        "clean notes",
        "stops",
        "assistance",
        "repair moment",
      ],
    },
    {
      id: `${lesson.id}.reflection`,
      stage: "Coach review",
      title: "Choose tomorrow's smallest improvement",
      instruction:
        "Name one exact moment to improve. Today's practice is saved, but mastery waits for later recall.",
      primaryAction: "Save review",
      kind: "reflection",
      validation: "structured-self-assessment",
      assistance: "memory",
      reported: ["specific repair target"],
      application: true,
      schedulesRetention: true,
    },
    attempt(
      lesson,
      "retention",
      "Later-session retention",
      `Return later without prompts and ${lesson.objective.statement.toLowerCase()}`,
      validation === "app-verified" ? "retention" : "structured-performance",
      validation,
      "memory",
      target,
      { retention: true, independent: true },
    ),
  ];
}

function attempt(
  lesson: Lesson,
  suffix: string,
  title: string,
  instruction: string,
  kind: LessonActivityKind,
  validation: ValidationLevel,
  assistance: AssistanceLevel,
  target: LessonActivity["target"],
  extra: Partial<LessonActivity> = {},
): LessonActivity {
  return {
    id: `${lesson.id}.${suffix}`,
    stage: title,
    title,
    instruction: concise(instruction),
    primaryAction: kind === "repair" ? "Repair the weak spot" : "Start attempt",
    kind,
    validation,
    assistance,
    target,
    measured:
      validation === "app-verified"
        ? ["answer accuracy", "response time", "strings covered"]
        : [],
    reported:
      validation === "app-verified"
        ? ["played the selected position"]
        : ["clean attempt", "stops", "assistance", "tension"],
    ...extra,
  };
}

function performanceTarget(lesson: Lesson, topic: CoachTopic) {
  const accuracy = lesson.mastery.find(
      (item) => item.metric === "accuracy",
    )?.target,
    tempo = lesson.mastery.find((item) => item.metric === "tempo")?.target;
  if (topic === "fretboard" || topic === "theory")
    return {
      accuracy: accuracy ?? 80,
      questions: 6,
      maxResponseMs: 7000,
      minStrings: 3,
      minRegions: 2,
    };
  return {
    cleanRepetitions: 3,
    tempo: tempo ?? (topic === "rhythm" ? 60 : undefined),
    durationSeconds: 25,
  };
}

function guidedStage(topic: CoachTopic) {
  return {
    chords: "Placement and sound",
    rhythm: "Listen, count, and play",
    scales: "Roots and fragments",
    fretboard: "Locate and recall",
    ear: "Listen and compare",
    theory: "Build and locate",
    technique: "Controlled movement",
    songs: "Section practice",
    triads: "Build, locate, and invert",
    arpeggios: "Chord-tone movement",
    improvisation: "Constraint and phrase",
    performance: "Rehearse the section",
  }[topic];
}

function fadeStage(topic: CoachTopic) {
  return topic === "fretboard"
    ? "Marker removal"
    : topic === "scales" || topic === "improvisation"
      ? "Diagram removal"
      : "Remove one prompt";
}

function applicationStage(topic: CoachTopic) {
  return {
    chords: "Progression application",
    rhythm: "Groove application",
    scales: "Phrase application",
    fretboard: "Root application",
    ear: "Play what you heard",
    theory: "Musical application",
    technique: "Musical movement",
    songs: "Section performance",
    triads: "Voice-leading application",
    arpeggios: "Progression application",
    improvisation: "Develop and resolve a phrase",
    performance: "Performance take",
  }[topic];
}

function concise(text: string) {
  const firstTwo = text
    .match(/[^.!?]+[.!?]+/g)
    ?.slice(0, 2)
    .join(" ");
  return (firstTwo ?? text).trim();
}
