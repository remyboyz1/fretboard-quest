import type { CatalogProgress } from "./catalog";

export type LessonRuntimeState =
  | "idle"
  | "preparing"
  | "count-in"
  | "active-attempt"
  | "evaluating"
  | "feedback"
  | "repair"
  | "retry"
  | "independent-challenge"
  | "musical-application"
  | "completed-today"
  | "retention-scheduled";

export type ValidationLevel =
  | "app-verified"
  | "partially-verified"
  | "recorded-evidence"
  | "structured-self-assessment";

export type AssistanceLevel =
  | "full"
  | "partial"
  | "finger-hints"
  | "root-only"
  | "markers"
  | "reduced-markers"
  | "position-boundary"
  | "memory";

export type LessonMasteryState =
  | "introduced"
  | "attempted"
  | "assisted"
  | "independent"
  | "applied"
  | "retained"
  | "mastered"
  | "review-due";

export type LessonActivityKind =
  | "mission"
  | "diagnostic"
  | "demonstration"
  | "fretboard-selection"
  | "construction"
  | "metronome-play"
  | "structured-performance"
  | "recording"
  | "reflection"
  | "repair"
  | "memory-challenge"
  | "musical-application"
  | "retention";

export type LessonActivity = {
  id: string;
  stage: string;
  title: string;
  instruction: string;
  primaryAction: string;
  kind: LessonActivityKind;
  validation: ValidationLevel;
  assistance: AssistanceLevel;
  target?: {
    cleanRepetitions?: number;
    accuracy?: number;
    tempo?: number;
    durationSeconds?: number;
    questions?: number;
    maxResponseMs?: number;
    minStrings?: number;
    minRegions?: number;
  };
  measured?: string[];
  reported?: string[];
  repairActivityId?: string;
  diagnostic?: boolean;
  repairOnly?: boolean;
  independent?: boolean;
  application?: boolean;
  schedulesRetention?: boolean;
  retention?: boolean;
};

export type PerformanceMetric = {
  accuracy?: number;
  responseMs?: number;
  tempo?: number;
  cleanRepetitions?: number;
  stopping?: "never" | "once" | "several";
  diagramUse?: "always" | "sometimes" | "never";
  pain?: "none" | "mild" | "stop";
  weakDirection?: string;
  rootAware?: boolean;
  ascending?: boolean;
  descending?: boolean;
  secondStartingPoint?: boolean;
  steadyPulse?: boolean;
  phraseResolved?: boolean;
  durationSeconds?: number;
  reflection?: string;
  stringsCovered?: number;
  regionsCovered?: number;
};

export type RecordingEvidence = {
  id: string;
  durationMs: number;
  createdAt: number;
  rubric: {
    rhythmSteady: boolean;
    notesClean: boolean;
    stopped: boolean;
    resolved: boolean;
    assistanceRequired: boolean;
    repairNote: string;
  };
};

export type ActivityAttempt = {
  id: string;
  activityId: string;
  startedAt: number;
  completedAt: number;
  sessionKey: string;
  success: boolean;
  validation: ValidationLevel;
  assistance: AssistanceLevel;
  metrics: PerformanceMetric;
  measured: string[];
  reported: string[];
  feedback: string;
  independent?: boolean;
  application?: boolean;
  retention?: boolean;
  recording?: RecordingEvidence;
};

export type CoachDecision =
  | { type: "retry"; feedback: string }
  | { type: "reduce-tempo"; feedback: string; tempo: number }
  | { type: "restore-assistance"; feedback: string }
  | { type: "remove-assistance"; feedback: string }
  | { type: "open-repair"; feedback: string; activityId: string }
  | { type: "advance"; feedback: string }
  | { type: "schedule-retention"; feedback: string; dueAt: number }
  | { type: "stop-safely"; feedback: string };

export type CourseProjectEvidence = {
  courseId: string;
  title: string;
  evidenceActivityIds: string[];
  recordingIds: string[];
  updatedAt: number;
};

