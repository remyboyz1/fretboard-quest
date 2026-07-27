import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  Clock,
  Mic,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Volume2,
  Wrench,
} from "lucide-react";
import { allLessons, type CatalogProgress, type Lesson } from "./catalog";
import type { Profile } from "./engine";
import { FLATS, SHARPS, noteAt } from "./music";
import { LocalPracticeRecorder, saveRecordingBlob } from "./songs";
import {
  createLessonRuntime,
  evaluateAttempt,
  failedAttemptsFor,
  pauseRuntime,
  recordAttempt,
  resumeRuntime,
  startAttempt,
  type LessonActivity,
  type LessonRuntime,
  type PerformanceMetric,
  type RecordingEvidence,
} from "./lesson-coach";
import { coachForLesson } from "./lesson-registry";
import type { PilotDefinition } from "./lesson-pilots";

const validationNames = {
  "app-verified": "App verified",
  "partially-verified": "Partially verified",
  "recorded-evidence": "Recorded + reviewed",
  "structured-self-assessment": "Structured self-assessment",
};

const targets = [
  [6, 0],
  [6, 1],
  [6, 3],
  [6, 5],
  [5, 0],
  [5, 3],
  [5, 5],
  [4, 0],
  [4, 2],
  [3, 0],
  [3, 2],
  [2, 1],
  [2, 3],
  [1, 0],
  [1, 5],
  [6, 8],
  [5, 7],
  [4, 10],
  [3, 9],
  [2, 10],
  [1, 12],
] as const;