export type LessonRuntime = {
  version: 1;
  lessonId: string;
  courseId: string;
  pilot: "chords" | "fretboard" | "pentatonic";
  state: LessonRuntimeState;
  activityIndex: number;
  assistance: AssistanceLevel;
  tempo: number;
  paused: boolean;
  attemptStartedAt: number | null;
  attempts: ActivityAttempt[];
  mastery: LessonMasteryState;
  retentionDueAt: number | null;
  retentionCompletedAt: number | null;
  legacyEvidence: {
    status?: CatalogProgress["status"];
    guidedReported: boolean;
    playingReported: boolean;
    applicationReported: boolean;
    recallCount: number;
  };
  project: CourseProjectEvidence;
  draftMetrics?: PerformanceMetric;
  draftQuestion?: {
    correct: number;
    total: number;
    responseMs: number;
    targetIndex: number;
    seenTargetIndices?: number[];
    reviewQueue?: { targetIndex: number; dueAfter: number }[];
  };
  lastFeedback?: string;
  repairReturnIndex?: number;
  updatedAt: number;
};

export type LessonCoachData = {
  version: 1;
  runtimes: Record<string, LessonRuntime>;
};

export const emptyLessonCoachData = (): LessonCoachData => ({
  version: 1,
  runtimes: {},
});

const sessionKey = (time: number) => new Date(time).toISOString().slice(0, 10);

export function createLessonRuntime(
  lessonId: string,
  courseId: string,
  pilot: LessonRuntime["pilot"],
  projectTitle: string,
  legacy?: CatalogProgress,
  now = Date.now(),
): LessonRuntime {
  return {
    version: 1,
    lessonId,
    courseId,
    pilot,
    state: legacy?.status === "mastered" ? "retention-scheduled" : "idle",
    activityIndex: 0,
    assistance: pilot === "fretboard" ? "markers" : "full",
    tempo: pilot === "fretboard" ? 0 : 60,
    paused: false,
    attemptStartedAt: null,
    attempts: [],
    mastery: "introduced",
    retentionDueAt: legacy?.status === "mastered" ? now : null,
    retentionCompletedAt: null,
    legacyEvidence: {
      status: legacy?.status,
      guidedReported: legacy?.guidedCompleted ?? false,
      playingReported: legacy?.practiceCompleted ?? false,
      applicationReported: legacy?.applicationCompleted ?? false,
      recallCount: legacy?.successfulSessions ?? 0,
    },
    project: {
      courseId,
      title: projectTitle,
      evidenceActivityIds: [],
      recordingIds: [],
      updatedAt: now,
    },
    draftMetrics: {},
    draftQuestion: { correct: 0, total: 0, responseMs: 0, targetIndex: 0 },
    lastFeedback: "",
    updatedAt: now,
  };
}

export function startAttempt(runtime: LessonRuntime, now = Date.now()) {
  return {
    ...runtime,
    state: "preparing" as const,
    paused: false,
    attemptStartedAt: now,
    updatedAt: now,
  };
}

export function pauseRuntime(runtime: LessonRuntime, now = Date.now()) {
  return {
    ...runtime,
    paused: true,
    state: "idle" as const,
    attemptStartedAt: null,
    updatedAt: now,
  };
}

export function resumeRuntime(runtime: LessonRuntime, now = Date.now()) {
  return {
    ...runtime,
    paused: false,
    state: runtime.attemptStartedAt
      ? ("active-attempt" as const)
      : ("preparing" as const),
    updatedAt: now,
  };
}

export function evaluateAttempt(
  activity: LessonActivity,
  metrics: PerformanceMetric,
  priorFailures: number,
  currentTempo: number,
  now = Date.now(),
): CoachDecision {
  if (metrics.pain === "stop")
    return {
      type: "stop-safely",
      feedback:
        "Stop now. Release the instrument, rest, and do not push through pain.",
    };
  if (
    activity.target?.durationSeconds !== undefined &&
    (metrics.durationSeconds ?? 0) < activity.target.durationSeconds
  )
    return {
      type: "retry",
      feedback: `Keep playing for the full ${activity.target.durationSeconds} seconds before evaluating this attempt.`,
    };
  const success = attemptMeetsTarget(activity, metrics);
  if (success && activity.retention)
    return {
      type: "advance",
      feedback:
        "Retention demonstrated in a later session with reduced assistance.",
    };
  if (success && activity.schedulesRetention)
    return {
      type: "schedule-retention",
      feedback: "Application recorded. Mastery waits for a later memory check.",
      dueAt: now + 86400000,
    };
  if (success && activity.assistance !== "memory" && !activity.independent)
    return {
      type: "remove-assistance",
      feedback:
        "Target met with support. The next attempt removes one layer of help.",
    };
  if (success)
    return {
      type: "advance",
      feedback: "Independent target met. Advance to the next musical action.",
    };
  if (priorFailures >= 2 && activity.repairActivityId)
    return {
      type: "open-repair",
      activityId: activity.repairActivityId,
      feedback:
        "The same issue repeated. Isolate the smallest movement before retrying.",
    };
  if (metrics.steadyPulse === false && currentTempo > 40)
    return {
      type: "reduce-tempo",
      tempo: Math.max(40, currentTempo - 10),
      feedback: `Pulse was reported unstable. Reduce to ${Math.max(40, currentTempo - 10)} BPM and repeat the same short target.`,
    };
  if (metrics.diagramUse === "always")
    return {
      type: "restore-assistance",
      feedback:
        "Keep the visual support for one more controlled attempt, then hide part of it.",
    };
  return {
    type: "retry",
    feedback:
      "The target is not consistent yet. Repeat the same short attempt before moving on.",
  };
}

export function attemptMeetsTarget(
  activity: LessonActivity,
  metrics: PerformanceMetric,
) {
  const target = activity.target ?? {};
  if (activity.kind === "reflection" && !metrics.reflection?.trim())
    return false;
  if (
    target.cleanRepetitions !== undefined &&
    (metrics.cleanRepetitions ?? 0) < target.cleanRepetitions
  )
    return false;
  if (
    target.accuracy !== undefined &&
    (metrics.accuracy ?? 0) < target.accuracy
  )
    return false;
  if (target.tempo !== undefined && (metrics.tempo ?? 0) < target.tempo)
    return false;
  if (
    target.durationSeconds !== undefined &&
    (metrics.durationSeconds ?? 0) < target.durationSeconds
  )
    return false;
  if (
    target.maxResponseMs !== undefined &&
    (metrics.responseMs ?? Number.POSITIVE_INFINITY) > target.maxResponseMs
  )
    return false;
  if (
    target.minStrings !== undefined &&
    (metrics.stringsCovered ?? 0) < target.minStrings
  )
    return false;
  if (
    target.minRegions !== undefined &&
    (metrics.regionsCovered ?? 0) < target.minRegions
  )
    return false;
  if (metrics.stopping === "several" || metrics.pain === "stop") return false;
  if (activity.id.includes("root") && metrics.rootAware === false) return false;
  if (activity.id.includes("ascending") && !metrics.ascending) return false;
  if (activity.id.includes("descending") && !metrics.descending) return false;
  if (activity.id.includes("second-start") && !metrics.secondStartingPoint)
    return false;
  return true;
}