export function LessonCoach({
  lesson,
  profile,
  setProfile,
  exit,
  complete,
}: {
  lesson: Lesson;
  profile: Profile;
  setProfile: (profile: Profile) => void;
  exit: () => void;
  complete: () => void;
}) {
  const pilot = coachForLesson(lesson)!;
  const key = pilot.courseId;
  const runtime =
    profile.lessonCoach.runtimes[key] ??
    createLessonRuntime(
      lesson.id,
      pilot.courseId,
      pilot.pilot,
      pilot.projectTitle,
      profile.catalogProgress[lesson.id],
    );
  const activity =
    pilot.activities[runtime.activityIndex] ?? pilot.activities.at(-1)!;
  const recorder = useRef<LocalPracticeRecorder | null>(null);
  const recordingStarted = useRef(0);
  const questionStarted = useRef(Date.now());
  const submittingRef = useRef(false);
  const [countIn, setCountIn] = useState(0),
    [recording, setRecording] = useState(false),
    [recordingStatus, setRecordingStatus] = useState(""),
    [recordingEvidence, setRecordingEvidence] =
      useState<RecordingEvidence | null>(null),
    [submitting, setSubmitting] = useState(false);

  const saveRuntime = (next: LessonRuntime) =>
    setProfile({
      ...profile,
      lessonCoach: {
        ...profile.lessonCoach,
        runtimes: { ...profile.lessonCoach.runtimes, [key]: next },
      },
    });

  useEffect(() => {
    if (!profile.lessonCoach.runtimes[key]) saveRuntime(runtime);
  }, [key]);

  useEffect(() => {
    if (runtime.state !== "retention-scheduled" || !runtime.retentionDueAt)
      return;
    if (Date.now() < runtime.retentionDueAt) return;
    const index = pilot.activities.findIndex((item) => item.retention);
    if (index >= 0)
      saveRuntime({
        ...runtime,
        state: "preparing",
        activityIndex: index,
        assistance: "memory",
        updatedAt: Date.now(),
      });
  }, [runtime.state, runtime.retentionDueAt]);

  useEffect(() => {
    if (runtime.state === "count-in" && countIn === 0) setCountIn(4);
  }, [runtime.state]);

  useEffect(() => {
    if (!countIn) return;
    const timer = window.setTimeout(() => {
      if (countIn === 1) {
        setCountIn(0);
        saveRuntime({
          ...runtime,
          state: "active-attempt",
          attemptStartedAt: Date.now(),
          updatedAt: Date.now(),
        });
        questionStarted.current = Date.now();
      } else setCountIn(countIn - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [countIn]);

  useEffect(
    () => () => {
      recorder.current?.cancel();
      recorder.current = null;
    },
    [],
  );

  const patchRuntime = (patch: Partial<LessonRuntime>) =>
    saveRuntime({ ...runtime, ...patch, updatedAt: Date.now() });
  const patchMetrics = (patch: Partial<PerformanceMetric>) =>
    patchRuntime({ draftMetrics: { ...runtime.draftMetrics, ...patch } });

  const advanceInformation = () => {
    const nextIndex = Math.min(
      pilot.activities.length - 1,
      runtime.activityIndex + 1,
    );
    patchRuntime({
      state: "preparing",
      activityIndex: nextIndex,
      assistance: pilot.activities[nextIndex].assistance,
      mastery:
        runtime.mastery === "introduced" ? "introduced" : runtime.mastery,
      lastFeedback: "Instruction reviewed. Now demonstrate the skill.",
    });
  };

  const begin = () => {
    const started = startAttempt({
      ...runtime,
      assistance: activity.assistance,
      lastFeedback: "",
    });
    saveRuntime({ ...started, state: "count-in" });
    setCountIn(4);
  };

  const finishAttempt = (
    metrics = runtime.draftMetrics ?? {},
    evidence = recordingEvidence ?? undefined,
  ) => {
    if (submittingRef.current || submitting || runtime.state === "evaluating")
      return;
    submittingRef.current = true;
    setSubmitting(true);
    const elapsedSeconds = runtime.attemptStartedAt
      ? Math.floor((Date.now() - runtime.attemptStartedAt) / 1000)
      : 0;
    const normalizedMetrics: PerformanceMetric = [
        "structured-performance",
        "metronome-play",
        "musical-application",
        "repair",
        "retention",
        "diagnostic",
      ].includes(activity.kind)
        ? {
            stopping: metrics.stopping ?? "several",
            diagramUse: metrics.diagramUse ?? "always",
            pain: metrics.pain ?? "none",
            durationSeconds: metrics.durationSeconds ?? elapsedSeconds,
            ...metrics,
          }
        : metrics,
      failures = failedAttemptsFor(runtime, activity.id),
      decision = evaluateAttempt(
        activity,
        normalizedMetrics,
        failures,
        runtime.tempo,
      );
    let next = recordAttempt(
      runtime,
      activity,
      normalizedMetrics,
      decision,
      evidence,
    );
    if (decision.type === "open-repair") {
      const repairIndex = pilot.activities.findIndex(
        (item) => item.id === decision.activityId,
      );
      if (repairIndex >= 0)
        next = {
          ...next,
          activityIndex: repairIndex,
          repairReturnIndex: runtime.activityIndex,
        };
    }
    if (
      activity.repairOnly &&
      ["advance", "remove-assistance"].includes(decision.type)
    )
      next = {
        ...next,
        activityIndex: runtime.repairReturnIndex ?? runtime.activityIndex + 1,
        repairReturnIndex: undefined,
        state: "retry",
        lastFeedback: "Repair complete. Retry the original skill now.",
      };
    while (
      ["advance", "remove-assistance"].includes(decision.type) &&
      !activity.repairOnly &&
      pilot.activities[next.activityIndex]?.repairOnly
    )
      next = { ...next, activityIndex: next.activityIndex + 1 };
    if (
      (activity.kind === "diagnostic" || activity.diagnostic) &&
      ["advance", "remove-assistance"].includes(decision.type)
    ) {
      const independent = pilot.activities.findIndex(
        (item) => item.independent,
      );
      if (independent >= 0)
        next = {
          ...next,
          activityIndex: independent,
          assistance: "memory",
          state: "independent-challenge",
          lastFeedback:
            "Diagnostic target met. Basic instruction skipped; prove the skill without assistance.",
        };
    } else if (
      ["advance", "remove-assistance"].includes(decision.type) &&
      pilot.activities[next.activityIndex]
    ) {
      const nextActivity = pilot.activities[next.activityIndex];
      next = {
        ...next,
        assistance: nextActivity.assistance,
        state: nextActivity.application
          ? "musical-application"
          : nextActivity.independent
            ? "independent-challenge"
            : "preparing",
      };
    }
    if (decision.type === "schedule-retention") {
      const retention = pilot.activities.findIndex((item) => item.retention);
      if (retention >= 0) next = { ...next, activityIndex: retention };
    }
    const courseLessons = allLessons
      .filter((item) => pilotForId(item.id, pilot))
      .map((item) => item.id);
    const catalogProgress = { ...profile.catalogProgress };
    const progressIds =
      next.mastery === "mastered" ? courseLessons : [lesson.id];
    for (const id of new Set(progressIds)) {
      const old: CatalogProgress = catalogProgress[id] ?? {
        lessonId: id,
        status: "introduced",
        viewed: id === lesson.id,
        guidedCompleted: false,
        practiceCompleted: false,
        recallPassed: false,
        applicationCompleted: false,
        assessmentPassed: false,
        successfulSessions: 0,
      };
      catalogProgress[id] = {
        ...old,
        status:
          next.mastery === "mastered"
            ? "mastered"
            : next.mastery === "applied"
              ? "familiar"
              : old.status,
        lastDemonstratedAt:
          next.mastery === "mastered" ? Date.now() : old.lastDemonstratedAt,
        reviewDue:
          next.mastery === "mastered"
            ? Date.now() + 3 * 86400000
            : old.reviewDue,
      };
    }
    setProfile({
      ...profile,
      catalogProgress,
      lessonCoach: {
        ...profile.lessonCoach,
        runtimes: { ...profile.lessonCoach.runtimes, [key]: next },
      },
    });
    setRecordingEvidence(null);
    setSubmitting(false);
    submittingRef.current = false;
    if (next.mastery === "mastered") complete();
  };

  const answerQuestion = (answer: string) => {
    const draft = runtime.draftQuestion ?? {
        correct: 0,
        total: 0,
        responseMs: 0,
        targetIndex: 0,
      },
      dueReview = draft.reviewQueue?.find(
        (item) => item.dueAfter <= draft.total,
      ),
      selectedTargetIndex = dueReview?.targetIndex ?? draft.targetIndex,
      target =
        targets[
          (runtime.activityIndex * 3 + selectedTargetIndex) % targets.length
        ],
      actual = noteAt(target[0], target[1], "sharps"),
      rootQuestion = activity.id === "pentatonic.find-roots",
      isRoot = actual === "A",
      correct = rootQuestion
        ? answer === (isRoot ? "Root A" : "Other tone")
        : answer === actual,
      remainingReviews = (draft.reviewQueue ?? []).filter(
        (item) => item !== dueReview,
      ),
      nextReviews = correct
        ? remainingReviews
        : [
            ...remainingReviews,
            { targetIndex: selectedTargetIndex, dueAfter: draft.total + 3 },
          ],
      seenTargetIndices = [
        ...new Set([...(draft.seenTargetIndices ?? []), selectedTargetIndex]),
      ],
      nextDraft = {
        correct: draft.correct + (correct ? 1 : 0),
        total: draft.total + 1,
        responseMs: draft.responseMs + (Date.now() - questionStarted.current),
        targetIndex: draft.targetIndex + (dueReview ? 0 : 1),
        seenTargetIndices,
        reviewQueue: nextReviews,
      };
    const required = activity.target?.questions ?? 5;
    if (nextDraft.correct >= required && nextReviews.length === 0) {
      const seenTargets = seenTargetIndices.map(
          (index) =>
            targets[(runtime.activityIndex * 3 + index) % targets.length],
        ),
        stringsCovered = new Set(seenTargets.map((item) => item[0])).size,
        regionsCovered = new Set(
          seenTargets.map((item) =>
            item[1] <= 4 ? "low" : item[1] <= 8 ? "middle" : "high",
          ),
        ).size;
      const metrics: PerformanceMetric = {
        accuracy: Math.round((nextDraft.correct / nextDraft.total) * 100),
        responseMs: Math.round(nextDraft.responseMs / nextDraft.total),
        rootAware: rootQuestion ? true : undefined,
        stringsCovered,
        regionsCovered,
      };
      finishAttempt(metrics);
      return;
    }
    saveRuntime({
      ...runtime,
      state: "active-attempt",
      draftQuestion: nextDraft,
      lastFeedback: correct
        ? "Measured: correct. Find the same note on your guitar, then continue."
        : `Measured: incorrect. String ${target[0]}, fret ${target[1]} is ${actual}. It will return after other notes.`,
      updatedAt: Date.now(),
    });
    questionStarted.current = Date.now();
  };

  const startRecording = async () => {
    const next = new LocalPracticeRecorder();
    recorder.current = next;
    try {
      setRecordingStatus("Requesting microphone…");
      await next.start();
      recordingStarted.current = Date.now();
      setRecording(true);
      setRecordingStatus("Recording locally");
    } catch {
      next.cancel();
      recorder.current = null;
      setRecordingStatus(
        "Microphone unavailable. Stay in the lesson and use the same quick self-review after one uninterrupted take.",
      );
    }
  };

  const stopRecording = async () => {
    if (!recorder.current) return;
    const blob = await recorder.current.stop(),
      id = `lesson-recording-${Date.now()}`,
      durationMs = Date.now() - recordingStarted.current;
    await saveRecordingBlob(id, blob);
    setRecording(false);
    recorder.current = null;
    setRecordingEvidence({
      id,
      durationMs,
      createdAt: Date.now(),
      rubric: {
        rhythmSteady: false,
        notesClean: false,
        stopped: false,
        resolved: false,
        assistanceRequired: false,
        repairNote: "",
      },
    });
    setRecordingStatus(
      `${Math.round(durationMs / 1000)} second take saved locally`,
    );
  };

  if (runtime.state === "retention-scheduled" && runtime.retentionDueAt)
    return (
      <LessonShell
        pilot={pilot}
        runtime={runtime}
        activity={activity}
        exit={exit}
      >
        <div className="retention-wait">
          <Clock />
          <h2>Today’s work is complete</h2>
          <p>
            Application evidence is saved. Mastery waits for an independent
            retention check after{" "}
            {new Date(runtime.retentionDueAt).toLocaleString()}.
          </p>
          <b>Course project</b>
          <span>{runtime.project.title}</span>
          <button className="primary" onClick={exit}>
            Return to course
          </button>
        </div>
      </LessonShell>
    );

  return (
    <LessonShell
      pilot={pilot}
      runtime={runtime}
      activity={activity}
      exit={exit}
    >
      {runtime.lastFeedback && (
        <div className="coach-feedback" role="status">
          <ShieldCheck /> <span>{runtime.lastFeedback}</span>
        </div>
      )}
      {runtime.paused || runtime.state === "idle" ? (
        <button
          className="primary coach-primary"
          onClick={() => saveRuntime(resumeRuntime(runtime))}
        >
          <Play /> {runtime.attempts.length ? "Resume lesson" : "Begin lesson"}
        </button>
      ) : activity.kind === "mission" || activity.kind === "demonstration" ? (
        <button className="primary coach-primary" onClick={advanceInformation}>
          {activity.primaryAction}
        </button>
      ) : countIn > 0 || runtime.state === "count-in" ? (
        <div className="lesson-count-in" aria-live="assertive">
          <b>{countIn || 4}</b>
          <span>Get ready</span>
        </div>
      ) : runtime.state !== "active-attempt" ? (
        <button className="primary coach-primary" onClick={begin}>
          <Play /> {activity.primaryAction}
        </button>
      ) : activity.kind === "fretboard-selection" ||
        activity.kind === "memory-challenge" ||
        (activity.kind === "retention" && pilot.pilot === "fretboard") ? (
        <FretboardAttempt
          activity={activity}
          runtime={runtime}
          profile={profile}
          answer={answerQuestion}
        />
      ) : activity.kind === "recording" ? (
        <RecordingAttempt
          recording={recording}
          status={recordingStatus}
          evidence={recordingEvidence}
          setEvidence={setRecordingEvidence}
          start={() => void startRecording()}
          stop={() => void stopRecording()}
          fallback={() => setRecordingEvidence(fallbackRecording())}
          submit={() =>
            finishAttempt(
              {
                durationSeconds: recordingEvidence?.id.startsWith("external-")
                  ? (activity.target?.durationSeconds ?? 0)
                  : Math.round((recordingEvidence?.durationMs ?? 0) / 1000),
              },
              recordingEvidence ?? undefined,
            )
          }
        />
      ) : (
        <StructuredAttempt
          activity={activity}
          runtime={runtime}
          metrics={runtime.draftMetrics ?? {}}
          change={patchMetrics}
          submit={() => finishAttempt()}
          submitting={submitting}
        />
      )}
      {!runtime.paused && runtime.state !== "idle" && (
        <button
          className="lesson-pause"
          onClick={() => {
            recorder.current?.cancel();
            recorder.current = null;
            setRecording(false);
            saveRuntime(pauseRuntime(runtime));
          }}
        >
          <Pause /> Pause safely
        </button>
      )}
    </LessonShell>
  );
}

function pilotForId(id: string, pilot: PilotDefinition) {
  if (pilot.courseId.startsWith("lesson-coach."))
    return id === pilot.courseId.replace("lesson-coach.", "");
  if (pilot.pilot === "chords") return id.startsWith("foundations.chords.");
  if (pilot.pilot === "fretboard") return id.startsWith("beginner.fretboard.");
  return id === "beginner.scales.minor-pentatonic";
}

function LessonShell({
  pilot,
  runtime,
  activity,
  exit,
  children,
}: {
  pilot: PilotDefinition;
  runtime: LessonRuntime;
  activity: LessonActivity;
  exit: () => void;
  children: React.ReactNode;
}) {
  const attempts = runtime.attempts.filter(
    (item) => item.activityId === activity.id,
  ).length;
  return (
    <article className="lesson-coach">
      <header className="lesson-coach-top">
        <button onClick={exit}>
          <ChevronLeft /> Course
        </button>
        <div>
          <small>{pilot.courseTitle}</small>
          <b>{activity.stage}</b>
        </div>
        <span>
          {runtime.activityIndex + 1}/{pilot.activities.length}
        </span>
      </header>
      <div className="lesson-coach-progress">
        <i
          style={{
            width: `${((runtime.activityIndex + 1) / pilot.activities.length) * 100}%`,
          }}
        />
      </div>
      <div className="lesson-coach-status">
        <span>Help: {runtime.assistance.replaceAll("-", " ")}</span>
        <span>{validationNames[activity.validation]}</span>
        <span>Attempt {attempts + 1}</span>
        {runtime.tempo > 0 && <span>{runtime.tempo} BPM</span>}
      </div>
      <main>
        <p className="eyebrow">{activity.stage.toUpperCase()}</p>
        <h1>{activity.title}</h1>
        <p>{activity.instruction}</p>
        {children}
      </main>
    </article>
  );
}

function FretboardAttempt({
  activity,
  runtime,
  profile,
  answer,
}: {
  activity: LessonActivity;
  runtime: LessonRuntime;
  profile: Profile;
  answer: (answer: string) => void;
}) {
  const draft = runtime.draftQuestion ?? {
      correct: 0,
      total: 0,
      responseMs: 0,
      targetIndex: 0,
    },
    dueReview = draft.reviewQueue?.find((item) => item.dueAfter <= draft.total),
    target =
      targets[
        (runtime.activityIndex * 3 +
          (dueReview?.targetIndex ?? draft.targetIndex)) %
          targets.length
      ],
    names = profile.notation === "flats" ? FLATS : SHARPS,
    rootQuestion = activity.id === "pentatonic.find-roots";
  return (
    <div className="fretboard-attempt">
      <div className="location-prompt">
        <small>
          FIND IT · {draft.correct}/{activity.target?.questions ?? 5} CORRECT
        </small>
        <b>
          String {target[0]} · Fret {target[1]}
        </b>
        <span>Choose on screen, then touch or play it on your guitar.</span>
      </div>
      <div className="lesson-answer-grid">
        {(rootQuestion ? ["Root A", "Other tone"] : names).map((name) => (
          <button onClick={() => answer(name)} key={name}>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

function StructuredAttempt({
  activity,
  runtime,
  metrics,
  change,
  submit,
  submitting,
}: {
  activity: LessonActivity;
  runtime: LessonRuntime;
  metrics: PerformanceMetric;
  change: (patch: Partial<PerformanceMetric>) => void;
  submit: () => void;
  submitting: boolean;
}) {
  const scale = runtime.pilot === "pentatonic";
  const [clock, setClock] = useState(Date.now());
  const targetSeconds = activity.target?.durationSeconds ?? 0;
  const elapsedSeconds = runtime.attemptStartedAt
    ? Math.max(0, Math.floor((clock - runtime.attemptStartedAt) / 1000))
    : 0;
  const minimumTimeMet = elapsedSeconds >= targetSeconds;
  useEffect(() => {
    if (!targetSeconds || minimumTimeMet) return;
    const timer = window.setInterval(() => setClock(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [targetSeconds, minimumTimeMet]);
  const reportResult = (result: "clean" | "rough" | "retry") =>
    change({
      cleanRepetitions:
        result === "clean"
          ? (activity.target?.cleanRepetitions ?? 1)
          : result === "rough"
            ? Math.max(0, (activity.target?.cleanRepetitions ?? 1) - 1)
            : 0,
      tempo: activity.target?.tempo ?? runtime.tempo,
      stopping:
        result === "clean" ? "never" : result === "rough" ? "once" : "several",
      steadyPulse: result === "clean",
    });
  return (
    <div
      className={`structured-attempt${activity.kind === "reflection" ? " reflection-attempt" : ""}`}
    >
      <div className="attempt-result-choices">
        <b>How did that playing attempt go?</b>
        <button onClick={() => reportResult("clean")}>Clean and steady</button>
        <button onClick={() => reportResult("rough")}>One rough spot</button>
        <button onClick={() => reportResult("retry")}>Not ready yet</button>
      </div>
      {targetSeconds > 0 && (
        <div className="attempt-time" role="status" aria-live="polite">
          <Clock />
          <span>
            {minimumTimeMet
              ? `${targetSeconds}-second playing target reached`
              : `Keep playing: ${elapsedSeconds} of ${targetSeconds} seconds`}
          </span>
        </div>
      )}
      <label className="playing-review-field">
        How much visual help did you use?
        <select
          value={metrics.diagramUse ?? "always"}
          onChange={(event) =>
            change({
              diagramUse: event.target.value as PerformanceMetric["diagramUse"],
            })
          }
        >
          <option value="always">Always</option>
          <option value="sometimes">Sometimes</option>
          <option value="never">Never</option>
        </select>
      </label>
      <label className="playing-review-field">
        Pain or excess tension
        <select
          value={metrics.pain ?? "none"}
          onChange={(event) =>
            change({ pain: event.target.value as PerformanceMetric["pain"] })
          }
        >
          <option value="none">None</option>
          <option value="mild">Mild — reduce effort</option>
          <option value="stop">Pain — stop practice</option>
        </select>
      </label>
      {activity.id.includes("weak-direction") && (
        <label>
          Weaker direction
          <input
            value={metrics.weakDirection ?? ""}
            placeholder="Example: G to C"
            onChange={(event) => change({ weakDirection: event.target.value })}
          />
        </label>
      )}
      {scale && (
        <div className="attempt-checks">
          <label>
            <input
              type="checkbox"
              checked={metrics.rootAware ?? false}
              onChange={(event) => change({ rootAware: event.target.checked })}
            />
            Named every root
          </label>
          {activity.id.includes("ascending") && (
            <label>
              <input
                type="checkbox"
                checked={metrics.ascending ?? false}
                onChange={(event) =>
                  change({ ascending: event.target.checked })
                }
              />
              Ascending complete
            </label>
          )}
          {activity.id.includes("descending") && (
            <label>
              <input
                type="checkbox"
                checked={metrics.descending ?? false}
                onChange={(event) =>
                  change({ descending: event.target.checked })
                }
              />
              Descending complete
            </label>
          )}
          {activity.id.includes("second-start") && (
            <label>
              <input
                type="checkbox"
                checked={metrics.secondStartingPoint ?? false}
                onChange={(event) =>
                  change({ secondStartingPoint: event.target.checked })
                }
              />
              Used second starting point
            </label>
          )}
          {activity.id.includes("phrase") && (
            <label>
              <input
                type="checkbox"
                checked={metrics.phraseResolved ?? false}
                onChange={(event) =>
                  change({ phraseResolved: event.target.checked })
                }
              />
              Phrase had a clear ending
            </label>
          )}
        </div>
      )}
      {activity.kind === "reflection" && (
        <label>
          Specific improvement for the next attempt
          <input
            value={metrics.reflection ?? ""}
            placeholder="Example: C to G stopped on bar 5"
            onChange={(event) => change({ reflection: event.target.value })}
          />
        </label>
      )}
      <p className="validation-copy">
        <b>Reported by you:</b>{" "}
        {activity.reported?.join(", ") || "attempt result"}. The app did not
        measure tone or cleanliness.
      </p>
      <button
        className="primary coach-primary"
        disabled={
          submitting ||
          !minimumTimeMet ||
          (activity.kind !== "reflection" &&
            metrics.cleanRepetitions === undefined) ||
          (activity.kind === "reflection" && !metrics.reflection?.trim())
        }
        onClick={submit}
      >
        {metrics.pain === "stop" ? "Stop safely" : "Evaluate attempt"}
      </button>
    </div>
  );
}

function RecordingAttempt({
  recording,
  status,
  evidence,
  setEvidence,
  start,
  stop,
  fallback,
  submit,
}: {
  recording: boolean;
  status: string;
  evidence: RecordingEvidence | null;
  setEvidence: (evidence: RecordingEvidence) => void;
  start: () => void;
  stop: () => void;
  fallback: () => void;
  submit: () => void;
}) {
  const patch = (patch: Partial<RecordingEvidence["rubric"]>) =>
    evidence &&
    setEvidence({ ...evidence, rubric: { ...evidence.rubric, ...patch } });
  return (
    <div className="recording-attempt">
      {!evidence && (
        <>
          <button
            className={recording ? "danger" : "primary"}
            onClick={recording ? stop : start}
          >
            <Mic /> {recording ? "Stop and save" : "Start recording"}
          </button>
          {status && <p>{status}</p>}
          {status.includes("unavailable") && (
            <button className="secondary" onClick={fallback}>
              Continue with self-review
            </button>
          )}
        </>
      )}
      {evidence && (
        <>
          <p>
            <b>Recorded evidence:</b>{" "}
            {evidence.durationMs
              ? `${Math.round(evidence.durationMs / 1000)} seconds stored locally.`
              : "Unrecorded take reviewed; no audio was stored or measured."}
          </p>
          <div className="recording-rubric">
            <label>
              <input
                type="checkbox"
                checked={evidence.rubric.rhythmSteady}
                onChange={(event) =>
                  patch({ rhythmSteady: event.target.checked })
                }
              />
              Rhythm stayed steady
            </label>
            <label>
              <input
                type="checkbox"
                checked={evidence.rubric.notesClean}
                onChange={(event) =>
                  patch({ notesClean: event.target.checked })
                }
              />
              Required notes were clean
            </label>
            <label>
              <input
                type="checkbox"
                checked={evidence.rubric.stopped}
                onChange={(event) => patch({ stopped: event.target.checked })}
              />
              I stopped during the take
            </label>
            <label>
              <input
                type="checkbox"
                checked={evidence.rubric.resolved}
                onChange={(event) => patch({ resolved: event.target.checked })}
              />
              The ending resolved clearly
            </label>
            <label>
              <input
                type="checkbox"
                checked={evidence.rubric.assistanceRequired}
                onChange={(event) =>
                  patch({ assistanceRequired: event.target.checked })
                }
              />
              I needed visual help
            </label>
            <label>
              Measure or moment to repair
              <input
                value={evidence.rubric.repairNote}
                onChange={(event) => patch({ repairNote: event.target.value })}
              />
            </label>
          </div>
          <button
            className="primary coach-primary"
            disabled={!evidence.rubric.repairNote.trim()}
            onClick={submit}
          >
            Save review
          </button>
        </>
      )}
    </div>
  );
}

function fallbackRecording(): RecordingEvidence {
  return {
    id: `external-${Date.now()}`,
    durationMs: 0,
    createdAt: Date.now(),
    rubric: {
      rhythmSteady: false,
      notesClean: false,
      stopped: false,
      resolved: false,
      assistanceRequired: false,
      repairNote: "",
    },
  };
}