export function recordAttempt(
  runtime: LessonRuntime,
  activity: LessonActivity,
  metrics: PerformanceMetric,
  decision: CoachDecision,
  recording?: RecordingEvidence,
  now = Date.now(),
): LessonRuntime {
  const success = [
      "advance",
      "remove-assistance",
      "schedule-retention",
    ].includes(decision.type),
    attempt: ActivityAttempt = {
      id: `${activity.id}-${now}-${runtime.attempts.length}`,
      activityId: activity.id,
      startedAt: runtime.attemptStartedAt ?? now,
      completedAt: now,
      sessionKey: sessionKey(now),
      success,
      validation: activity.validation,
      assistance: runtime.assistance,
      metrics,
      measured: activity.measured ?? [],
      reported: activity.reported ?? [],
      feedback: decision.feedback,
      independent: activity.independent ?? false,
      application: activity.application ?? false,
      retention: activity.retention ?? false,
      recording,
    };
  let mastery: LessonMasteryState = runtime.mastery,
    retentionDueAt = runtime.retentionDueAt,
    retentionCompletedAt = runtime.retentionCompletedAt,
    state: LessonRuntimeState = "feedback",
    activityIndex = runtime.activityIndex,
    assistance = runtime.assistance,
    tempo = runtime.tempo;
  if (runtime.mastery === "introduced") mastery = "attempted";
  if (success && runtime.assistance !== "memory")
    mastery = laterMastery(mastery, "assisted");
  if (success && (runtime.assistance === "memory" || activity.independent))
    mastery = laterMastery(mastery, "independent");
  if (success && activity.application)
    mastery = laterMastery(mastery, "applied");
  if (success && activity.retention) {
    const earlierApplication = runtime.attempts.some(
        (item) =>
          item.success &&
          item.application === true &&
          item.sessionKey !== sessionKey(now),
      ),
      earlierIndependent = runtime.attempts.some(
        (item) => item.success && item.independent === true,
      ),
      retentionIsDue =
        runtime.retentionDueAt !== null && now >= runtime.retentionDueAt;
    if (earlierApplication && earlierIndependent && retentionIsDue) {
      mastery = "mastered";
      retentionCompletedAt = now;
      state = "completed-today";
    }
  }
  if (decision.type === "advance" || decision.type === "remove-assistance") {
    activityIndex += 1;
    state =
      decision.type === "remove-assistance"
        ? "independent-challenge"
        : "preparing";
    if (decision.type === "remove-assistance")
      assistance = nextAssistance(assistance);
  } else if (decision.type === "schedule-retention") {
    retentionDueAt = decision.dueAt;
    state = "retention-scheduled";
  } else if (decision.type === "open-repair") {
    state = "repair";
  } else if (decision.type === "reduce-tempo") {
    tempo = decision.tempo;
    state = "retry";
  } else if (decision.type === "restore-assistance") {
    assistance = previousAssistance(assistance);
    state = "retry";
  } else if (decision.type === "retry") state = "retry";
  else if (decision.type === "stop-safely") {
    state = "idle";
  }
  const projectEvidence =
    success && activity.application
      ? [...new Set([...runtime.project.evidenceActivityIds, activity.id])]
      : runtime.project.evidenceActivityIds;
  const recordingIds = recording
    ? [...new Set([...runtime.project.recordingIds, recording.id])]
    : runtime.project.recordingIds;
  return {
    ...runtime,
    state,
    activityIndex,
    assistance,
    tempo,
    paused: false,
    attemptStartedAt: null,
    attempts: [...runtime.attempts, attempt],
    mastery,
    retentionDueAt,
    retentionCompletedAt,
    project: {
      ...runtime.project,
      evidenceActivityIds: projectEvidence,
      recordingIds,
      updatedAt: now,
    },
    draftMetrics: {},
    draftQuestion: { correct: 0, total: 0, responseMs: 0, targetIndex: 0 },
    lastFeedback: decision.feedback,
    updatedAt: now,
  };
}

export function nextAssistance(current: AssistanceLevel): AssistanceLevel {
  const order: AssistanceLevel[] = [
    "full",
    "partial",
    "finger-hints",
    "markers",
    "reduced-markers",
    "root-only",
    "position-boundary",
    "memory",
  ];
  return order[
    Math.min(order.length - 1, Math.max(0, order.indexOf(current)) + 1)
  ];
}

export function previousAssistance(current: AssistanceLevel): AssistanceLevel {
  const order: AssistanceLevel[] = [
    "full",
    "partial",
    "finger-hints",
    "markers",
    "reduced-markers",
    "root-only",
    "position-boundary",
    "memory",
  ];
  return order[Math.max(0, Math.max(0, order.indexOf(current)) - 1)];
}

export function failedAttemptsFor(runtime: LessonRuntime, activityId: string) {
  return runtime.attempts.filter(
    (attempt) => attempt.activityId === activityId && !attempt.success,
  ).length;
}

export function pilotMastered(runtime: LessonRuntime) {
  return (
    runtime.mastery === "mastered" && runtime.retentionCompletedAt !== null
  );
}

function laterMastery(
  current: LessonMasteryState,
  candidate: LessonMasteryState,
) {
  const order: LessonMasteryState[] = [
    "introduced",
    "attempted",
    "assisted",
    "independent",
    "applied",
    "retained",
    "mastered",
    "review-due",
  ];
  return order.indexOf(candidate) > order.indexOf(current)
    ? candidate
    : current;
}
