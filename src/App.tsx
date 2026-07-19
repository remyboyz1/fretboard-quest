import {
  Component,
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ErrorInfo,
  type ReactNode,
} from "react";
import {
  Home,
  Map,
  Gamepad2,
  ChartNoAxesColumnIncreasing,
  Settings as Cog,
  Flame,
  Zap,
  Trophy,
  ChevronRight,
  ChevronLeft,
  Lightbulb,
  Download,
  Upload,
  RotateCcw,
  X,
  Volume2,
  Vibrate,
  Accessibility,
  Target,
  Clock,
  CheckCircle2,
  Lock,
  Medal,
  Mic,
  MicOff,
  Music2,
  Trash2,
  Bell,
  BookOpen,
} from "lucide-react";
import {
  FLATS,
  SHARPS,
  fretboard,
  isNextHigherOctave,
  noteAt,
  type Position,
} from "./music";
import {
  achievements,
  initial,
  label,
  makeQuestions,
  masteryKey,
  sessionInsight,
  unlockedWorld,
  updateMastery,
  zoneOf,
  type Attempt,
  type Mode,
  type Profile,
  type Question,
  type SessionRecord,
} from "./engine";
import {
  diagnosticPlan,
  makeDailyCoach,
  repairActivities,
  startingPath,
  weeklyReview,
  type CoachSession,
  type Experience,
  type JournalEntry,
} from "./coach";
import { skillBreakdown } from "./progress";

const ProgressSystem = lazy(() =>
  import("./ProgressSystem").then((module) => ({
    default: module.ProgressSystem,
  })),
);
import {
  INTERVALS,
  SCALES,
  degreeAt,
  makeScaleExercise,
  scale,
  scaleNotes,
  scalePositions,
  type ScaleId,
} from "./theory";
import {
  CHORDS,
  bestVoiceLeading,
  chord,
  chordDegree,
  chordNotes,
  chordPositions,
  majorProgression,
  triadVoicings,
  voiceLeadingMovement,
  type ChordQuality,
} from "./harmony";
import {
  LocalMetronome,
  RHYTHMS,
  nextTempo,
  tapTempo,
  type Subdivision,
  type TimeSignature,
} from "./rhythm";
import {
  DEFAULT_PITCH_SETTINGS,
  LocalPitchDetector,
  midiToFrequency,
  microphoneSupport,
  validatesTarget,
  validatesStrictTarget,
  type AudioDetectionResult,
  type PitchDetectionSettings,
} from "./audio";
import {
  LocalBackingTrack,
  PROGRESSIONS,
  chordToneTargets,
  generateConstraint,
  parseCustomProgression,
  progressionChords,
  suggestedScale,
  type BackingStyle,
  type ImprovConstraint,
} from "./improv";
import {
  LocalPracticeRecorder,
  SECTION_NAMES,
  SECTION_STATUSES,
  createSong,
  deleteRecordingBlob,
  formatBytes,
  getRecordingBlob,
  newSection,
  recordingStorageBytes,
  saveRecordingBlob,
  updateSong,
  type PracticeRecording,
  type SongProject,
} from "./songs";
import {
  followUpDue,
  localDateKey,
  monthlyReviewDue,
  nextReminder,
  notificationSupport,
  permissionLabel,
  reminderDue,
  weeklyReviewDue,
  type NotificationSettings,
} from "./reminders";
import {
  clearDraft,
  load,
  loadDraft,
  normalizeImport,
  recover,
  save,
  saveDraft,
  shouldRecover,
  validateImport,
  type SessionDraft,
} from "./store";
const CatalogView = lazy(() =>
  import("./CatalogView").then((module) => ({ default: module.CatalogView })),
);
const SongWorkflowHub = lazy(() =>
  import("./SongWorkflowHub").then((module) => ({
    default: module.SongWorkflowHub,
  })),
);
const SettingsSystem = lazy(() =>
  import("./SettingsSystem").then((module) => ({
    default: module.SettingsSystem,
  })),
);
type Page = "home" | "learn" | "practice" | "songs" | "progress" | "settings";
const PAGES: Page[] = [
  "home",
  "learn",
  "practice",
  "songs",
  "progress",
  "settings",
];
const pageFromHash = (): Page => {
  const hash = location.hash.slice(1) as Page;
  return PAGES.includes(hash) ? hash : "home";
};
interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
}
export class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Fretboard Quest recovered", error, info.componentStack);
  }
  render() {
    return this.state.failed ? (
      <main className="error-state">
        <div className="brand-mark">FQ</div>
        <h1>Let’s retune the app</h1>
        <p>
          Your progress is safe. Reload to continue from the latest checkpoint.
        </p>
        <button className="primary" onClick={() => location.reload()}>
          <RotateCcw /> Reload Fretboard Quest
        </button>
      </main>
    ) : (
      this.props.children
    );
  }
}
type Config = {
  mode: Mode;
  string?: number;
  zone?: number;
  strings?: number[];
  fretFrom?: number;
  fretTo?: number;
  naturalOnly?: boolean;
  count?: number;
  timed?: boolean;
  markers?: boolean;
};
const noteLabels = (p: Profile) => (p.notation === "flats" ? FLATS : SHARPS);
function tone(ok: boolean, profile: Profile) {
  if (profile.haptics && navigator.vibrate)
    navigator.vibrate(ok ? 25 : [30, 30, 30]);
  if (!profile.sound) return;
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return;
  const c = new A(),
    o = c.createOscillator(),
    g = c.createGain();
  o.frequency.value = ok ? 660 : 190;
  g.gain.value = 0.035;
  o.connect(g);
  g.connect(c.destination);
  o.start();
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.16);
  o.stop(c.currentTime + 0.16);
}
declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}
function Fretboard({
  profile,
  highlight,
  onTap,
  windowStart = 0,
  windowSize = 4,
  onWindowChange,
  status,
  selected = [],
  emphasized = [],
  displayLabel,
}: {
  profile: Profile;
  highlight?: Position;
  onTap?: (p: Position) => void;
  windowStart?: number;
  windowSize?: number;
  onWindowChange?: (start: number) => void;
  status?: "correct" | "wrong";
  selected?: string[];
  emphasized?: string[];
  displayLabel?: (position: Position) => string;
}) {
  /* lesson data belongs to Learn, not the fretboard
  const [lesson,setLesson]=useState(0);
  const lessons=[
    ["String numbering","String 1 is the thinnest, highest E. String 6 is the thickest, lowest E."],
    ["Half and whole steps","One fret is a half step. Two frets make a whole step."],
    ["B–C and E–F","These natural-note pairs are adjacent, with no sharp or flat between them."],
    ["Sharps, flats and enharmonics","C♯ and D♭ are two names for the same pitch class."],
    ["Fret 12 octave","Every string repeats its open note twelve frets higher, one octave up."],
    ["Common octave shapes","A note often repeats two strings higher and two frets forward; the B string shifts the shape."],
  ];
  */
  const end = Math.min(profile.maxFret, windowStart + windowSize),
    cells = fretboard(profile.maxFret, profile.notation).filter(
      (p) => p.fret >= windowStart && p.fret <= end,
    );
  const touch = useRef(0);
  return (
    <section className="neck-shell">
      {onWindowChange && (
        <div className="neck-nav">
          <button
            disabled={windowStart === 0}
            onClick={() =>
              onWindowChange(Math.max(0, windowStart - windowSize))
            }
            aria-label="Previous fret section"
          >
            <ChevronLeft />
          </button>
          <span>
            Frets {windowStart}–{end}
            <i>
              <em
                style={{
                  left: `${(windowStart / profile.maxFret) * 100}%`,
                  width: `${Math.max(12, (windowSize / profile.maxFret) * 100)}%`,
                }}
              />
            </i>
          </span>
          <button
            disabled={end === profile.maxFret}
            onClick={() =>
              onWindowChange(
                Math.min(
                  profile.maxFret - windowSize,
                  windowStart + windowSize,
                ),
              )
            }
            aria-label="Next fret section"
          >
            <ChevronRight />
          </button>
        </div>
      )}
      <div
        className={"fretboard " + (profile.leftHanded ? "lefty" : "")}
        style={{ "--frets": end - windowStart + 1 } as CSSProperties}
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const d = e.changedTouches[0].clientX - touch.current;
          if (onWindowChange && Math.abs(d) > 45)
            onWindowChange(
              Math.max(
                0,
                Math.min(
                  profile.maxFret - windowSize,
                  windowStart + (d < 0 ? windowSize : -windowSize),
                ),
              ),
            );
        }}
        role="grid"
        aria-label={
          highlight
            ? `String ${highlight.string}, fret ${highlight.fret} is highlighted as ${highlight.note}`
            : `Interactive frets ${windowStart} through ${end}`
        }
      >
        <div className="fret-head">
          <span>String</span>
          {Array.from({ length: end - windowStart + 1 }, (_, i) => (
            <span key={i}>{i + windowStart || "Open"}</span>
          ))}
        </div>
        {[1, 2, 3, 4, 5, 6].map((s) => (
          <div className="string" role="row" key={s}>
            <b>{noteAt(s, 0, profile.notation)}</b>
            {cells
              .filter((p) => p.string === s)
              .map((p) => {
                const active =
                    highlight?.id === p.id || selected.includes(p.id),
                  emphasizedNote = active && emphasized.includes(p.id),
                  scaleTone = active && emphasized.length > 0;
                return (
                  <button
                    role="gridcell"
                    key={p.id}
                    aria-label={`String ${s}, fret ${p.fret}${active ? `, selected ${p.note}` : ""}${emphasizedNote ? ", root note" : ""}`}
                    onClick={() => onTap?.(p)}
                    className={`${active ? "active " : ""}${scaleTone ? "scale-tone " : ""}${emphasizedNote ? "root-note " : ""}${active && status ? status : ""}`}
                  >
                    <i>{active ? (displayLabel?.(p) ?? p.note) : ""}</i>
                    {profile.markers &&
                      [3, 5, 7, 9, 12, 15, 17, 19, 21, 24].includes(p.fret) && (
                        <em>•</em>
                      )}
                  </button>
                );
              })}
          </div>
        ))}
      </div>
    </section>
  );
}
function Diagnostic({
  profile,
  done,
  back,
}: {
  profile: Profile;
  done: (p: Profile) => void;
  back: () => void;
}) {
  const diagnostic = diagnosticPlan(profile.coach.profile),
    markerQuestions = Math.round(diagnostic.count * diagnostic.markerRatio),
    qs = useMemo(
      () =>
        makeQuestions(profile, {
          mode: "name",
          count: diagnostic.count,
          seed: 19,
          diagnostic: true,
          fretTo: diagnostic.fretTo,
        }),
      [],
    ),
    [i, setI] = useState(0),
    [correct, setCorrect] = useState(0),
    [started, setStarted] = useState(Date.now()),
    [begun, setBegun] = useState(false),
    [completedProfile, setCompletedProfile] = useState<Profile | null>(null),
    [result, setResult] = useState<{
      correct: number;
      average: number;
      weakString: number;
      markerReady: boolean;
    } | null>(null),
    [signals, setSignals] = useState<
      {
        string: number;
        zone: number;
        correct: boolean;
        ms: number;
        markers: boolean;
      }[]
    >([]),
    q = qs[i];
  function answer(pitch: number) {
    const ok = pitch === q.targetPitch;
    const nextSignals = [
      ...signals,
      {
        string: q.position.string,
        zone: zoneOf(q.position.fret),
        correct: ok,
        ms: Date.now() - started,
        markers: i < markerQuestions,
      },
    ];
    setSignals(nextSignals);
    if (ok) setCorrect(correct + 1);
    if (i + 1 < qs.length) {
      setI(i + 1);
      setStarted(Date.now());
    } else {
      const totalCorrect = correct + (ok ? 1 : 0),
        accuracy = totalCorrect / qs.length,
        level = accuracy >= 0.75 ? 30 : accuracy >= 0.4 ? 16 : 4;
      const weakString = [1, 2, 3, 4, 5, 6]
        .map((string) => ({
          string,
          accuracy:
            nextSignals.filter((x) => x.string === string && x.correct).length /
            Math.max(1, nextSignals.filter((x) => x.string === string).length),
        }))
        .sort((a, b) => a.accuracy - b.accuracy)[0].string;
      const marked = nextSignals.filter((x) => x.markers),
        hidden = nextSignals.filter((x) => !x.markers),
        markerAccuracy =
          marked.filter((x) => x.correct).length / Math.max(1, marked.length),
        hiddenAccuracy =
          hidden.filter((x) => x.correct).length / Math.max(1, hidden.length);
      const average =
        Math.round(
          nextSignals.reduce((a, x) => a + x.ms, 0) / nextSignals.length / 100,
        ) / 10;
      const report = `Starting profile: ${totalCorrect}/${qs.length} correct at ${average}s average. String ${weakString} needs the earliest review. ${hidden.length && hiddenAccuracy + 0.15 < markerAccuracy ? "Recall drops when markers disappear, so landmarks will fade gradually." : "Your current landmark recall is ready for the selected starting path."}`;
      const mastery = Object.fromEntries(
        qs.map((x) => [
          masteryKey(x.position, "name", true),
          {
            score: level,
            correct: 0,
            wrong: 0,
            streak: 0,
            last: 0,
            due: Date.now(),
            avgMs: 0,
            sessions: 0,
            lastSession: "diagnostic",
            hints: 0,
            markerFreeCorrect: 0,
          },
        ]),
      );
      const nextProfile = {
        ...profile,
        diagnosed: true,
        diagnosticReport: report,
        mastery: { ...profile.mastery, ...mastery },
      };
      setCompletedProfile(nextProfile);
      setResult({
        correct: totalCorrect,
        average,
        weakString,
        markerReady: !hidden.length || hiddenAccuracy + 0.15 >= markerAccuracy,
      });
    }
  }
  if (!begun)
    return (
      <main className="diagnostic-welcome">
        <div className="screen-nav">
          <button onClick={back}>
            <ChevronLeft /> Back to setup
          </button>
        </div>
        <p className="eyebrow">FOUNDATION CHECK</p>
        <h1>Let’s find the right starting point</h1>
        <p className="muted">
          This is not a pass-or-fail test. It keeps early lessons useful and
          prevents you from repeating material you already know.
        </p>
        <section className="foundation-summary">
          <div>
            <Target />
            <b>{diagnostic.count} note prompts</b>
            <small>
              Adjusted for{" "}
              {profile.coach.profile.experience.replaceAll("-", " ")}
            </small>
          </div>
          <div>
            <Map />
            <b>Frets 0–{diagnostic.fretTo}</b>
            <small>Open strings and useful landmarks</small>
          </div>
          <div>
            <Clock />
            <b>About {Math.max(1, Math.ceil(diagnostic.count / 6))} minutes</b>
            <small>Accuracy and comfortable recall speed</small>
          </div>
        </section>
        <div className="diagnostic-tips">
          <b>Before you begin</b>
          <p>
            Choose the answer you genuinely recognize—guessing only makes the
            first plan less useful.
          </p>
          <p>
            Markers fade gradually based on the experience level you selected.
          </p>
        </div>
        <button
          className="primary"
          onClick={() => {
            setStarted(Date.now());
            setBegun(true);
          }}
        >
          Begin foundation check <ChevronRight />
        </button>
      </main>
    );
  if (result && completedProfile)
    return (
      <main className="diagnostic-result">
        <CheckCircle2 />
        <p className="eyebrow">FOUNDATION CHECK COMPLETE</p>
        <h1>Your starting point is ready</h1>
        <div className="result-grid">
          <span>
            <b>
              {result.correct}/{diagnostic.count}
            </b>
            <small>notes recognized</small>
          </span>
          <span>
            <b>{result.average}s</b>
            <small>average response</small>
          </span>
          <span>
            <b>String {result.weakString}</b>
            <small>first review focus</small>
          </span>
        </div>
        <section className="foundation-next">
          <h2>{startingPath(profile.coach.profile).title}</h2>
          <p>{completedProfile.diagnosticReport}</p>
          <small>
            {result.markerReady
              ? "You’re ready for mixed landmark and marker-free recall."
              : "Markers will fade gradually while your recall becomes more secure."}
          </small>
        </section>
        <button className="primary" onClick={() => done(completedProfile)}>
          Start my personalized path <ChevronRight />
        </button>
      </main>
    );
  return (
    <main className="session">
      <div className="screen-nav">
        <button onClick={back}>
          <ChevronLeft /> Back to setup
        </button>
      </div>
      <p className="eyebrow">
        {diagnostic.label.toUpperCase()} · {i + 1}/{qs.length}
      </p>
      <h1>What note is this?</h1>
      <p className="muted">
        {i < markerQuestions
          ? "Use the fret markers as landmarks."
          : "Markers are hidden now—answer from your own neck map."}
      </p>
      <div
        className="diagnostic-progress"
        role="progressbar"
        aria-label="Foundation check progress"
        aria-valuemin={0}
        aria-valuemax={qs.length}
        aria-valuenow={i}
      >
        <i style={{ width: `${(i / qs.length) * 100}%` }} />
      </div>
      <Fretboard
        profile={{ ...profile, markers: i < markerQuestions }}
        highlight={q.position}
        windowStart={Math.floor(q.position.fret / 4) * 4}
      />
      <div className="answers">
        {q.choices.map((p) => (
          <button onClick={() => answer(p)} key={p}>
            {noteLabels(profile)[p]}
          </button>
        ))}
      </div>
    </main>
  );
}
function feedback(q: Question, chosen: number) {
  const open = noteAt(q.position.string, 0);
  if (q.position.fret === 1 && ["C", "F"].includes(q.position.note))
    return `${q.position.note} is adjacent to ${open}; B–C and E–F have no accidental between them.`;
  if (q.position.fret === 12)
    return `${q.position.note} repeats the open string one octave higher at fret 12.`;
  return `This is ${q.position.note}: move ${q.position.fret} half step${q.position.fret === 1 ? "" : "s"} from open ${open}. You chose ${SHARPS[chosen]}.`;
}
function Summary({
  record,
  home,
  retry,
}: {
  record: SessionRecord;
  home: () => void;
  retry: () => void;
}) {
  return (
    <main className="summary">
      <div className="summary-icon">
        <Medal />
      </div>
      <p className="eyebrow">
        {record.mode === "survival"
          ? "SURVIVAL RUN COMPLETE"
          : "QUEST COMPLETE"}
      </p>
      <h1>{record.accuracy >= 90 ? "Excellent recall" : "Useful progress"}</h1>
      <div className="summary-grid">
        <span>
          <b>{record.accuracy}%</b>
          <small>Accuracy</small>
        </span>
        <span>
          <b>{(record.avgMs / 1000).toFixed(1)}s</b>
          <small>Average</small>
        </span>
        <span>
          <b>{record.bestStreak}</b>
          <small>Best streak</small>
        </span>
        <span>
          <b>+{record.xp}</b>
          <small>XP earned</small>
        </span>
      </div>
      <section className="insight">
        <Lightbulb />
        <div>
          <b>Learning insight</b>
          <p>{record.insight}</p>
        </div>
      </section>
      <div className="result-actions">
        <button className="primary" onClick={retry}>
          <RotateCcw /> Try again
        </button>
        <button className="secondary" onClick={home}>
          <Home /> Home
        </button>
      </div>
    </main>
  );
}
function Session({
  profile,
  setProfile,
  config,
  exit,
  retry,
  resume,
}: {
  profile: Profile;
  setProfile: (p: Profile) => void;
  config: Config;
  exit: () => void;
  retry: () => void;
  resume?: SessionDraft | null;
}) {
  const id = useMemo(() => `session-${resume?.started ?? Date.now()}`, []),
    base = useMemo(
      () =>
        makeQuestions(profile, {
          mode: config.mode,
          count: config.count ?? Math.max(8, profile.dailyMinutes * 2),
          seed: Date.now() % 100000,
          string: config.string,
          zone: config.zone,
          strings: config.strings,
          fretFrom: config.fretFrom,
          fretTo: config.fretTo,
          naturalOnly: config.naturalOnly,
        }),
      [],
    ),
    [queue, setQueue] = useState(resume?.queue ?? base),
    [i, setI] = useState(resume?.index ?? 0),
    [start, setStart] = useState(Date.now()),
    [result, setResult] = useState<"correct" | "wrong">(),
    [chosen, setChosen] = useState(-1),
    [attempts, setAttempts] = useState<Attempt[]>(resume?.attempts ?? []),
    [hints, setHints] = useState(0),
    [selected, setSelected] = useState<string[]>(resume?.selected ?? []),
    [hearts, setHearts] = useState(resume?.hearts ?? 3),
    [remaining, setRemaining] = useState(8),
    [difficulty, setDifficulty] = useState(2),
    [adaptation, setAdaptation] = useState(""),
    [neckStart, setNeckStart] = useState(0),
    [landscape, setLandscape] = useState(
      matchMedia("(orientation: landscape)").matches,
    ),
    [summary, setSummary] = useState<SessionRecord>();
  const q = queue[i],
    questionWindow = Math.min(
      profile.maxFret - 4,
      Math.max(0, Math.floor(q.position.fret / 4) * 4),
    );
  useEffect(() => setNeckStart(questionWindow), [i]);
  useEffect(() => {
    const media = matchMedia("(orientation: landscape)");
    const change = () => {
      setLandscape(media.matches);
      if (media.matches) setNeckStart(0);
    };
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (!summary)
      saveDraft({
        version: 1,
        config,
        queue,
        index: i,
        attempts,
        selected,
        started: Number(id.split("-")[1]),
        hearts,
      });
  }, [queue, i, attempts, selected, hearts, summary]);
  useEffect(() => {
    if (!config.timed || result) return;
    setRemaining(8);
    const timer = setInterval(
      () =>
        setRemaining((value) => {
          if (value <= 1) {
            clearInterval(timer);
            answer(false, -1);
            return 0;
          }
          return value - 1;
        }),
      1000,
    );
    return () => clearInterval(timer);
  }, [i, result, config.timed]);
  function finish(list: Attempt[], p: Profile) {
    const accuracy = Math.round(
        (list.filter((a) => a.correct).length / list.length) * 100,
      ),
      avgMs = Math.round(list.reduce((a, x) => a + x.ms, 0) / list.length);
    let run = 0,
      best = 0;
    for (const a of list) {
      run = a.correct ? run + 1 : 0;
      best = Math.max(best, run);
    }
    const rec: SessionRecord = {
      id,
      mode: config.mode,
      started: Number(id.split("-")[1]),
      ended: Date.now(),
      attempts: list,
      accuracy,
      avgMs,
      bestStreak: best,
      xp: list.reduce((a, x) => a + (x.correct ? 10 : 2), 0),
      insight: sessionInsight(list, p),
    };
    setProfile({
      ...p,
      sessions: [...p.sessions.slice(-29), rec],
      achievements: achievements(p),
    });
    setSummary(rec);
    clearDraft();
  }
  function answer(ok: boolean, pitch: number) {
    if (result) return;
    const ms = Date.now() - start,
      key = masteryKey(
        q.position,
        config.mode,
        config.markers ?? profile.markers,
      ),
      attempt = {
        questionId: q.id,
        key,
        correct: ok,
        ms,
        hints,
        answerPitch: pitch,
        at: Date.now(),
      },
      list = [...attempts, attempt],
      m = updateMastery(
        profile.mastery[key],
        ok,
        ms,
        hints,
        id,
        config.markers ?? profile.markers,
      ),
      p = {
        ...profile,
        xp: profile.xp + (ok ? 10 : 2),
        answered: profile.answered + 1,
        correct: profile.correct + (ok ? 1 : 0),
        mastery: { ...profile.mastery, [key]: m },
      };
    tone(ok, profile);
    setProfile(p);
    setAttempts(list);
    setChosen(pitch);
    setResult(ok ? "correct" : "wrong");
    const recent = list.slice(-4),
      recentCorrect = recent.filter((x) => x.correct).length;
    if (recent.length >= 3 && recentCorrect >= 3 && difficulty < 5) {
      setDifficulty(difficulty + 1);
      setAdaptation(
        difficulty >= 3
          ? "Strong recall: fret markers are fading for the next challenge."
          : "Strong recall: answer support is reducing slightly.",
      );
    } else if (recent.length >= 2 && recentCorrect <= 1 && difficulty > 1) {
      setDifficulty(difficulty - 1);
      setAdaptation(
        "Let’s narrow the challenge and keep the next recall supportive.",
      );
    }
    if (config.mode === "survival" && !ok) {
      const remaining = hearts - 1;
      setHearts(remaining);
      if (remaining <= 0) {
        setTimeout(() => finish(list, p), 500);
        return;
      }
    }
    if (
      !ok &&
      i + 4 < queue.length &&
      !queue.some((x, n) => n > i && x.id === q.id + "-retry")
    ) {
      const copy = { ...q, id: q.id + "-retry", phase: "retry" as const };
      setQueue([...queue.slice(0, i + 4), copy, ...queue.slice(i + 4)]);
    }
    setTimeout(() => {
      if (i === queue.length - 1) finish(list, p);
      else {
        setI(i + 1);
        setStart(Date.now());
        setResult(undefined);
        setHints(0);
        setChosen(-1);
        setSelected([]);
      }
    }, 850);
  }
  function tap(p: Position) {
    if (result) return;
    if (config.mode === "hunt") {
      const next = selected.includes(p.id)
        ? selected.filter((x) => x !== p.id)
        : [...selected, p.id];
      setSelected(next);
    } else if (config.mode === "octave") {
      answer(
        p.id !== q.position.id && isNextHigherOctave(q.position, p),
        p.pitch,
      );
    } else answer(p.pitch === q.targetPitch, p.pitch);
  }
  if (summary) return <Summary record={summary} home={exit} retry={retry} />;
  const isSequence = config.mode === "string" && i % 3 === 2;
  const title =
    config.mode === "string"
      ? isSequence
        ? "Which note completes the sequence?"
        : `Name notes ${queue[0].position.fret <= queue.at(-1)!.position.fret ? "up" : "down"} string ${q.position.string}`
      : config.mode === "name" || config.mode === "zone"
        ? "What note is highlighted?"
        : config.mode === "hunt"
          ? `Find all ${q.allPositions?.length} ${noteLabels(profile)[q.targetPitch]} notes`
          : config.mode === "octave"
            ? `Find the next higher octave of ${q.position.note}`
            : `Find ${noteLabels(profile)[q.targetPitch]}`;
  return (
    <main className="session">
      <header>
        <button
          className="session-exit"
          onClick={() =>
            confirm(
              "Leave this unfinished session? Your completed answers are already safe.",
            ) && exit()
          }
          aria-label="Exit session and return home"
        >
          <ChevronLeft /> <span>Exit</span>
        </button>
        <div className="session-progress">
          <i style={{ width: `${(i / queue.length) * 100}%` }} />
        </div>
        <b>
          {i + 1}/{queue.length}
        </b>
      </header>
      <p className="eyebrow">
        {q.phase.toUpperCase()} · {config.mode.toUpperCase()}
      </p>
      {config.mode === "survival" && (
        <div className="hearts" aria-label={`${hearts} hearts remaining`}>
          {"♥".repeat(hearts)}
        </div>
      )}
      <h1>{title}</h1>
      {isSequence && (
        <div className="note-sequence">
          <span>
            {noteAt(
              q.position.string,
              Math.max(0, q.position.fret - 1),
              profile.notation,
            )}
          </span>
          <b>?</b>
          <span>
            {noteAt(
              q.position.string,
              Math.min(profile.maxFret, q.position.fret + 1),
              profile.notation,
            )}
          </span>
        </div>
      )}
      {config.timed && (
        <div className={`timer ${remaining <= 3 ? "urgent" : ""}`}>
          <Clock /> {remaining}s
        </div>
      )}
      <p className="muted">
        {config.mode === "name" ||
        config.mode === "string" ||
        config.mode === "zone"
          ? `String ${q.position.string} · Fret ${q.position.fret}`
          : config.mode === "hunt"
            ? `${selected.length} selected of ${q.allPositions?.length ?? 0}`
            : "Tap a matching position"}
      </p>
      <Fretboard
        profile={{
          ...profile,
          markers: (config.markers ?? profile.markers) && difficulty < 4,
        }}
        highlight={
          config.mode === "name" ||
          (config.mode === "string" && !isSequence) ||
          config.mode === "zone" ||
          result
            ? q.position
            : undefined
        }
        onTap={tap}
        windowStart={neckStart}
        windowSize={landscape ? Math.min(12, profile.maxFret) : 4}
        onWindowChange={setNeckStart}
        status={result}
        selected={selected}
      />
      {adaptation && (
        <div className="adaptation" role="status">
          {adaptation}
        </div>
      )}
      {config.mode === "hunt" && (
        <button
          className="primary hunt-submit"
          disabled={!selected.length || !!result}
          onClick={() =>
            answer(
              selected.length === q.allPositions?.length &&
                selected.every((id) =>
                  q.allPositions?.some((x) => x.id === id),
                ),
              q.targetPitch,
            )
          }
        >
          Submit {selected.length} position{selected.length === 1 ? "" : "s"}
        </button>
      )}
      {config.mode === "name" ||
      config.mode === "string" ||
      config.mode === "zone" ? (
        <div className="answers">
          {(difficulty <= 1
            ? [
                q.targetPitch,
                ...q.choices.filter((x) => x !== q.targetPitch),
              ].slice(0, 3)
            : q.choices
          ).map((p) => (
            <button
              disabled={!!result}
              onClick={() => answer(p === q.targetPitch, p)}
              key={p}
            >
              {noteLabels(profile)[p]}
            </button>
          ))}
        </div>
      ) : null}
      <button className="hint" onClick={() => setHints(Math.min(4, hints + 1))}>
        <Lightbulb />{" "}
        {hints === 0
          ? "Hint"
          : hints === 1
            ? `Open string: ${noteAt(q.position.string, 0, profile.notation)}`
            : hints === 2
              ? `Nearest anchor: fret ${q.position.fret >= 7 ? 7 : 5}`
              : hints === 3
                ? `${q.position.fret} chromatic steps from open`
                : q.position.note}
      </button>
      <div aria-live="polite">
        {result && (
          <div className={"feedback " + result}>
            {result === "correct"
              ? config.mode === "octave"
                ? `Correct higher octave: exactly 12 semitones above the source. Notice how the shape shifts when it crosses the B string.`
                : config.mode === "string"
                  ? `Correct · step ${i + 1} of ${queue.length} along string ${q.position.string}`
                  : `Correct · ${(attempts.at(-1)?.ms ?? 0) / 1000}s`
              : config.mode === "hunt"
                ? `Not complete yet. ${q.allPositions?.filter((position) => !selected.includes(position.id)).length ?? 0} correct position(s) were still missing. Review each fret window before the retry.`
                : feedback(q, chosen)}
          </div>
        )}
      </div>
    </main>
  );
}
function CoachSetup({
  profile,
  done,
}: {
  profile: Profile;
  done: (p: Profile) => void;
}) {
  const [guitar, setGuitar] = useState(profile.coach.profile),
    [notation, setNotation] = useState(profile.notation),
    [dailyMinutes, setDailyMinutes] = useState(profile.dailyMinutes),
    [naturalFirst, setNaturalFirst] = useState(profile.naturalFirst);
  const goals = [
    "Learn the fretboard",
    "Play songs",
    "Play lead guitar",
    "Improve rhythm",
    "Improvise solos",
    "Learn worship guitar",
    "Play by ear",
    "Understand theory",
  ];
  const styles = [
    "Worship",
    "Rock",
    "Blues",
    "Pop",
    "Gospel",
    "R&B",
    "Jazz",
    "Country",
    "Acoustic",
  ];
  const toggle = (list: string[], value: string) =>
      list.includes(value) ? list.filter((x) => x !== value) : [...list, value],
    path = startingPath(guitar),
    diagnostic = diagnosticPlan(guitar);
  return (
    <main className="coach-setup">
      <p className="eyebrow">PERSONAL GUITAR COACH</p>
      <h1>Shape your practice plan</h1>
      <p className="muted">
        This stays on your device and can be changed later.
      </p>
      <label>
        Experience
        <select
          value={guitar.experience}
          onChange={(e) =>
            setGuitar({ ...guitar, experience: e.target.value as Experience })
          }
        >
          {[
            "complete-beginner",
            "beginner",
            "early-intermediate",
            "intermediate",
            "advanced",
          ].map((x) => (
            <option key={x} value={x}>
              {x.replaceAll("-", " ")}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend>Main goals</legend>
        <div className="choice-cloud">
          {goals.map((x) => (
            <button
              className={guitar.goals.includes(x) ? "selected" : ""}
              onClick={() =>
                setGuitar({ ...guitar, goals: toggle(guitar.goals, x) })
              }
              key={x}
            >
              {x}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Preferred styles</legend>
        <div className="choice-cloud">
          {styles.map((x) => (
            <button
              className={guitar.styles.includes(x) ? "selected" : ""}
              onClick={() =>
                setGuitar({ ...guitar, styles: toggle(guitar.styles, x) })
              }
              key={x}
            >
              {x}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="setup-grid">
        <label>
          Instrument
          <select
            value={guitar.instrument}
            onChange={(e) =>
              setGuitar({
                ...guitar,
                instrument: e.target.value as typeof guitar.instrument,
              })
            }
          >
            <option value="acoustic">Acoustic</option>
            <option value="electric">Electric</option>
            <option value="both">Both</option>
          </select>
        </label>
        <label>
          Tuning
          <select
            value={guitar.tuning}
            onChange={(e) => setGuitar({ ...guitar, tuning: e.target.value })}
          >
            <option>Standard</option>
            <option>Drop D</option>
            <option>Half-step down</option>
            <option>DADGAD</option>
          </select>
        </label>
      </div>
      <fieldset>
        <legend>Learning preferences</legend>
        <div className="setup-grid">
          <label>
            Note spelling
            <select
              value={notation}
              onChange={(e) =>
                setNotation(e.target.value as Profile["notation"])
              }
            >
              <option value="sharps">Sharps</option>
              <option value="flats">Flats</option>
              <option value="both">Both</option>
            </select>
          </label>
          <label>
            Daily practice goal
            <select
              value={dailyMinutes}
              onChange={(e) => setDailyMinutes(Number(e.target.value))}
            >
              <option value={3}>3 minutes</option>
              <option value={5}>5 minutes</option>
              <option value={10}>10 minutes</option>
              <option value={15}>15 minutes</option>
            </select>
          </label>
          <label>
            Starting note set
            <select
              value={naturalFirst ? "natural" : "all"}
              onChange={(e) => setNaturalFirst(e.target.value === "natural")}
            >
              <option value="natural">Natural notes first</option>
              <option value="all">All 12 notes</option>
            </select>
          </label>
        </div>
      </fieldset>
      <fieldset>
        <legend>I can already…</legend>
        <div className="choice-cloud">
          {[
            "Tune the guitar",
            "Read chord diagrams",
            "Play open chords",
            "Play barre chords",
            "Play scales",
            "Use a metronome",
            "Play full songs",
            "Improvise",
          ].map((x) => (
            <button
              className={guitar.selfAssessment[x] ? "selected" : ""}
              onClick={() =>
                setGuitar({
                  ...guitar,
                  selfAssessment: {
                    ...guitar.selfAssessment,
                    [x]: !guitar.selfAssessment[x],
                  },
                })
              }
              key={x}
            >
              {x}
            </button>
          ))}
        </div>
      </fieldset>
      <section className="setup-preview" aria-live="polite">
        <p className="eyebrow">YOUR STARTING PATH</p>
        <h2>{path.title}</h2>
        <p>{path.summary}</p>
        <div className="quest-meta">
          <span>{diagnostic.count}-note baseline</span>
          <span>Frets 0–{diagnostic.fretTo}</span>
          <span>{path.rhythm}</span>
        </div>
        <p className="muted">
          First progression: {path.progression}. {path.techniqueAdvice}
        </p>
      </section>
      <button
        className="primary"
        disabled={!guitar.goals.length}
        onClick={() =>
          done({
            ...profile,
            onboarded: true,
            notation,
            dailyMinutes,
            naturalFirst,
            leftHanded: guitar.handedness === "left",
            coach: { ...profile.coach, profile: { ...guitar, complete: true } },
          })
        }
      >
        Create my practice plan <ChevronRight />
      </button>
    </main>
  );
}
function PracticeTimer({
  minutes,
  onDone,
}: {
  minutes: number;
  onDone: () => void;
}) {
  const [seconds, setSeconds] = useState(minutes * 60),
    [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(
      () =>
        setSeconds((s) => {
          if (s <= 1) {
            clearInterval(id);
            setRunning(false);
            onDone();
            return 0;
          }
          return s - 1;
        }),
      1000,
    );
    return () => clearInterval(id);
  }, [running]);
  return (
    <div className="practice-timer">
      <strong>
        {String(Math.floor(seconds / 60)).padStart(2, "0")}:
        {String(seconds % 60).padStart(2, "0")}
      </strong>
      <button onClick={() => setRunning(!running)}>
        {running ? "Pause" : "Start"}
      </button>
      <button onClick={() => setSeconds(minutes * 60)}>Reset</button>
    </div>
  );
}
function TodayCoach({
  profile,
  setProfile,
  startFretboard,
}: {
  profile: Profile;
  setProfile: (p: Profile) => void;
  startFretboard: () => void;
}) {
  const buildPlan = (available: number, focus = "balanced") => {
    if (focus === "balanced" && profile.coach.songPracticeQueue) {
      const queued = profile.coach.songPracticeQueue;
      return {
        id: `song-plan-${queued.createdAt}`,
        date: Date.now(),
        minutes: queued.blocks.reduce((sum, block) => sum + block.minutes, 0),
        focus: "song",
        activities: queued.blocks.map((block) => ({
          id: `song-${block.id}`,
          skill: "song" as const,
          title: `${queued.songTitle} · ${block.title}`,
          minutes: block.minutes,
          instruction: block.instruction,
          success:
            block.type === "performance"
              ? "Complete the full form without restarting."
              : "Complete the block with steady time and deliberate recovery.",
          completed: false,
        })),
        completed: false,
      };
    }
    const weakest = Object.entries(skillBreakdown(profile)).sort(
        (a, b) => a[1] - b[1],
      )[0]?.[0],
      adaptiveFocus =
        focus === "balanced"
          ? weakest === "songs" || weakest === "performance"
            ? "song"
            : weakest
          : focus,
      generated = makeDailyCoach(
        available,
        profile.coach.profile,
        Date.now(),
        adaptiveFocus,
      ),
      song = profile.coach.songs.find((project) =>
        project.sections.some(
          (section) => section.difficult || section.status !== "ready",
        ),
      ),
      section = song?.sections.find(
        (item) => item.difficult || item.status !== "ready",
      );
    if (!song || !section) return generated;
    return {
      ...generated,
      activities: generated.activities.map((activity) =>
        activity.skill === "song"
          ? {
              ...activity,
              title: `${song.title} · ${section.name}`,
              instruction: `Loop ${section.name} for ${section.loopSeconds} seconds at ${song.tempo} BPM. ${section.chords ? `Chords: ${section.chords}.` : "Use your saved chord notes."}`,
              success: "The section stays in time through two complete loops.",
            }
          : activity,
      ),
    };
  };
  const [minutes, setMinutes] = useState(profile.dailyMinutes),
    [routine, setRoutine] = useState("balanced"),
    [plan, setPlan] = useState<CoachSession>(() =>
      buildPlan(profile.dailyMinutes),
    ),
    [active, setActive] = useState(0);
  const activity = plan.activities[active],
    review = weeklyReview(profile.coach);
  const replace = () => {
    const alternatives = buildPlan(minutes, routine).activities,
      replacement =
        alternatives.find((item) => item.skill !== activity?.skill) ??
        alternatives[0];
    if (!replacement) return;
    setPlan({
      ...plan,
      activities: plan.activities.map((item, index) =>
        index === active
          ? {
              ...replacement,
              minutes: item.minutes,
              id: `${replacement.id}-swap`,
            }
          : item,
      ),
    });
  };
  const complete = (index: number) => {
    const activities = plan.activities.map((x, i) =>
        i === index ? { ...x, completed: true } : x,
      ),
      complete = activities.every((x) => x.completed),
      next = { ...plan, activities, completed: complete };
    setPlan(next);
    if (complete)
      setProfile({
        ...profile,
        coach: {
          ...profile.coach,
          sessions: [...profile.coach.sessions, next],
          songPracticeQueue:
            plan.focus === "song" ? null : profile.coach.songPracticeQueue,
        },
      });
    if (index < activities.length - 1) setActive(index + 1);
  };
  const needsWork = (index: number) => {
    const source = plan.activities[index];
    if (!source) return;
    const repair = repairActivities(source);
    setPlan({
      ...plan,
      activities: [
        ...plan.activities.slice(0, index),
        ...repair,
        ...plan.activities.slice(index + 1),
      ],
    });
    setActive(index);
  };
  const addGoal = (title: string) =>
    setProfile({
      ...profile,
      coach: {
        ...profile.coach,
        goals: [
          ...profile.coach.goals,
          {
            id: `goal-${Date.now()}`,
            title,
            target: 10,
            progress: 0,
            unit: "sessions",
            deadline: "",
            notes: "",
            complete: false,
            createdAt: Date.now(),
          },
        ],
      },
    });
  const addJournal = () => {
    const entry: JournalEntry = {
      id: `journal-${Date.now()}`,
      date: Date.now(),
      practiced: plan.activities.filter((x) => x.completed).map((x) => x.title),
      improved: "I showed up and practiced deliberately.",
      difficult: activity?.title ?? "Not recorded",
      next: "Repeat the hardest short section.",
      mood: "steady",
      energy: 3,
      fatigue: 1,
      confidence: 3,
    };
    setProfile({
      ...profile,
      coach: { ...profile.coach, journal: [...profile.coach.journal, entry] },
    });
  };
  return (
    <section className="today-coach">
      <div className="coach-heading">
        <div>
          <p className="eyebrow">TODAY'S PERSONAL COACH</p>
          <h2>{minutes}-minute guided session</h2>
        </div>
        <select
          aria-label="Available practice time"
          value={minutes}
          onChange={(e) => {
            const m = Number(e.target.value);
            setMinutes(m);
            setPlan(buildPlan(m, routine));
          }}
        >
          {[5, 10, 15, 20, 30, 45, 60].map((x) => (
            <option key={x} value={x}>
              {x} min
            </option>
          ))}
        </select>
      </div>
      <div className="routine-picker" aria-label="Saved practice routines">
        {[
          ["balanced", "Daily foundation"],
          ["fretboard", "Fretboard review"],
          ["rhythm", "Rhythm builder"],
          ["chords", "Chord fluency"],
          ["lead", "Lead development"],
          ["song", "Song workout"],
          ["performance", "Performance prep"],
        ].map(([id, title]) => (
          <button
            key={id}
            className={routine === id ? "on" : ""}
            onClick={() => {
              setRoutine(id);
              setActive(0);
              setPlan(buildPlan(minutes, id));
            }}
          >
            {title}
          </button>
        ))}
      </div>
      <div className="coach-activities">
        {plan.activities.map((x, i) => (
          <button
            className={`${i === active ? "active" : ""} ${x.completed ? "done" : ""}`}
            onClick={() => setActive(i)}
            key={x.id}
          >
            <span>{x.completed ? "✓" : i + 1}</span>
            <b>{x.title}</b>
            <small>
              {x.minutes} min · {x.skill}
            </small>
          </button>
        ))}
      </div>
      {activity && (
        <div className="activity-focus">
          <p className="eyebrow">PLAY NOW</p>
          <h3>{activity.title}</h3>
          <p>{activity.instruction}</p>
          <small>Success: {activity.success}</small>
          {activity.skill === "fretboard" ? (
            <button className="primary" onClick={startFretboard}>
              Open fretboard challenge
            </button>
          ) : (
            <PracticeTimer
              key={activity.id}
              minutes={activity.minutes}
              onDone={() => complete(active)}
            />
          )}
          <div className="activity-actions">
            <button
              disabled={activity.completed}
              onClick={() => complete(active)}
            >
              Clean · continue
            </button>
            <button
              disabled={activity.completed}
              onClick={() => needsWork(active)}
            >
              Needs work · repair it
            </button>
            <button onClick={replace}>Replace activity</button>
          </div>
        </div>
      )}
      <div className="coach-tools">
        <div>
          <h3>Current goals</h3>
          {profile.coach.goals.map((g) => (
            <p key={g.id}>
              ◎ {g.title} · {g.progress}/{g.target}
            </p>
          ))}
          <button onClick={() => addGoal("Complete 10 coached sessions")}>
            + Consistency goal
          </button>
          <button onClick={() => addGoal("Master one complete song")}>
            + Song goal
          </button>
        </div>
        <div>
          <h3>Weekly review</h3>
          <p>
            {review.minutes} focused minutes · {review.sessions} sessions
          </p>
          <small>{review.conclusion}</small>
        </div>
        <div>
          <h3>Practice journal</h3>
          <p>{profile.coach.journal.length} entries stored locally</p>
          <button onClick={addJournal}>Save quick reflection</button>
        </div>
      </div>
      {plan.completed && (
        <div className="session-coaching">
          <CheckCircle2 />
          <div>
            <h3>Session complete</h3>
            <p>
              <b>Win:</b> You completed {plan.activities.length} focused blocks.
            </p>
            <p>
              <b>Next repair:</b> Start next time with the activity that
              required the most concentration.
            </p>
            <p>
              <b>Next session:</b> Repeat this routine or choose a goal-specific
              preset.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
async function showPracticeNotification(title: string, body: string) {
  if (!notificationSupport() || Notification.permission !== "granted")
    return false;
  const registration = await navigator.serviceWorker?.getRegistration();
  if (registration)
    await registration.showNotification(title, {
      body,
      icon: "/icon.svg",
      tag: "fretboard-quest-practice",
    });
  else
    new Notification(title, {
      body,
      icon: "/icon.svg",
      tag: "fretboard-quest-practice",
    });
  return true;
}

function App() {
  const draft = useRef(loadDraft()),
    [profile, setRaw] = useState(load),
    [page, setPage] = useState<Page>(pageFromHash),
    [previousPage, setPreviousPage] = useState<Page>("home"),
    [session, setSession] = useState<Config | null>(
      draft.current?.config ?? null,
    ),
    [sessionRun, setSessionRun] = useState(0),
    [online, setOnline] = useState(navigator.onLine),
    [installable, setInstallable] = useState(false);
  const installEvent = useRef<InstallPromptEvent | null>(null);
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const navigate = (next: Page) => {
    if (next !== page) setPreviousPage(page);
    setPage(next);
    history.pushState({ page: next }, "", `#${next}`);
  };
  const startSession = (config: Config) => {
    setPreviousPage(page);
    draft.current = null;
    clearDraft();
    setSessionRun((run) => run + 1);
    setSession(config);
    history.pushState({ session: true }, "", "#session");
  };
  const goHome = () => {
    clearDraft();
    draft.current = null;
    setSession(null);
    setPage("home");
    history.replaceState({ page: "home" }, "", "#home");
  };
  const setProfile = (p: Profile) => {
    const next = { ...p, updatedAt: Date.now() };
    setRaw(next);
    save(next);
  };
  useEffect(() => {
    recover().then((recovered) => {
      if (!recovered) return;
      setRaw((current) =>
        shouldRecover(current, recovered) ? recovered : current,
      );
    });
  }, []);
  useEffect(() => {
    const back = () => {
      if (session) {
        setSession(null);
        setPage(pageFromHash());
      } else setPage(pageFromHash());
    };
    addEventListener("popstate", back);
    addEventListener("hashchange", back);
    return () => {
      removeEventListener("popstate", back);
      removeEventListener("hashchange", back);
    };
  }, [session, page, previousPage]);
  useEffect(() => {
    document.documentElement.dataset.theme = profile.theme;
    document.documentElement.dataset.large = profile.largeText ? "1" : "0";
    document.documentElement.dataset.reduced = profile.reducedMotion
      ? "1"
      : "0";
  }, [profile.theme, profile.largeText, profile.reducedMotion]);
  useEffect(() => {
    const check = async () => {
      const currentProfile = profileRef.current,
        settings = currentProfile.coach.notifications,
        now = new Date();
      if (permissionLabel() !== "granted") return;
      const primary = reminderDue(settings, now),
        weekly = !primary && weeklyReviewDue(settings, now),
        monthly = !primary && !weekly && monthlyReviewDue(settings, now),
        followUp =
          !primary && !weekly && !monthly && followUpDue(settings, now),
        retentionDue = Object.values(currentProfile.catalogProgress).some(
          (item) =>
            item.status === "review-due" ||
            (item.reviewDue ?? Infinity) <= now.getTime(),
        );
      if (!primary && !weekly && !monthly && !followUp) return;
      const shown = await showPracticeNotification(
        monthly
          ? "Your monthly guitar story is ready"
          : weekly
            ? "Your weekly guitar review is ready"
            : followUp
              ? "A short guitar session is still available"
              : primary && settings.retentionReview && retentionDue
                ? "A retention review is ready"
                : "Your guitar session is ready",
        monthly
          ? "See your growth and choose a supportive focus for this month."
          : weekly
            ? "See what improved and choose one useful focus for next week."
            : followUp
              ? "Even five relaxed minutes can be useful—only if it fits your day."
              : `Today’s ${currentProfile.dailyMinutes}-minute practice plan is waiting when you are.`,
      );
      if (!shown) return;
      const latestProfile = profileRef.current,
        latestSettings = latestProfile.coach.notifications;
      const next = {
        ...latestProfile,
        updatedAt: Date.now(),
        coach: {
          ...latestProfile.coach,
          notifications: {
            ...latestSettings,
            ...(primary ? { lastNotifiedDate: localDateKey(now) } : {}),
            ...(weekly ? { lastWeeklyDate: localDateKey(now) } : {}),
            ...(monthly ? { lastMonthlyDate: localDateKey(now) } : {}),
            ...(followUp ? { lastFollowUpDate: localDateKey(now) } : {}),
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          },
        },
      };
      setRaw(next);
      save(next);
    };
    void check();
    const timer = window.setInterval(check, 60000),
      visible = () => document.visibilityState === "visible" && void check();
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [profile.coach.notifications, profile.dailyMinutes]);
  useEffect(() => {
    const on = () => setOnline(true),
      off = () => setOnline(false),
      install = (event: Event) => {
        event.preventDefault();
        installEvent.current = event as InstallPromptEvent;
        setInstallable(true);
      };
    addEventListener("online", on);
    addEventListener("offline", off);
    addEventListener("beforeinstallprompt", install);
    return () => {
      removeEventListener("online", on);
      removeEventListener("offline", off);
      removeEventListener("beforeinstallprompt", install);
    };
  }, []);
  if (!profile.coach.profile.complete)
    return <CoachSetup profile={profile} done={setProfile} />;
  if (!profile.diagnosed)
    return (
      <Diagnostic
        profile={profile}
        done={setProfile}
        back={() =>
          setProfile({
            ...profile,
            coach: {
              ...profile.coach,
              profile: { ...profile.coach.profile, complete: false },
            },
          })
        }
      />
    );
  if (session)
    return (
      <Session
        key={sessionRun}
        profile={profile}
        setProfile={setProfile}
        config={session}
        exit={goHome}
        retry={() => {
          clearDraft();
          draft.current = null;
          setSessionRun((run) => run + 1);
        }}
        resume={draft.current}
      />
    );
  const ms = Object.values(profile.mastery),
    overall = ms.length
      ? Math.round(ms.reduce((a, m) => a + m.score, 0) / ms.length)
      : 0,
    world = unlockedWorld(profile);
  return (
    <div className="app">
      <main>
        <div
          className={`app-status ${online ? "online" : "offline"}`}
          role="status"
        >
          <span>
            {online
              ? "Online · progress saved"
              : "Offline · practice still works"}
          </span>
          {installable && (
            <button
              onClick={async () => {
                await installEvent.current?.prompt();
                setInstallable(false);
              }}
            >
              Install app
            </button>
          )}
        </div>
        {page !== "home" && (
          <div className="screen-nav">
            <button onClick={() => navigate(previousPage)}>
              <ChevronLeft /> Back
            </button>
            <button onClick={() => navigate("home")}>
              <Home /> Home
            </button>
          </div>
        )}
        {page === "home" && (
          <HomePage
            profile={profile}
            setProfile={setProfile}
            overall={overall}
            start={startSession}
            learn={() => navigate("learn")}
          />
        )}{" "}
        {page === "learn" && (
          <Learn
            profile={profile}
            world={world}
            start={startSession}
            setProfile={setProfile}
          />
        )}{" "}
        {page === "practice" && (
          <Practice
            start={startSession}
            profile={profile}
            setProfile={setProfile}
          />
        )}{" "}
        {page === "songs" && (
          <Songs profile={profile} setProfile={setProfile} />
        )}{" "}
        {page === "progress" && (
          <Progress
            profile={profile}
            overall={overall}
            start={startSession}
            setProfile={setProfile}
            navigate={navigate}
          />
        )}{" "}
        {page === "settings" && (
          <Settings profile={profile} setProfile={setProfile} />
        )}
      </main>
      <nav>
        {(
          [
            ["home", Home, "Home"],
            ["learn", Map, "Learn"],
            ["practice", Gamepad2, "Practice"],
            ["songs", Music2, "Songs"],
            ["progress", ChartNoAxesColumnIncreasing, "Progress"],
            ["settings", Cog, "Settings"],
          ] as const
        ).map(([id, I, l]) => (
          <button
            className={page === id ? "on" : ""}
            onClick={() => navigate(id)}
            key={id}
          >
            <I />
            <span>{l}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
function HomePage({
  profile,
  setProfile,
  overall,
  start,
  learn,
}: {
  profile: Profile;
  setProfile: (p: Profile) => void;
  overall: number;
  start: (c: Config) => void;
  learn: () => void;
}) {
  const overdue = Object.values(profile.mastery).filter(
      (m) => m.due < Date.now(),
    ).length,
    path = startingPath(profile.coach.profile);
  return (
    <>
      <header className="top">
        <div>
          <p className="eyebrow">YOUR PERSONAL PATH</p>
          <h1>Ready to riff, {profile.name}?</h1>
        </div>
        <div className="level">
          Lv
          <br />
          <b>{Math.floor(profile.xp / 100) + 1}</b>
        </div>
      </header>
      {profile.diagnosticReport && (
        <div className="diagnostic-report">
          <Target />
          <p>{profile.diagnosticReport}</p>
        </div>
      )}
      <div className="stats">
        <span>
          <Flame />
          <b>{profile.streak}</b>
          <small>day streak</small>
        </span>
        <span>
          <Zap />
          <b>{profile.xp}</b>
          <small>total XP</small>
        </span>
        <span>
          <Trophy />
          <b>{overall}%</b>
          <small>mastery</small>
        </span>
      </div>
      <section className="quest">
        <p className="eyebrow">TODAY'S QUEST · {overdue} DUE</p>
        <h2>Recall, repair, then stretch</h2>
        <p>
          Warm up with known notes, repair overdue positions, and finish one
          step beyond your comfort zone.
        </p>
        <div className="quest-meta">
          <span>{profile.dailyMinutes} min</span>
          <span>{Math.max(8, profile.dailyMinutes * 2)} questions</span>
          <span>Adaptive</span>
        </div>
        <button className="primary" onClick={() => start({ mode: "name" })}>
          <Gamepad2 /> Start daily quest
        </button>
      </section>
      <h2 className="section-title">Quick practice</h2>
      <div className="cards">
        <button onClick={() => start({ mode: "name" })}>
          <Target />
          <b>Name the Note</b>
          <small>Recognition recall</small>
        </button>
        <button onClick={() => start({ mode: "find" })}>
          <Target />
          <b>Find the Note</b>
          <small>Location recall</small>
        </button>
      </div>
      <div className="recommend">
        <span>Recommended next</span>
        <b>{overdue ? "Clear overdue reviews" : path.title}</b>
        <small>
          {overdue
            ? "Based on your actual recall history"
            : path.recommendation}
        </small>
        <button onClick={learn}>
          <ChevronRight />
        </button>
      </div>
    </>
  );
}
function TheoryLab({
  profile,
  setProfile,
}: {
  profile: Profile;
  setProfile: (p: Profile) => void;
}) {
  const [root, setRoot] = useState(9),
    [scaleId, setScaleId] = useState<ScaleId>("minor-pentatonic"),
    [display, setDisplay] = useState<
      "notes" | "degrees" | "fingers" | "hidden"
    >("degrees"),
    [windowStart, setWindowStart] = useState(0),
    [kind, setKind] = useState<
      "ascending" | "descending" | "thirds" | "groups-3" | "phrase"
    >("ascending"),
    [reps, setReps] = useState(0),
    [interval, setInterval] = useState(7),
    [intervalAnswer, setIntervalAnswer] = useState("");
  const definition = scale(scaleId),
    positions = scalePositions(
      root,
      scaleId,
      profile.maxFret,
      profile.notation,
    ),
    exercise = makeScaleExercise(root, scaleId, kind, 7),
    names = noteLabels(profile);
  const key = `scale:${root}:${scaleId}`,
    mastery = profile.coach.theoryMastery[key] ?? 0;
  const labelFor = (p: Position) =>
    display === "hidden"
      ? ""
      : display === "notes"
        ? p.note
        : display === "degrees"
          ? degreeAt(p, root, scaleId)
          : String(Math.max(1, Math.min(4, ((p.fret - windowStart) % 4) + 1)));
  const completeRep = () => {
    const next = reps + 1;
    setReps(next);
    if (next >= 3)
      setProfile({
        ...profile,
        coach: {
          ...profile.coach,
          theoryMastery: {
            ...profile.coach.theoryMastery,
            [key]: Math.min(100, mastery + 8),
          },
        },
      });
  };
  return (
    <section className="theory-lab">
      <div className="theory-head">
        <div>
          <p className="eyebrow">PHASE 2 · SCALE & INTERVAL LAB</p>
          <h2>
            {names[root]} {definition.name}
          </h2>
          <p>{definition.use}</p>
        </div>
        <strong>
          {mastery}%<small> mastery</small>
        </strong>
      </div>
      <div className="theory-controls">
        <label>
          Key
          <select
            value={root}
            onChange={(e) => {
              setRoot(Number(e.target.value));
              setReps(0);
            }}
          >
            {SHARPS.map((n, i) => (
              <option value={i} key={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          Scale
          <select
            value={scaleId}
            onChange={(e) => {
              setScaleId(e.target.value as ScaleId);
              setReps(0);
            }}
          >
            {SCALES.map((s) => (
              <option value={s.id} key={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Labels
          <select
            value={display}
            onChange={(e) => setDisplay(e.target.value as typeof display)}
          >
            <option value="notes">Note names</option>
            <option value="degrees">Scale degrees</option>
            <option value="fingers">Fingerings</option>
            <option value="hidden">Hidden test</option>
          </select>
        </label>
      </div>
      <div className="scale-facts">
        <span>
          <b>Formula</b>
          {definition.degrees.join(" · ")}
        </span>
        <span>
          <b>Notes</b>
          {scaleNotes(root, scaleId, profile.notation).join(" · ")}
        </span>
        <span>
          <b>Roots</b>
          {positions.filter((p) => p.pitch === root).length} across{" "}
          {profile.maxFret} frets
        </span>
      </div>
      <div className="scale-legend" aria-label="Scale fretboard legend">
        <span>
          <i className="root-swatch" />
          Root · {names[root]}
        </span>
        <span>
          <i className="tone-swatch" />
          Other scale tones
        </span>
      </div>
      <Fretboard
        profile={profile}
        selected={positions.map((p) => p.id)}
        emphasized={positions.filter((p) => p.pitch === root).map((p) => p.id)}
        windowStart={windowStart}
        onWindowChange={setWindowStart}
        displayLabel={labelFor}
      />
      <div className="scale-exercise">
        <label>
          Exercise
          <select
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as typeof kind);
              setReps(0);
            }}
          >
            <option value="ascending">Ascending</option>
            <option value="descending">Descending</option>
            <option value="thirds">In thirds</option>
            <option value="groups-3">Groups of three</option>
            <option value="phrase">Four-note phrase</option>
          </select>
        </label>
        <h3>{exercise.title}</h3>
        <p>{exercise.instruction}</p>
        <div className="pattern">
          {exercise.pattern.map((pitch, i) => (
            <span
              className={pitch === root ? "root" : ""}
              key={`${pitch}-${i}`}
            >
              {names[pitch]}
            </span>
          ))}
        </div>
        <small>Success: {exercise.success}</small>
        <button className="primary" onClick={completeRep}>
          Clean repetition {Math.min(3, reps)}/3
        </button>
      </div>
      <div className="interval-trainer">
        <p className="eyebrow">INTERVAL SHAPE CHECK</p>
        <h3>
          From {names[root]}, find and name {INTERVALS[interval].short}
        </h3>
        <p>
          {INTERVALS[interval].name} = {interval} semitone
          {interval === 1 ? "" : "s"}. Play the root, then the target note.
        </p>
        <div className="interval-buttons">
          {[3, 4, 5, 7, 10, 12].map((x) => (
            <button
              className={intervalAnswer && x === interval ? "correct" : ""}
              onClick={() =>
                setIntervalAnswer(x === interval ? "Correct" : "Try again")
              }
              key={x}
            >
              {INTERVALS[x].short}
            </button>
          ))}
        </div>
        <div aria-live="polite">{intervalAnswer}</div>
        <button
          onClick={() => {
            setInterval([3, 4, 5, 7, 10, 12][(interval + 3) % 6]);
            setIntervalAnswer("");
          }}
        >
          New interval
        </button>
      </div>
    </section>
  );
}
function HarmonyLab({
  profile,
  setProfile,
}: {
  profile: Profile;
  setProfile: (p: Profile) => void;
}) {
  const [root, setRoot] = useState(0),
    [quality, setQuality] = useState<ChordQuality>("major"),
    [windowStart, setWindowStart] = useState(0),
    [labels, setLabels] = useState<"notes" | "degrees">("degrees"),
    [triadQuality, setTriadQuality] = useState<"major" | "minor">("major"),
    [stringSet, setStringSet] = useState("1,2,3"),
    [voicingIndex, setVoicingIndex] = useState(0),
    [progressionIndex, setProgressionIndex] = useState(0);
  const definition = chord(quality),
    positions = chordPositions(
      root,
      quality,
      profile.maxFret,
      profile.notation,
    ),
    setNumbers = stringSet.split(",").map(Number),
    voicings = triadVoicings(
      root,
      triadQuality,
      setNumbers,
      profile.maxFret,
      profile.notation,
    ),
    voicing = voicings[voicingIndex % Math.max(1, voicings.length)],
    progression = majorProgression(root, [1, 5, 6, 4], profile.notation),
    current = progression[progressionIndex],
    masteryKey = `chord:${root}:${quality}`,
    mastery = profile.coach.theoryMastery[masteryKey] ?? 0;
  const challenge = useMemo(() => {
    const chords = majorProgression(0, [6, 4, 1, 5]),
      first = triadVoicings(chords[0].root, "minor", [1, 2, 3])[0];
    if (!first) return [];
    const result = [first];
    for (const c of chords.slice(1)) {
      const candidates = triadVoicings(
        c.root,
        c.quality === "minor" ? "minor" : "major",
        [1, 2, 3],
      );
      const best = bestVoiceLeading(result.at(-1)!, candidates);
      if (best) result.push(best);
    }
    return result;
  }, []);
  const earn = () =>
    setProfile({
      ...profile,
      coach: {
        ...profile.coach,
        theoryMastery: {
          ...profile.coach.theoryMastery,
          [masteryKey]: Math.min(100, mastery + 10),
        },
      },
    });
  return (
    <section className="harmony-lab">
      <div className="theory-head">
        <div>
          <p className="eyebrow">PHASE 3 · CHORDS & TRIADS</p>
          <h2>
            {noteLabels(profile)[root]}
            {definition.symbol} · {definition.name}
          </h2>
          <p>{definition.use}</p>
        </div>
        <strong>
          {mastery}%<small> mastery</small>
        </strong>
      </div>
      <div className="theory-controls">
        <label>
          Root
          <select
            value={root}
            onChange={(e) => {
              setRoot(Number(e.target.value));
              setVoicingIndex(0);
            }}
          >
            {SHARPS.map((n, i) => (
              <option value={i} key={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          Chord
          <select
            value={quality}
            onChange={(e) => setQuality(e.target.value as ChordQuality)}
          >
            {CHORDS.map((c) => (
              <option value={c.id} key={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Labels
          <select
            value={labels}
            onChange={(e) => setLabels(e.target.value as typeof labels)}
          >
            <option value="degrees">Chord tones</option>
            <option value="notes">Note names</option>
          </select>
        </label>
      </div>
      <div className="scale-facts">
        <span>
          <b>Formula</b>
          {definition.degrees.join(" · ")}
        </span>
        <span>
          <b>Notes</b>
          {chordNotes(root, quality, profile.notation).join(" · ")}
        </span>
        <span>
          <b>Application</b>Find root, third, fifth, then seventh where present.
        </span>
      </div>
      <Fretboard
        profile={profile}
        selected={positions.map((p) => p.id)}
        windowStart={windowStart}
        onWindowChange={setWindowStart}
        displayLabel={(p) =>
          labels === "notes" ? p.note : chordDegree(p.pitch, root, quality)
        }
      />
      <button className="primary" onClick={earn}>
        I found every chord tone · +10 mastery
      </button>
      <div className="triad-trainer">
        <p className="eyebrow">TRIAD TRAINER</p>
        <h3>
          {noteLabels(profile)[root]} {triadQuality} ·{" "}
          {voicing?.inversion ?? "No compact voicing"} inversion
        </h3>
        <div className="triad-controls">
          <select
            aria-label="Triad quality"
            value={triadQuality}
            onChange={(e) => {
              setTriadQuality(e.target.value as typeof triadQuality);
              setVoicingIndex(0);
            }}
          >
            <option value="major">Major</option>
            <option value="minor">Minor</option>
          </select>
          <select
            aria-label="Triad string set"
            value={stringSet}
            onChange={(e) => {
              setStringSet(e.target.value);
              setVoicingIndex(0);
            }}
          >
            {["1,2,3", "2,3,4", "3,4,5", "4,5,6"].map((x) => (
              <option key={x} value={x}>
                Strings {x}
              </option>
            ))}
          </select>
          <button
            onClick={() =>
              setVoicingIndex((voicingIndex + 1) % Math.max(1, voicings.length))
            }
          >
            Next inversion
          </button>
        </div>
        {voicing && (
          <div className="triad-shape">
            {voicing.positions.map((p) => (
              <span key={p.id}>
                <b>S{p.string}</b>Fret {p.fret}
                <small>{p.note}</small>
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="progression-trainer">
        <p className="eyebrow">PROGRESSION TRAINER · I–V–vi–IV</p>
        <div className="progression-strip">
          {progression.map((c, i) => (
            <button
              className={i === progressionIndex ? "active" : ""}
              onClick={() => setProgressionIndex(i)}
              key={c.roman}
            >
              <b>{c.name}</b>
              <small>
                {c.roman} · {c.nashville}
              </small>
            </button>
          ))}
        </div>
        <h3>Play {current.name}</h3>
        <p>
          Say “{current.roman}” and “{current.nashville}”, then change without
          stopping.
        </p>
        <button
          className="primary"
          onClick={() =>
            setProgressionIndex((progressionIndex + 1) % progression.length)
          }
        >
          Next chord <ChevronRight />
        </button>
      </div>
      <div className="voice-challenge">
        <p className="eyebrow">VOICE-LEADING CHALLENGE</p>
        <h3>Am · F · C · G with minimum movement</h3>
        <div>
          {challenge.map((v, i) => (
            <span key={v.id}>
              <b>{["Am", "F", "C", "G"][i]}</b>
              {v.inversion} · frets {v.positions.map((p) => p.fret).join("–")}
              {i > 0 && (
                <small>
                  {voiceLeadingMovement(challenge[i - 1], v)} total fret
                  movement
                </small>
              )}
            </span>
          ))}
        </div>
        <p>
          Keep common tones still; move other voices to the nearest chord tone.
        </p>
      </div>
    </section>
  );
}
function Learn({
  profile,
  world,
  start,
  setProfile,
}: {
  profile: Profile;
  world: number;
  start: (c: Config) => void;
  setProfile: (p: Profile) => void;
}) {
  const [area, setArea] = useState<"path" | "theory" | "harmony" | "fretboard">(
    "path",
  );
  const names = [
    "Open Strings",
    "Natural Notes · Frets 0–4",
    "Natural Notes · Frets 5–8",
    "Natural Notes · Frets 9–12",
    "Full Natural Fretboard",
    "Sharps & Flats",
    "Chromatic Fretboard",
    "Octave Mastery",
    "Speed Recognition",
    "Fretboard Master",
  ];
  return (
    <>
      <Head title="Learn" sub="One focused learning space at a time." />
      <div className="learn-tabs" role="tablist" aria-label="Learning areas">
        <button
          role="tab"
          aria-selected={area === "path"}
          className={area === "path" ? "on" : ""}
          onClick={() => setArea("path")}
        >
          <BookOpen /> My path
        </button>
        <button
          role="tab"
          aria-selected={area === "theory"}
          className={area === "theory" ? "on" : ""}
          onClick={() => setArea("theory")}
        >
          <Music2 /> Scales
        </button>
        <button
          role="tab"
          aria-selected={area === "harmony"}
          className={area === "harmony" ? "on" : ""}
          onClick={() => setArea("harmony")}
        >
          <Target /> Chords
        </button>
        <button
          role="tab"
          aria-selected={area === "fretboard"}
          className={area === "fretboard" ? "on" : ""}
          onClick={() => setArea("fretboard")}
        >
          <Map /> Fretboard
        </button>
      </div>
      {area === "path" && (
        <Suspense
          fallback={
            <div className="route-loading" role="status" aria-live="polite">
              Loading the academy…
            </div>
          }
        >
          <CatalogView
            profile={profile}
            setProfile={setProfile}
            start={start}
          />
        </Suspense>
      )}
      {area === "theory" && (
        <TheoryLab profile={profile} setProfile={setProfile} />
      )}
      {area === "harmony" && (
        <HarmonyLab profile={profile} setProfile={setProfile} />
      )}
      {area === "fretboard" && (
        <div className="worlds">
          {names.map((w, i) => {
            const open = i < world;
            return (
              <button
                className={!open ? "locked" : ""}
                key={w}
                onClick={() =>
                  open &&
                  start({
                    mode: i === 7 ? "octave" : "name",
                    zone: i >= 1 && i <= 3 ? i : undefined,
                  })
                }
              >
                <span>{open ? i + 1 : <Lock />}</span>
                <div>
                  <small>WORLD {i + 1}</small>
                  <b>{w}</b>
                  <em>
                    {open
                      ? "Practice or take mastery check"
                      : "Build prerequisite mastery"}
                  </em>
                </div>
                <ChevronRight />
              </button>
            );
          })}
        </div>
      )}
    </>
  );
}
const BACKING_STYLES: BackingStyle[] = [
  "Blues",
  "Rock",
  "Worship",
  "Pop",
  "Funk",
  "Ballad",
  "Minor groove",
  "Major groove",
];
const preferredBackingStyle = (style: string): BackingStyle => {
  if (BACKING_STYLES.includes(style as BackingStyle))
    return style as BackingStyle;
  if (["Gospel", "Jazz", "Acoustic"].includes(style)) return "Ballad";
  if (style === "R&B") return "Funk";
  if (style === "Country") return "Major groove";
  return "Rock";
};
const preferredProgression = (style: string) =>
  style === "Blues"
    ? "blues-12"
    : ["Jazz", "R&B", "Gospel"].includes(style)
      ? "251"
      : style === "Country"
        ? "145"
        : "1564";

function ImprovLab({
  profile,
  setProfile,
}: {
  profile: Profile;
  setProfile: (profile: Profile) => void;
}) {
  const preferredStyle = profile.coach.profile.styles[0] ?? "Rock";
  const [keyPitch, setKeyPitch] = useState(9),
    [style, setStyle] = useState<BackingStyle>(() =>
      preferredBackingStyle(preferredStyle),
    ),
    [bpm, setBpm] = useState(75),
    [presetId, setPresetId] = useState(() =>
      preferredProgression(preferredStyle),
    ),
    [custom, setCustom] = useState("1, 5, 6, 4"),
    [bars, setBars] = useState(16),
    [loop, setLoop] = useState(true),
    [volume, setVolume] = useState(0.65),
    [playing, setPlaying] = useState(false),
    [chordIndex, setChordIndex] = useState(0),
    [constraint, setConstraint] = useState<ImprovConstraint>(() =>
      generateConstraint(1, 9),
    );
  const track = useRef<LocalBackingTrack | null>(null),
    startedAt = useRef(0);
  const preset = PROGRESSIONS.find((item) => item.id === presetId),
    degrees =
      presetId === "custom" ? parseCustomProgression(custom) : preset!.degrees,
    minor = preset?.minor || style === "Minor groove",
    chords = progressionChords(keyPitch, degrees, minor),
    current = chords[chordIndex % chords.length],
    upcoming = chords[(chordIndex + 1) % chords.length],
    targets = chordToneTargets(current.root, current.quality),
    scaleId = suggestedScale(Boolean(minor), style),
    favoriteKey = `${keyPitch}:${presetId}:${custom}`,
    saved = profile.coach.improvisation;
  const stop = () => {
    track.current?.stop(false);
    track.current = null;
    setPlaying(false);
    if (startedAt.current) {
      const gained = Math.floor((Date.now() - startedAt.current) / 60000);
      if (gained > 0)
        setProfile({
          ...profile,
          coach: {
            ...profile.coach,
            improvisation: { ...saved, minutes: saved.minutes + gained },
          },
        });
      startedAt.current = 0;
    }
  };
  useEffect(() => () => track.current?.stop(false), []);
  const toggle = () => {
    if (playing) return stop();
    const next = new LocalBackingTrack({
      key: keyPitch,
      bpm,
      style,
      degrees,
      minor: Boolean(minor),
      bars,
      loop,
      volume,
      onChord: setChordIndex,
      onStop: () => setPlaying(false),
    });
    track.current = next;
    startedAt.current = Date.now();
    setChordIndex(0);
    next.start();
    setPlaying(true);
  };
  const newConstraint = () =>
    setConstraint(generateConstraint(Date.now(), keyPitch));
  const completeConstraint = () => {
    setProfile({
      ...profile,
      coach: {
        ...profile.coach,
        improvisation: {
          ...saved,
          completedConstraints: saved.completedConstraints + 1,
        },
      },
    });
    newConstraint();
  };
  const toggleFavorite = () =>
    setProfile({
      ...profile,
      coach: {
        ...profile.coach,
        improvisation: {
          ...saved,
          favoriteProgressions: saved.favoriteProgressions.includes(favoriteKey)
            ? saved.favoriteProgressions.filter((x) => x !== favoriteKey)
            : [...saved.favoriteProgressions, favoriteKey],
        },
      },
    });
  return (
    <section className="improv-lab">
      <div className="theory-head">
        <div>
          <p className="eyebrow">PHASE 6 · MAKE MUSIC</p>
          <h2>Improvisation Coach</h2>
          <p>
            Use a small musical constraint over a local chord-and-drum loop. The
            goal is phrasing, not speed.
          </p>
        </div>
        <strong>
          {saved.completedConstraints}
          <small> prompts played</small>
        </strong>
      </div>
      <div className="constraint-card">
        <div>
          <small>YOUR CREATIVE CONSTRAINT</small>
          <h3>
            {SHARPS[keyPitch]} {scale(constraint.scaleId).name}
          </h3>
        </div>
        <button onClick={newConstraint}>New prompt</button>
        <dl>
          <div>
            <dt>Notes allowed</dt>
            <dd>{constraint.notes.map((p) => SHARPS[p]).join(" · ")}</dd>
          </div>
          <div>
            <dt>Technique</dt>
            <dd>{constraint.technique}</dd>
          </div>
          <div>
            <dt>Rhythm</dt>
            <dd>{constraint.rhythm}</dd>
          </div>
          <div>
            <dt>Phrase</dt>
            <dd>
              {constraint.phraseBars} bar{constraint.phraseBars > 1 ? "s" : ""}
            </dd>
          </div>
          <div>
            <dt>Target</dt>
            <dd>{SHARPS[constraint.targetPitch]}</dd>
          </div>
        </dl>
        <p>{constraint.instruction}</p>
        <div className="guided-actions">
          <button onClick={() => referencePitch(60 + constraint.targetPitch)}>
            <Volume2 /> Hear target
          </button>
          <button onClick={completeConstraint}>
            <CheckCircle2 /> Played it
          </button>
        </div>
      </div>
      <div className="backing-controls">
        <label>
          Key
          <select
            value={keyPitch}
            onChange={(e) => {
              const value = Number(e.target.value);
              setKeyPitch(value);
              setConstraint(generateConstraint(Date.now(), value));
            }}
          >
            {SHARPS.map((note, pitch) => (
              <option value={pitch} key={note}>
                {note}
              </option>
            ))}
          </select>
        </label>
        <label>
          Style
          <select
            value={style}
            onChange={(e) => setStyle(e.target.value as BackingStyle)}
          >
            {BACKING_STYLES.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label>
          Progression
          <select
            value={presetId}
            onChange={(e) => setPresetId(e.target.value)}
          >
            {PROGRESSIONS.map((item) => (
              <option value={item.id} key={item.id}>
                {item.name}
              </option>
            ))}
            <option value="custom">Custom</option>
          </select>
        </label>
        {presetId === "custom" && (
          <label>
            Degrees
            <input
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="1, 5, 6, 4"
            />
          </label>
        )}
        <label>
          Tempo {bpm}
          <input
            type="range"
            min="40"
            max="180"
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
          />
        </label>
        <label>
          Length
          <select
            value={bars}
            onChange={(e) => setBars(Number(e.target.value))}
          >
            <option value="8">8 bars</option>
            <option value="16">16 bars</option>
            <option value="32">32 bars</option>
          </select>
        </label>
        <label>
          Volume
          <input
            type="range"
            min="0"
            max="1"
            step=".05"
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
          />
        </label>
        <label className="loop-check">
          <input
            type="checkbox"
            checked={loop}
            onChange={(e) => setLoop(e.target.checked)}
          />{" "}
          Loop
        </label>
      </div>
      <div className="backing-stage">
        <div className="transport">
          <button className={playing ? "playing" : ""} onClick={toggle}>
            {playing ? "Stop backing" : "Start backing"}
          </button>
          <button onClick={toggleFavorite}>
            {saved.favoriteProgressions.includes(favoriteKey)
              ? "★ Favorite"
              : "☆ Save progression"}
          </button>
          <span>4-beat count-in</span>
        </div>
        <div className="now-chord">
          <small>NOW</small>
          <strong>{playing ? current.name : "Ready"}</strong>
          <span>Next: {upcoming.name}</span>
        </div>
        <div className="progression-strip">
          {chords.map((chord, index) => (
            <div
              className={playing && index === chordIndex ? "active" : ""}
              key={`${chord.name}-${index}`}
            >
              <b>{chord.name}</b>
              <small>
                {chord.roman} · {chord.nashville}
              </small>
            </div>
          ))}
        </div>
        <div className="target-row">
          <span>
            Chord tones{" "}
            {targets.map((p) => (
              <b key={p}>{SHARPS[p]}</b>
            ))}
          </span>
          <span>
            Suggested {scale(scaleId).name}:{" "}
            {scaleNotes(keyPitch, scaleId, profile.notation).join(" · ")}
          </span>
        </div>
      </div>
      <p className="audio-limit">
        The backing track is synthesized locally with simple chord pads and
        percussion—no streaming or downloaded songs. It is a practice loop, not
        studio-quality accompaniment.
      </p>
    </section>
  );
}

const TUNER_PRESETS = {
  Standard: [40, 45, 50, 55, 59, 64],
  "Drop D": [38, 45, 50, 55, 59, 64],
  "Half-step down": [39, 44, 49, 54, 58, 63],
  "Full-step down": [38, 43, 48, 53, 57, 62],
  DADGAD: [38, 45, 50, 55, 57, 62],
  "Open G": [38, 43, 50, 55, 59, 62],
} as const;
type TunerPreset = keyof typeof TUNER_PRESETS | "Custom";
type GuidedMode = "self" | "assisted" | "strict";

function referencePitch(midi: number) {
  const context = new AudioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = midiToFrequency(midi);
  gain.gain.setValueAtTime(0.12, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.8);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.82);
  oscillator.onended = () => void context.close();
}

function AudioLab({
  profile,
  setProfile,
}: {
  profile: Profile;
  setProfile: (profile: Profile) => void;
}) {
  const saved = profile.coach.audioSettings;
  const [preset, setPreset] = useState<TunerPreset>(
      profile.coach.profile.tuning in TUNER_PRESETS
        ? (profile.coach.profile.tuning as TunerPreset)
        : "Standard",
    ),
    [targetString, setTargetString] = useState(0),
    [status, setStatus] = useState<
      "idle" | "requesting" | "listening" | "denied" | "unsupported" | "error"
    >(microphoneSupport() ? "idle" : "unsupported"),
    [result, setResult] = useState<AudioDetectionResult | null>(null),
    [guidedMode, setGuidedMode] = useState<GuidedMode>("self"),
    [guidedTarget, setGuidedTarget] = useState(9),
    [guidedFeedback, setGuidedFeedback] = useState("Ready when you are."),
    [showGuidedHint, setShowGuidedHint] = useState(false),
    [settingsOpen, setSettingsOpen] = useState(false);
  const detector = useRef<LocalPitchDetector | null>(null);
  const settings: PitchDetectionSettings = {
    ...DEFAULT_PITCH_SETTINGS,
    ...saved,
  };
  const strings =
    preset === "Custom" ? saved.customTuning : TUNER_PRESETS[preset];
  const targetMidi = strings[targetString];
  const target = SHARPS[((targetMidi % 12) + 12) % 12];
  const stop = () => {
    detector.current?.stop();
    detector.current = null;
    setStatus(microphoneSupport() ? "idle" : "unsupported");
    setResult(null);
  };
  useEffect(() => () => detector.current?.stop(), []);
  useEffect(() => {
    if (guidedMode === "self" || !result) return;
    const correct =
      guidedMode === "strict"
        ? validatesStrictTarget(result, guidedTarget)
        : validatesTarget(result, guidedTarget);
    if (correct)
      setGuidedFeedback(`Correct — ${SHARPS[guidedTarget]} held steadily.`);
    else if (result.accepted)
      setGuidedFeedback(
        result.pitchClass === guidedTarget
          ? "That is the right note. Hold it steadier and closer to pitch."
          : `I heard ${result.note}. Let it fade, then retry ${SHARPS[guidedTarget]}.`,
      );
  }, [result, guidedMode, guidedTarget]);
  const startListening = async () => {
    if (!microphoneSupport()) {
      setStatus("unsupported");
      return;
    }
    detector.current?.stop();
    const next = new LocalPitchDetector();
    detector.current = next;
    setStatus("requesting");
    try {
      await next.start(setResult, settings);
      setStatus("listening");
    } catch (error) {
      next.stop();
      detector.current = null;
      setStatus(
        error instanceof DOMException &&
          (error.name === "NotAllowedError" || error.name === "SecurityError")
          ? "denied"
          : "error",
      );
    }
  };
  const saveSetting = (
    key: "confidenceThreshold" | "centsTolerance" | "stableDurationMs",
    value: number,
  ) =>
    setProfile({
      ...profile,
      coach: {
        ...profile.coach,
        audioSettings: { ...saved, [key]: value },
      },
    });
  const saveAudioSettings = (audioSettings: typeof saved) =>
    setProfile({
      ...profile,
      coach: { ...profile.coach, audioSettings },
    });
  const toggleFavorite = () => {
    const favoriteTunings = saved.favoriteTunings.includes(preset)
      ? saved.favoriteTunings.filter((name) => name !== preset)
      : [...saved.favoriteTunings, preset];
    saveAudioSettings({ ...saved, favoriteTunings });
  };
  const setCustomString = (index: number, pitchClass: number) => {
    const customTuning = [...saved.customTuning];
    const octave = Math.floor(customTuning[index] / 12);
    customTuning[index] = octave * 12 + pitchClass;
    saveAudioSettings({ ...saved, customTuning });
  };
  const nextPrompt = () => {
    const next = [0, 2, 4, 5, 7, 9, 11].filter(
      (pitch) => pitch !== guidedTarget,
    );
    setGuidedTarget(next[Math.floor(Math.random() * next.length)]);
    setGuidedFeedback("Ready when you are.");
    setShowGuidedHint(false);
  };
  const guidedHint = fretboard(profile.maxFret, profile.notation)
    .filter((position) => position.pitch === guidedTarget)
    .sort((a, b) => a.fret - b.fret)[0];
  const direction = result
    ? Math.abs(result.cents) <= 5
      ? "In tune"
      : result.cents < 0
        ? "Tune up"
        : "Tune down"
    : "Play one string";
  return (
    <section className="audio-lab">
      <div className="theory-head">
        <div>
          <p className="eyebrow">PHASE 5 · LOCAL AUDIO</p>
          <h2>Tuner & Guided Play</h2>
          <p>
            Optional single-note listening. Audio is analyzed live on this
            device and is never uploaded or saved.
          </p>
        </div>
        <span className={`permission ${status}`}>{status}</span>
      </div>
      <div className="permission-card">
        <Mic />
        <p>
          The microphone is used only to detect notes and help with tuning.
          Audio stays on this device unless you later choose to save a
          recording.
        </p>
        {status === "listening" ? (
          <button onClick={stop}>
            <MicOff /> Stop listening
          </button>
        ) : (
          <button
            onClick={startListening}
            disabled={status === "unsupported" || status === "requesting"}
          >
            <Mic />{" "}
            {status === "requesting"
              ? "Waiting for permission"
              : "Enable microphone"}
          </button>
        )}
      </div>
      {status === "denied" && (
        <p className="audio-notice">
          Permission was declined. Self-check still works; enable microphone
          access in your browser’s site settings if you change your mind.
        </p>
      )}
      {status === "unsupported" && (
        <p className="audio-notice">
          Live listening is unavailable here. Use HTTPS or an installed PWA on a
          browser with microphone support; all self-check tools remain usable.
        </p>
      )}
      <div className="audio-columns">
        <div className="tuner-card">
          <div className="audio-card-head">
            <h3>Chromatic tuner</h3>
            <select
              value={preset}
              onChange={(e) => setPreset(e.target.value as TunerPreset)}
              aria-label="Tuning preset"
            >
              {Object.keys(TUNER_PRESETS).map((name) => (
                <option key={name}>{name}</option>
              ))}
              <option>Custom</option>
            </select>
          </div>
          <button className="favorite-tuning" onClick={toggleFavorite}>
            {saved.favoriteTunings.includes(preset)
              ? "★ Favorite"
              : "☆ Save favorite"}
          </button>
          {preset === "Custom" && (
            <div
              className="custom-tuning"
              aria-label="Custom open-string notes"
            >
              {strings.map((midi, index) => (
                <label key={index}>
                  String {6 - index}
                  <select
                    value={midi % 12}
                    onChange={(e) =>
                      setCustomString(index, Number(e.target.value))
                    }
                  >
                    {SHARPS.map((note, pitch) => (
                      <option value={pitch} key={note}>
                        {note}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          )}
          <div className="string-targets">
            {strings.map((midi, index) => (
              <button
                className={targetString === index ? "active" : ""}
                onClick={() => setTargetString(index)}
                key={`${preset}-${index}`}
              >
                <small>{6 - index}</small>
                {SHARPS[midi % 12]}
              </button>
            ))}
          </div>
          <div className={`tuner-readout ${result?.accepted ? "stable" : ""}`}>
            <small>
              Target {target} · string {6 - targetString}
            </small>
            <strong>{result ? `${result.note}${result.octave}` : "—"}</strong>
            <b>{direction}</b>
            <div className="tuner-rail">
              <i
                style={{
                  left: `${Math.max(0, Math.min(100, 50 + (result?.cents ?? 0)))}%`,
                }}
              />
            </div>
            <span>
              {result
                ? `${result.frequency.toFixed(1)} Hz · ${result.cents > 0 ? "+" : ""}${result.cents} cents · ${Math.round(result.confidence * 100)}% confidence`
                : "Waiting for a clear single note"}
            </span>
            <span>
              {result
                ? `${Math.round(result.stableMs)} ms stable`
                : "Hold the note steadily"}
            </span>
          </div>
          <button
            className="reference-button"
            onClick={() => referencePitch(targetMidi)}
          >
            <Volume2 /> Play reference {target}
          </button>
        </div>
        <div className="guided-card">
          <h3>Guided Play</h3>
          <label>
            Validation mode
            <select
              value={guidedMode}
              onChange={(e) => setGuidedMode(e.target.value as GuidedMode)}
            >
              <option value="self">Self-check</option>
              <option value="assisted">Microphone-assisted</option>
              <option value="strict">Strict microphone challenge</option>
            </select>
          </label>
          <p className="guided-prompt">
            Play any <strong>{SHARPS[guidedTarget]}</strong> note and hold it
            cleanly.
          </p>
          <p>
            {showGuidedHint && guidedHint
              ? `Hint: string ${guidedHint.string}, fret ${guidedHint.fret}. Then find a second location.`
              : "Find it on one string first, then try a second location."}
          </p>
          {guidedMode === "self" ? (
            <div className="guided-actions">
              <button
                onClick={() => setGuidedFeedback("Marked correct by you.")}
              >
                <CheckCircle2 /> I played it
              </button>
              <button
                onClick={() =>
                  setGuidedFeedback(
                    "No problem — listen, locate it, and retry.",
                  )
                }
              >
                Needs work
              </button>
            </div>
          ) : (
            <p className="live-answer">
              Live note: <b>{result ? result.note : "—"}</b>{" "}
              {status !== "listening" && "· Enable microphone above"}
            </p>
          )}
          <output>{guidedFeedback}</output>
          <div className="guided-actions">
            <button onClick={() => referencePitch(60 + guidedTarget)}>
              <Volume2 /> Reference
            </button>
            <button onClick={() => setShowGuidedHint(true)}>Hint</button>
            <button
              onClick={() =>
                setGuidedFeedback(
                  "Ready—play it again when the previous note fades.",
                )
              }
            >
              Retry
            </button>
            <button onClick={nextPrompt}>Skip / next</button>
          </div>
        </div>
      </div>
      <button
        className="audio-settings-toggle"
        onClick={() => setSettingsOpen(!settingsOpen)}
      >
        Detection settings {settingsOpen ? "−" : "+"}
      </button>
      {settingsOpen && (
        <div className="audio-settings">
          <label>
            Confidence {Math.round(saved.confidenceThreshold * 100)}%
            <input
              type="range"
              min="0.6"
              max="0.98"
              step="0.01"
              value={saved.confidenceThreshold}
              onChange={(e) =>
                saveSetting("confidenceThreshold", Number(e.target.value))
              }
            />
          </label>
          <label>
            Tolerance ±{saved.centsTolerance} cents
            <input
              type="range"
              min="10"
              max="50"
              step="1"
              value={saved.centsTolerance}
              onChange={(e) =>
                saveSetting("centsTolerance", Number(e.target.value))
              }
            />
          </label>
          <label>
            Stable hold {saved.stableDurationMs} ms
            <input
              type="range"
              min="150"
              max="1000"
              step="50"
              value={saved.stableDurationMs}
              onChange={(e) =>
                saveSetting("stableDurationMs", Number(e.target.value))
              }
            />
          </label>
        </div>
      )}
      <p className="audio-limit">
        Best results: play one clean note close to the phone. Noise, distortion,
        low fundamentals, harmonics, and phone microphone quality affect
        accuracy. This does not recognize chords.
      </p>
    </section>
  );
}

function RhythmLab({
  profile,
  setProfile,
}: {
  profile: Profile;
  setProfile: (p: Profile) => void;
}) {
  const savedMetronome = profile.coach.metronomeSettings;
  const [bpm, setBpm] = useState(savedMetronome.bpm),
    [signature, setSignature] = useState<TimeSignature>(
      savedMetronome.signature,
    ),
    [subdivision, setSubdivision] = useState<Subdivision>(
      savedMetronome.subdivision,
    ),
    [volume, setVolume] = useState(savedMetronome.volume),
    [running, setRunning] = useState(false),
    [pulse, setPulse] = useState(0),
    [patternId, setPatternId] = useState(
      RHYTHMS.some((item) => item.id === savedMetronome.patternId)
        ? savedMetronome.patternId
        : "quarters-4",
    ),
    [taps, setTaps] = useState<number[]>([]),
    [clean, setClean] = useState(0),
    [mistakes, setMistakes] = useState(0);
  const [countingIn, setCountingIn] = useState(false);
  const metro = useRef<LocalMetronome | null>(null),
    pattern = RHYTHMS.find((x) => x.id === patternId)!,
    record = profile.coach.tempoRecords[patternId] ?? 0,
    steps = pattern.steps.length;
  useEffect(() => () => metro.current?.stop(), []);
  useEffect(() => {
    if (
      bpm === savedMetronome.bpm &&
      signature === savedMetronome.signature &&
      subdivision === savedMetronome.subdivision &&
      volume === savedMetronome.volume &&
      patternId === savedMetronome.patternId
    )
      return;
    setProfile({
      ...profile,
      coach: {
        ...profile.coach,
        metronomeSettings: { bpm, signature, subdivision, volume, patternId },
      },
    });
  }, [bpm, signature, subdivision, volume, patternId]);
  useEffect(() => {
    metro.current?.update({
      bpm,
      signature,
      subdivision,
      volume,
      accentFirst: true,
      vibrate: profile.haptics,
      countInBars: 1,
      patternSteps: pattern.steps,
      patternAccents: pattern.accents,
      onPulse: (step) => {
        setCountingIn(step < 0);
        if (step >= 0) setPulse(step % steps);
      },
    });
  }, [bpm, signature, subdivision, volume, profile.haptics, steps, pattern]);
  const toggle = () => {
    if (running) {
      metro.current?.stop();
      setRunning(false);
      setCountingIn(false);
    } else {
      metro.current = new LocalMetronome({
        bpm,
        signature,
        subdivision,
        volume,
        accentFirst: true,
        vibrate: profile.haptics,
        countInBars: 1,
        patternSteps: pattern.steps,
        patternAccents: pattern.accents,
        onPulse: (step) => {
          setCountingIn(step < 0);
          if (step >= 0) setPulse(step % steps);
        },
      });
      metro.current.start();
      setRunning(true);
    }
  };
  const tap = () => {
    const next = [...taps, performance.now()].slice(-6);
    setTaps(next);
    const tempo = tapTempo(next);
    if (tempo) setBpm(Math.max(30, Math.min(240, tempo)));
  };
  const result = (ok: boolean) => {
    const nextClean = ok ? clean + 1 : 0,
      nextMistakes = ok ? 0 : mistakes + 1,
      nextBpm = nextTempo(bpm, nextClean, nextMistakes);
    setClean(nextClean >= 3 ? 0 : nextClean);
    setMistakes(nextMistakes >= 2 ? 0 : nextMistakes);
    if (nextBpm !== bpm) {
      setBpm(nextBpm);
      if (ok)
        setProfile({
          ...profile,
          coach: {
            ...profile.coach,
            tempoRecords: {
              ...profile.coach.tempoRecords,
              [patternId]: Math.max(record, nextBpm),
            },
          },
        });
    }
  };
  return (
    <section className="rhythm-lab">
      <div className="theory-head">
        <div>
          <p className="eyebrow">PHASE 4 · RHYTHM & TEMPO</p>
          <h2>Offline metronome</h2>
          <p>
            Scheduled slightly ahead with Web Audio to reduce timer drift. Audio
            begins only after Start.
          </p>
        </div>
        <strong>
          {record || "—"}
          <small> clean BPM</small>
        </strong>
      </div>
      <div className="metro-display">
        <button className={running ? "running" : ""} onClick={toggle}>
          {running ? "Stop" : "Start"}
        </button>
        <div>
          <b>{bpm}</b>
          <small>BPM</small>
          {countingIn && <small>Count in</small>}
        </div>
        <div
          className="pulse-grid"
          style={{ gridTemplateColumns: `repeat(${steps},1fr)` }}
        >
          {Array.from({ length: steps }, (_, i) => (
            <i className={i === pulse && running ? "on" : ""} key={i} />
          ))}
        </div>
      </div>
      <div className="rhythm-controls">
        <label>
          Tempo
          <input
            type="range"
            min="30"
            max="240"
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
          />
        </label>
        <button onClick={tap}>Tap tempo</button>
        <label>
          Meter
          <select
            value={signature}
            onChange={(e) => setSignature(e.target.value as TimeSignature)}
          >
            {["4/4", "3/4", "6/8", "2/4", "12/8"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Subdivision
          <select
            value={subdivision}
            onChange={(e) =>
              setSubdivision(Number(e.target.value) as Subdivision)
            }
          >
            <option value="1">Quarter / pulse</option>
            <option value="2">Eighths</option>
            <option value="3">Triplets</option>
            <option value="4">Sixteenths</option>
          </select>
        </label>
        <label>
          Volume
          <input
            type="range"
            min="0"
            max="1"
            step=".05"
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
          />
        </label>
      </div>
      <div className="rhythm-pattern">
        <label>
          Pattern
          <select
            value={patternId}
            onChange={(e) => {
              const p = RHYTHMS.find((x) => x.id === e.target.value)!;
              setPatternId(p.id);
              setSignature(p.signature);
              setSubdivision(p.subdivision);
              setClean(0);
              setMistakes(0);
            }}
          >
            {RHYTHMS.map((p) => (
              <option value={p.id} key={p.id}>
                {p.name} · {p.signature}
              </option>
            ))}
          </select>
        </label>
        <h3>{pattern.name}</h3>
        <p className="rhythm-count">{pattern.count}</p>
        <div className="rhythm-steps">
          {pattern.steps.map((hit, i) => (
            <span
              className={`${hit ? "hit" : "rest"} ${pattern.accents.includes(i) ? "accent" : ""}`}
              key={i}
            >
              {hit ? "↓" : "·"}
            </span>
          ))}
        </div>
        <p>
          Play the pattern three times cleanly. The ladder rises 5 BPM; two
          “Needs work” ratings lower it supportively.
        </p>
        <div className="tempo-actions">
          <button onClick={() => result(true)}>
            <CheckCircle2 /> Clean {clean}/3
          </button>
          <button onClick={() => result(false)}>Needs work {mistakes}/2</button>
        </div>
      </div>
    </section>
  );
}
function Practice({
  start,
  profile,
  setProfile,
}: {
  start: (c: Config) => void;
  profile: Profile;
  setProfile: (p: Profile) => void;
}) {
  const [custom, setCustom] = useState(false),
    [view, setView] = useState<"guided" | "drills" | "tools">("guided"),
    [area, setArea] = useState<"fretboard" | "rhythm" | "audio" | "improv">(
      "fretboard",
    ),
    [config, setConfig] = useState<Config>({
      mode: "name",
      strings: [1, 2, 3, 4, 5, 6],
      fretFrom: 0,
      fretTo: 12,
      naturalOnly: true,
      count: 10,
      timed: false,
      markers: true,
    });
  const set = <K extends keyof Config>(key: K, value: Config[K]) =>
    setConfig({ ...config, [key]: value });
  const path = startingPath(profile.coach.profile),
    recommendation = (() => {
      if (path.focus === "rhythm")
        return {
          area: "rhythm" as const,
          title: "Lock in your rhythm",
          detail: `Practice a ${path.rhythm} with a steady pulse.`,
        };
      if (path.focus === "ear")
        return {
          area: "audio" as const,
          title: "Train your ear",
          detail:
            "Start with pitch matching, then check notes with your microphone.",
        };
      if (path.focus === "improvisation" || path.focus === "scales")
        return {
          area: "improv" as const,
          title: "Build lead vocabulary",
          detail: `Explore a ${path.progression} progression in your preferred style.`,
        };
      return {
        area: "fretboard" as const,
        title: "Sharpen your fretboard recall",
        detail: "A short note-recognition round matched to your current path.",
      };
    })();
  const openRecommendation = () => {
    if (recommendation.area === "fretboard") {
      start({ mode: "name", count: 5 });
      return;
    }
    setView("tools");
    setArea(recommendation.area);
  };
  if (custom)
    return (
      <>
        <div className="screen-nav">
          <button onClick={() => setCustom(false)}>
            <ChevronLeft /> Practice modes
          </button>
        </div>
        <Head
          title="Free Practice"
          sub="Build a session around exactly what you want to recall."
        />
        <div className="practice-config">
          <label>
            Question type
            <select
              value={config.mode}
              onChange={(e) => set("mode", e.target.value as Mode)}
            >
              <option value="name">Name the Note</option>
              <option value="find">Find the Note</option>
              <option value="hunt">Note Hunt</option>
              <option value="octave">Octave Explorer</option>
            </select>
          </label>
          <fieldset>
            <legend>Strings</legend>
            <div className="string-picks">
              {[1, 2, 3, 4, 5, 6].map((s) => (
                <label key={s}>
                  <input
                    type="checkbox"
                    checked={config.strings?.includes(s)}
                    onChange={(e) =>
                      set(
                        "strings",
                        e.target.checked
                          ? [...(config.strings ?? []), s]
                          : config.strings?.filter((x) => x !== s),
                      )
                    }
                  />{" "}
                  {s}
                </label>
              ))}
            </div>
          </fieldset>
          <label>
            First fret{" "}
            <input
              type="number"
              min="0"
              max="23"
              value={config.fretFrom}
              onChange={(e) => set("fretFrom", Number(e.target.value))}
            />
          </label>
          <label>
            Last fret{" "}
            <input
              type="number"
              min="1"
              max="24"
              value={config.fretTo}
              onChange={(e) => set("fretTo", Number(e.target.value))}
            />
          </label>
          <label>
            Questions
            <select
              value={config.count}
              onChange={(e) => set("count", Number(e.target.value))}
            >
              {[5, 10, 15, 25].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <Toggle
            icon={<Target />}
            title="Natural notes only"
            sub="Turn off for all 12 pitches"
            on={!!config.naturalOnly}
            change={(v) => set("naturalOnly", v)}
          />
          <Toggle
            icon={<Clock />}
            title="Timed challenge"
            sub="Add time pressure"
            on={!!config.timed}
            change={(v) => set("timed", v)}
          />
          <Toggle
            icon={<Target />}
            title="Fret markers"
            sub="Show landmark dots"
            on={!!config.markers}
            change={(v) => set("markers", v)}
          />
          <button
            className="primary"
            disabled={
              !config.strings?.length ||
              (config.fretFrom ?? 0) >= (config.fretTo ?? 12)
            }
            onClick={() => start(config)}
          >
            <Gamepad2 /> Start custom session
          </button>
        </div>
      </>
    );
  return (
    <>
      <Head
        title="Practice"
        sub="Follow a coached session, choose a drill, or open a practice tool."
      />
      <div
        className="practice-system-tabs"
        role="tablist"
        aria-label="Practice system"
      >
        <button
          role="tab"
          aria-selected={view === "guided"}
          className={view === "guided" ? "on" : ""}
          onClick={() => setView("guided")}
        >
          <Zap /> Practice now
        </button>
        <button
          role="tab"
          aria-selected={view === "drills"}
          className={view === "drills" ? "on" : ""}
          onClick={() => {
            setView("drills");
            setArea("fretboard");
          }}
        >
          <Gamepad2 /> Drills
        </button>
        <button
          role="tab"
          aria-selected={view === "tools"}
          className={view === "tools" ? "on" : ""}
          onClick={() => {
            setView("tools");
            if (area === "fretboard") setArea("rhythm");
          }}
        >
          <Cog /> Tools
        </button>
      </div>
      {view === "guided" && (
        <TodayCoach
          profile={profile}
          setProfile={setProfile}
          startFretboard={() => start({ mode: "name", count: 5 })}
        />
      )}
      {view === "drills" && (
        <section className="practice-primary" aria-labelledby="practice-next">
          <div>
            <span>RECOMMENDED FOR YOU</span>
            <h2 id="practice-next">{recommendation.title}</h2>
            <p>{recommendation.detail}</p>
          </div>
          <button className="primary" onClick={openRecommendation}>
            <Gamepad2 />
            {recommendation.area === "fretboard"
              ? "Practice now"
              : "Open practice"}
          </button>
        </section>
      )}

      {view !== "guided" && (
        <div
          className="practice-tabs"
          role="tablist"
          aria-label="Practice areas"
        >
          {(
            (view === "drills"
              ? [["fretboard", Target, "Fretboard drills"]]
              : [
                  ["rhythm", Clock, "Metronome & rhythm"],
                  ["audio", Mic, "Tuner & ear"],
                  ["improv", Music2, "Backing & improv"],
                ]) as readonly (readonly [
              "fretboard" | "rhythm" | "audio" | "improv",
              typeof Target,
              string,
            ])[]
          ).map(([id, Icon, title]) => (
            <button
              key={id}
              role="tab"
              aria-selected={area === id}
              className={area === id ? "on" : ""}
              onClick={() => setArea(id)}
            >
              <Icon />
              <span>{title}</span>
            </button>
          ))}
        </div>
      )}

      {view !== "guided" && (
        <div className="practice-area" role="tabpanel">
          {area === "rhythm" && (
            <RhythmLab profile={profile} setProfile={setProfile} />
          )}
          {area === "audio" && (
            <AudioLab profile={profile} setProfile={setProfile} />
          )}
          {area === "improv" && (
            <ImprovLab profile={profile} setProfile={setProfile} />
          )}
          {area === "fretboard" && (
            <>
              <FocusedSkillDrills profile={profile} setProfile={setProfile} />
              <PracticeGroup
                title="Core recall"
                detail="Start here for the highest-value fretboard work."
              >
                <ModeCard
                  title="Name the Note"
                  text="See a position and identify its note"
                  go={() => start({ mode: "name" })}
                />
                <ModeCard
                  title="Find the Note"
                  text="Locate a named note on the neck"
                  go={() => start({ mode: "find" })}
                />
              </PracticeGroup>
              <PracticeGroup
                title="Focused drills"
                detail="Narrow the neck or practice useful relationships."
              >
                <ModeCard
                  title="String Trainer"
                  text="Master one string at a time"
                  go={() => start({ mode: "string", string: 6 })}
                />
                <ModeCard
                  title="Fret Zone"
                  text="Concentrate on frets 5–8"
                  go={() => start({ mode: "zone", zone: 2 })}
                />
                <ModeCard
                  title="Note Hunt"
                  text="Find every occurrence of a note"
                  go={() => start({ mode: "hunt" })}
                />
                <ModeCard
                  title="Octave Explorer"
                  text="Connect octave shapes across strings"
                  go={() => start({ mode: "octave" })}
                />
              </PracticeGroup>
              <PracticeGroup
                title="Challenge & custom"
                detail="Raise the pressure or build your own session."
              >
                <ModeCard
                  title="Survival Run"
                  text="Arcade-style recall challenge"
                  go={() => start({ mode: "survival" })}
                />
                <ModeCard
                  title="Free Practice"
                  text="Choose strings, frets, length and rules"
                  go={() => setCustom(true)}
                />
              </PracticeGroup>
            </>
          )}
        </div>
      )}
    </>
  );
}
function FocusedSkillDrills({
  profile,
  setProfile,
}: {
  profile: Profile;
  setProfile: (profile: Profile) => void;
}) {
  const [kind, setKind] = useState<"chords" | "scales" | "technique">("chords"),
    [bpm, setBpm] = useState(
      profile.coach.tempoRecords[`focused-${kind}`] ?? 60,
    ),
    [cleanRounds, setCleanRounds] = useState(0),
    [chords, setChords] = useState("G – C – Em – D"),
    [root, setRoot] = useState("A"),
    [scaleType, setScaleType] = useState("Minor pentatonic"),
    [sequence, setSequence] = useState("Ascending and descending"),
    [technique, setTechnique] = useState("Alternate picking"),
    [feedback, setFeedback] = useState(
      "Start slowly enough to stay relaxed and accurate.",
    );
  const changeKind = (next: "chords" | "scales" | "technique") => {
    setKind(next);
    setCleanRounds(0);
    setBpm(profile.coach.tempoRecords[`focused-${next}`] ?? 60);
  };
  const saveTempo = (next: number) => {
    setBpm(next);
    setProfile({
      ...profile,
      coach: {
        ...profile.coach,
        tempoRecords: {
          ...profile.coach.tempoRecords,
          [`focused-${kind}`]: Math.max(
            profile.coach.tempoRecords[`focused-${kind}`] ?? 0,
            next,
          ),
        },
      },
    });
  };
  const clean = () => {
    const rounds = cleanRounds + 1;
    if (rounds >= 3) {
      saveTempo(Math.min(240, bpm + 4));
      setCleanRounds(0);
      setFeedback(
        "Three clean rounds earned +4 BPM. Keep the same relaxed motion.",
      );
    } else {
      setCleanRounds(rounds);
      setFeedback(`${rounds}/3 clean rounds at ${bpm} BPM.`);
    }
  };
  const repair = () => {
    saveTempo(Math.max(30, bpm - 4));
    setCleanRounds(0);
    setFeedback(
      "Tempo reduced by 4 BPM. Isolate the smallest failing movement for three repetitions.",
    );
  };
  const instruction =
    kind === "chords"
      ? `Change through ${chords}. Use minimum finger motion and keep the strumming pulse moving.`
      : kind === "scales"
        ? `Play ${root} ${scaleType}: ${sequence}. Name roots and use alternate subdivision rhythms.`
        : `${technique}: use a short four-note pattern, even tone, deliberate muting, and no excess tension.`;
  return (
    <section className="focused-drills">
      <div className="practice-group-heading">
        <h2>Skill trainers</h2>
        <p>
          Chord, scale, and technique routines with an adaptive tempo ladder.
        </p>
      </div>
      <div
        className="skill-drill-tabs"
        role="tablist"
        aria-label="Skill trainers"
      >
        {(["chords", "scales", "technique"] as const).map((id) => (
          <button
            role="tab"
            aria-selected={kind === id}
            className={kind === id ? "on" : ""}
            key={id}
            onClick={() => changeKind(id)}
          >
            {id === "chords"
              ? "Chord changes"
              : id === "scales"
                ? "Scale routine"
                : "Technique"}
          </button>
        ))}
      </div>
      <div className="skill-drill-panel">
        {kind === "chords" && (
          <label>
            Progression
            <input
              value={chords}
              onChange={(event) => setChords(event.target.value)}
            />
          </label>
        )}
        {kind === "scales" && (
          <>
            <label>
              Root
              <select
                value={root}
                onChange={(event) => setRoot(event.target.value)}
              >
                {["C", "D", "E", "F", "G", "A", "B"].map((note) => (
                  <option key={note}>{note}</option>
                ))}
              </select>
            </label>
            <label>
              Scale
              <select
                value={scaleType}
                onChange={(event) => setScaleType(event.target.value)}
              >
                {[
                  "Minor pentatonic",
                  "Major",
                  "Natural minor",
                  "Major pentatonic",
                  "Blues",
                ].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              Pattern
              <select
                value={sequence}
                onChange={(event) => setSequence(event.target.value)}
              >
                {[
                  "Ascending and descending",
                  "In thirds",
                  "Groups of four",
                  "Three-note phrases",
                ].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          </>
        )}
        {kind === "technique" && (
          <label>
            Technique
            <select
              value={technique}
              onChange={(event) => setTechnique(event.target.value)}
            >
              {[
                "Alternate picking",
                "Chord-change economy",
                "Barre-chord release",
                "Hammer-ons and pull-offs",
                "Slides",
                "Bend accuracy",
                "Vibrato control",
                "Palm muting",
                "Fingerstyle alternation",
                "String muting",
              ].map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          Tempo
          <input
            type="number"
            min="30"
            max="240"
            value={bpm}
            onChange={(event) => setBpm(Number(event.target.value))}
          />{" "}
          BPM
        </label>
        <p>{instruction}</p>
        <PracticeTimer
          key={`${kind}-${bpm}`}
          minutes={3}
          onDone={() =>
            setFeedback(
              "Timer complete. Judge the round honestly before continuing.",
            )
          }
        />
        <div className="drill-outcomes">
          <button className="primary" onClick={clean}>
            <CheckCircle2 /> Clean round
          </button>
          <button className="secondary" onClick={repair}>
            Needs work
          </button>
        </div>
        <small>{feedback}</small>
      </div>
    </section>
  );
}
function PracticeGroup({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children: ReactNode;
}) {
  return (
    <section className="practice-group">
      <div className="practice-group-heading">
        <h2>{title}</h2>
        <p>{detail}</p>
      </div>
      <div className="mode-grid">{children}</div>
    </section>
  );
}
function Songs({
  profile,
  setProfile,
}: {
  profile: Profile;
  setProfile: (profile: Profile) => void;
}) {
  const songs = profile.coach.songs;
  const [view, setView] = useState<
      "dashboard" | "sections" | "plan" | "performance" | "setlists"
    >("dashboard"),
    [selectedId, setSelectedId] = useState(songs[0]?.id ?? ""),
    [title, setTitle] = useState(""),
    [artist, setArtist] = useState(""),
    [activeSectionId, setActiveSectionId] = useState(""),
    [loopLeft, setLoopLeft] = useState(0),
    [loopRunning, setLoopRunning] = useState(false),
    [recording, setRecording] = useState(false),
    [recordingMs, setRecordingMs] = useState(0),
    [recordStatus, setRecordStatus] = useState("idle"),
    [playUrl, setPlayUrl] = useState(""),
    [playingId, setPlayingId] = useState(""),
    [confirmDelete, setConfirmDelete] = useState(false);
  const recorder = useRef<LocalPracticeRecorder | null>(null),
    recordingStart = useRef(0),
    song = songs.find((item) => item.id === selectedId) ?? null,
    section =
      song?.sections.find((item) => item.id === activeSectionId) ??
      song?.sections[0] ??
      null;
  useEffect(() => {
    if (song && !activeSectionId)
      setActiveSectionId(song.sections[0]?.id ?? "");
  }, [song?.id]);
  useEffect(() => {
    if (!loopRunning || loopLeft <= 0) return;
    const timer = window.setInterval(
      () =>
        setLoopLeft((left) => {
          if (left <= 1) {
            setLoopRunning(false);
            tone(true, profile);
            return 0;
          }
          return left - 1;
        }),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [loopRunning, loopLeft > 0]);
  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(
      () => setRecordingMs(Date.now() - recordingStart.current),
      250,
    );
    return () => window.clearInterval(timer);
  }, [recording]);
  useEffect(
    () => () => {
      recorder.current?.cancel();
      if (playUrl) URL.revokeObjectURL(playUrl);
    },
    [playUrl],
  );
  const saveSongs = (next: SongProject[]) =>
    setProfile({ ...profile, coach: { ...profile.coach, songs: next } });
  const saveSong = (next: SongProject) =>
    saveSongs(songs.map((item) => (item.id === next.id ? next : item)));
  const patchSong = (patch: Partial<SongProject>) =>
    song && saveSong(updateSong(song, patch));
  const patchSection = (patch: Partial<NonNullable<typeof section>>) => {
    if (!song || !section) return;
    patchSong({
      sections: song.sections.map((item) =>
        item.id === section.id ? { ...item, ...patch } : item,
      ),
    });
  };
  const addSong = () => {
    const next = createSong(title, artist);
    saveSongs([...songs, next]);
    setSelectedId(next.id);
    setActiveSectionId(next.sections[0].id);
    setTitle("");
    setArtist("");
  };
  const startLoop = () => {
    if (!section) return;
    if (!loopLeft) setLoopLeft(section.loopSeconds);
    setLoopRunning(true);
  };
  const beginRecording = async () => {
    if (!song || !section) return;
    const next = new LocalPracticeRecorder();
    recorder.current = next;
    setRecordStatus("requesting");
    try {
      await next.start();
      recordingStart.current = Date.now();
      setRecordingMs(0);
      setRecording(true);
      setRecordStatus("recording");
    } catch (error) {
      next.cancel();
      recorder.current = null;
      setRecordStatus(
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "denied"
          : "unsupported",
      );
    }
  };
  const finishRecording = async () => {
    if (!song || !section || !recorder.current) return;
    try {
      const blob = await recorder.current.stop(),
        id = crypto.randomUUID(),
        meta: PracticeRecording = {
          id,
          songId: song.id,
          sectionId: section.id,
          name: `${section.name} take ${song.recordings.length + 1}`,
          createdAt: Date.now(),
          durationMs: recordingMs,
          bytes: blob.size,
          mimeType: blob.type,
          review: {
            timing: false,
            clean: false,
            muting: false,
            comfortable: false,
            musical: false,
            next: "",
          },
        };
      await saveRecordingBlob(id, blob);
      patchSong({ recordings: [...song.recordings, meta] });
      setRecordStatus("saved");
    } catch {
      setRecordStatus("error");
    }
    recorder.current = null;
    setRecording(false);
  };
  const playRecording = async (recording: PracticeRecording) => {
    const blob = await getRecordingBlob(recording.id);
    if (!blob) {
      setRecordStatus("missing");
      return;
    }
    if (playUrl) URL.revokeObjectURL(playUrl);
    setPlayUrl(URL.createObjectURL(blob));
    setPlayingId(recording.id);
  };
  const exportRecording = async (recording: PracticeRecording) => {
    const blob = await getRecordingBlob(recording.id);
    if (!blob) return;
    const url = URL.createObjectURL(blob),
      link = document.createElement("a");
    link.href = url;
    link.download = `${recording.name}.${recording.mimeType.includes("mp4") ? "m4a" : "webm"}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const removeRecording = async (recording: PracticeRecording) => {
    if (!song) return;
    await deleteRecordingBlob(recording.id);
    patchSong({
      recordings: song.recordings.filter((item) => item.id !== recording.id),
    });
    if (playingId === recording.id) {
      if (playUrl) URL.revokeObjectURL(playUrl);
      setPlayUrl("");
      setPlayingId("");
    }
  };
  const patchRecording = (
    recording: PracticeRecording,
    patch: Partial<PracticeRecording>,
  ) =>
    song &&
    patchSong({
      recordings: song.recordings.map((item) =>
        item.id === recording.id ? { ...item, ...patch } : item,
      ),
    });
  const deleteProject = async () => {
    if (!song) return;
    await Promise.all(
      song.recordings.map((item) => deleteRecordingBlob(item.id)),
    );
    const remaining = songs.filter((item) => item.id !== song.id);
    saveSongs(remaining);
    setSelectedId(remaining[0]?.id ?? "");
    setActiveSectionId(remaining[0]?.sections[0]?.id ?? "");
    setConfirmDelete(false);
  };
  return (
    <section className={`songs-page view-${view}`}>
      <Head
        title="Song practice"
        sub="Build your own section plan. Enter chord notes—not copyrighted tabs or lyrics."
      />
      <div
        className="song-system-tabs"
        role="tablist"
        aria-label="Song workspace"
      >
        {(
          [
            ["dashboard", "Dashboard"],
            ["sections", "Sections"],
            ["plan", "Practice plan"],
            ["performance", "Performance"],
            ["setlists", "Setlists"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={view === id}
            className={view === id ? "on" : ""}
            onClick={() => setView(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <Suspense
        fallback={
          <div className="route-loading" role="status" aria-live="polite">
            Loading your songs…
          </div>
        }
      >
        <SongWorkflowHub
          view={view}
          songs={songs}
          song={song}
          profile={profile}
          setProfile={setProfile}
          saveSong={saveSong}
          selectSong={(id) => {
            const next = songs.find((item) => item.id === id);
            setSelectedId(id);
            setActiveSectionId(next?.sections[0]?.id ?? "");
          }}
          openSection={(id) => {
            setActiveSectionId(id);
            setView("sections");
          }}
        />
      </Suspense>
      <div className="song-create">
        <input
          aria-label="Song title"
          placeholder="Song title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <input
          aria-label="Artist"
          placeholder="Artist (optional)"
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
        />
        <button disabled={!title.trim()} onClick={addSong}>
          + Create project
        </button>
      </div>
      {!songs.length ? (
        <div className="empty-song">
          <Music2 />
          <h2>Your first song starts here</h2>
          <p>
            Based on your {profile.coach.profile.styles[0] ?? "chosen"} style,
            start with {startingPath(profile.coach.profile).songSuggestion}.
            Create a project, split it into sections, and practice difficult
            transitions in short loops.
          </p>
        </div>
      ) : (
        <div className="song-workspace">
          <aside>
            <h3>My songs</h3>
            {songs.map((item) => (
              <button
                className={item.id === song?.id ? "active" : ""}
                onClick={() => {
                  setSelectedId(item.id);
                  setActiveSectionId(item.sections[0]?.id ?? "");
                }}
                key={item.id}
              >
                <b>{item.title}</b>
                <span>{item.artist || "Personal project"}</span>
                <i style={{ width: `${item.completion}%` }} />
              </button>
            ))}
            <small>
              {formatBytes(recordingStorageBytes(songs))} recordings stored
              locally
            </small>
          </aside>
          {song && (
            <div className="song-editor">
              <div className="song-title">
                <div>
                  <p className="eyebrow">SONG PROJECT</p>
                  <h2>{song.title}</h2>
                  <p>
                    {song.artist || "Personal arrangement"} · {song.completion}%
                    ready
                  </p>
                </div>
                <div className="song-title-actions">
                  <label>
                    Goal
                    <input
                      value={song.practiceGoal}
                      onChange={(e) =>
                        patchSong({ practiceGoal: e.target.value })
                      }
                    />
                  </label>
                  {confirmDelete ? (
                    <div>
                      <button onClick={() => setConfirmDelete(false)}>
                        Keep song
                      </button>
                      <button className="danger" onClick={deleteProject}>
                        Confirm delete
                      </button>
                    </div>
                  ) : (
                    <button
                      className="delete-song"
                      onClick={() => setConfirmDelete(true)}
                    >
                      <Trash2 /> Delete project
                    </button>
                  )}
                </div>
              </div>
              <div className="song-fields">
                <label>
                  Key
                  <input
                    value={song.key}
                    onChange={(e) => patchSong({ key: e.target.value })}
                  />
                </label>
                <label>
                  Capo
                  <input
                    type="number"
                    min="0"
                    max="12"
                    value={song.capo}
                    onChange={(e) =>
                      patchSong({ capo: Number(e.target.value) })
                    }
                  />
                </label>
                <label>
                  Tuning
                  <input
                    value={song.tuning}
                    onChange={(e) => patchSong({ tuning: e.target.value })}
                  />
                </label>
                <label>
                  Tempo
                  <input
                    type="number"
                    min="30"
                    max="240"
                    value={song.tempo}
                    onChange={(e) =>
                      patchSong({ tempo: Number(e.target.value) })
                    }
                  />
                </label>
                <label>
                  Meter
                  <input
                    value={song.timeSignature}
                    onChange={(e) =>
                      patchSong({ timeSignature: e.target.value })
                    }
                  />
                </label>
              </div>
              <label className="wide-field">
                Progression / chord notes
                <input
                  value={song.progression}
                  placeholder="Am · F · C · G"
                  onChange={(e) => patchSong({ progression: e.target.value })}
                />
              </label>
              <label className="wide-field">
                Practice notes
                <textarea
                  value={song.notes}
                  onChange={(e) => patchSong({ notes: e.target.value })}
                />
              </label>
              <div className="section-tabs">
                {song.sections.map((item) => (
                  <button
                    className={item.id === section?.id ? "active" : ""}
                    onClick={() => setActiveSectionId(item.id)}
                    key={item.id}
                  >
                    {item.name}
                    <small>
                      {
                        SECTION_STATUSES.find((x) => x.id === item.status)
                          ?.label
                      }
                    </small>
                  </button>
                ))}
                <button
                  onClick={() => {
                    const added = newSection(
                      SECTION_NAMES[song.sections.length] ?? "Custom",
                    );
                    patchSong({ sections: [...song.sections, added] });
                    setActiveSectionId(added.id);
                  }}
                >
                  + Section
                </button>
              </div>
              {section && (
                <div className="section-editor">
                  <div className="section-head">
                    <input
                      aria-label="Section name"
                      value={section.name}
                      onChange={(e) => patchSection({ name: e.target.value })}
                    />
                    <select
                      aria-label="Section status"
                      value={section.status}
                      onChange={(e) =>
                        patchSection({
                          status: e.target.value as typeof section.status,
                        })
                      }
                    >
                      {SECTION_STATUSES.map((status) => (
                        <option value={status.id} key={status.id}>
                          {status.label}
                        </option>
                      ))}
                    </select>
                    <label>
                      <input
                        type="checkbox"
                        checked={section.difficult}
                        onChange={(e) =>
                          patchSection({ difficult: e.target.checked })
                        }
                      />{" "}
                      Difficult section
                    </label>
                  </div>
                  <div className="section-plan-v2">
                    <label>
                      Guitar role
                      <select
                        value={section.arrangementRole ?? "Open chords"}
                        onChange={(e) =>
                          patchSection({ arrangementRole: e.target.value })
                        }
                      >
                        {[
                          "Open chords",
                          "Barre chords",
                          "Triads",
                          "Power chords",
                          "Arpeggios",
                          "Lead fills",
                          "Swells",
                          "Fingerstyle",
                          "Rest",
                        ].map((role) => (
                          <option key={role}>{role}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Energy {section.energy ?? 3}/5
                      <input
                        type="range"
                        min="1"
                        max="5"
                        value={section.energy ?? 3}
                        onChange={(e) =>
                          patchSection({
                            energy: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
                          })
                        }
                      />
                    </label>
                    <label>
                      Best clean BPM
                      <input
                        type="number"
                        min="0"
                        max="240"
                        value={section.bestCleanBpm ?? 0}
                        onChange={(e) =>
                          patchSection({ bestCleanBpm: Number(e.target.value) })
                        }
                      />
                    </label>
                  </div>
                  <fieldset className="readiness-checks">
                    <legend>Readiness evidence</legend>
                    {(
                      [
                        ["learnedSlowly", "Learned slowly"],
                        ["cleanAtPracticeTempo", "Clean at practice tempo"],
                        ["cleanAtTargetTempo", "Clean at target tempo"],
                        ["fullPerformance", "Full performance completed"],
                        ["repeatedAnotherDay", "Repeated another day"],
                      ] as const
                    ).map(([key, label]) => (
                      <label key={key}>
                        <input
                          type="checkbox"
                          checked={section.evidence?.[key] ?? false}
                          onChange={(e) =>
                            patchSection({
                              evidence: {
                                learnedSlowly: false,
                                cleanAtPracticeTempo: false,
                                cleanAtTargetTempo: false,
                                fullPerformance: false,
                                repeatedAnotherDay: false,
                                ...(section.evidence ?? {}),
                                [key]: e.target.checked,
                              },
                            })
                          }
                        />{" "}
                        {label}
                      </label>
                    ))}
                  </fieldset>
                  <div className="section-notes">
                    <label>
                      Chord notes
                      <textarea
                        value={section.chords}
                        onChange={(e) =>
                          patchSection({ chords: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Practice instruction
                      <textarea
                        value={section.notes}
                        onChange={(e) =>
                          patchSection({ notes: e.target.value })
                        }
                      />
                    </label>
                  </div>
                  <details className="categorized-notes">
                    <summary>Categorized section notes</summary>
                    <div>
                      {(
                        [
                          ["rhythm", "Rhythm"],
                          ["technique", "Technique"],
                          ["arrangement", "Arrangement"],
                          ["tone", "Tone/settings"],
                          ["performance", "Performance reminder"],
                        ] as const
                      ).map(([key, label]) => (
                        <label key={key}>
                          {label}
                          <textarea
                            value={section.noteCategories?.[key] ?? ""}
                            onChange={(e) =>
                              patchSection({
                                noteCategories: {
                                  chords:
                                    section.noteCategories?.chords ??
                                    section.chords,
                                  rhythm: section.noteCategories?.rhythm ?? "",
                                  technique:
                                    section.noteCategories?.technique ?? "",
                                  arrangement:
                                    section.noteCategories?.arrangement ?? "",
                                  tone: section.noteCategories?.tone ?? "",
                                  performance:
                                    section.noteCategories?.performance ?? "",
                                  [key]: e.target.value,
                                },
                              })
                            }
                          />
                        </label>
                      ))}
                    </div>
                  </details>
                  <div className="section-tools">
                    <label>
                      Loop timer
                      <select
                        value={section.loopSeconds}
                        onChange={(e) => {
                          patchSection({ loopSeconds: Number(e.target.value) });
                          setLoopLeft(0);
                        }}
                      >
                        <option value="30">30 sec</option>
                        <option value="60">1 min</option>
                        <option value="120">2 min</option>
                        <option value="300">5 min</option>
                      </select>
                    </label>
                    <strong>
                      {String(Math.floor(loopLeft / 60)).padStart(2, "0")}:
                      {String(loopLeft % 60).padStart(2, "0")}
                    </strong>
                    <button
                      onClick={
                        loopRunning ? () => setLoopRunning(false) : startLoop
                      }
                    >
                      {loopRunning ? "Pause loop" : "Start loop"}
                    </button>
                    <button
                      onClick={() => {
                        setLoopRunning(false);
                        setLoopLeft(section.loopSeconds);
                      }}
                    >
                      Reset
                    </button>
                  </div>
                  <div className="record-panel">
                    <div>
                      <h3>Practice recording</h3>
                      <p>
                        Optional. Audio stays in this browser until you export
                        or delete it.
                      </p>
                    </div>
                    {recording ? (
                      <button className="recording" onClick={finishRecording}>
                        ■ Stop · {Math.floor(recordingMs / 1000)}s
                      </button>
                    ) : (
                      <button
                        disabled={recordStatus === "requesting"}
                        onClick={beginRecording}
                      >
                        ●{" "}
                        {recordStatus === "requesting"
                          ? "Waiting for permission"
                          : "Record attempt"}
                      </button>
                    )}
                    <span>
                      {recordStatus === "denied"
                        ? "Microphone permission declined; section practice still works."
                        : recordStatus === "unsupported"
                          ? "Recording is unavailable in this browser."
                          : recordStatus === "saved"
                            ? "Recording saved locally."
                            : ""}
                    </span>
                  </div>
                  {song.recordings
                    .filter((item) => item.sectionId === section.id)
                    .map((item) => (
                      <div className="recording-card" key={item.id}>
                        <div>
                          <input
                            aria-label="Recording name"
                            value={item.name}
                            onChange={(e) =>
                              patchRecording(item, { name: e.target.value })
                            }
                          />
                          <small>
                            {Math.round(item.durationMs / 1000)} sec ·{" "}
                            {formatBytes(item.bytes)}
                          </small>
                        </div>
                        <div className="record-actions">
                          <button onClick={() => playRecording(item)}>
                            Play
                          </button>
                          <button onClick={() => exportRecording(item)}>
                            Export
                          </button>
                          <button
                            aria-label={`Delete ${item.name}`}
                            onClick={() => removeRecording(item)}
                          >
                            <Trash2 />
                          </button>
                        </div>
                        {playingId === item.id && playUrl && (
                          <audio controls autoPlay src={playUrl} />
                        )}
                        <div className="self-review">
                          {(
                            [
                              ["timing", "Steady timing"],
                              ["clean", "Clean notes"],
                              ["muting", "Quiet strings"],
                              ["comfortable", "Comfortable tempo"],
                              ["musical", "Musical phrasing"],
                            ] as const
                          ).map(([key, label]) => (
                            <label key={key}>
                              <input
                                type="checkbox"
                                checked={item.review[key]}
                                onChange={(e) =>
                                  patchRecording(item, {
                                    review: {
                                      ...item.review,
                                      [key]: e.target.checked,
                                    },
                                  })
                                }
                              />
                              {label}
                            </label>
                          ))}
                          <input
                            placeholder="What should improve next?"
                            value={item.review.next}
                            onChange={(e) =>
                              patchRecording(item, {
                                review: {
                                  ...item.review,
                                  next: e.target.value,
                                },
                              })
                            }
                          />
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function Progress({
  profile,
  overall,
  start,
  setProfile,
  navigate,
}: {
  profile: Profile;
  overall: number;
  start: (c: Config) => void;
  setProfile: (profile: Profile) => void;
  navigate: (page: Page) => void;
}) {
  return (
    <>
      <Head
        title="Your progress"
        sub="Turn practice evidence into the right next action."
      />
      <Suspense
        fallback={
          <div className="route-loading" role="status" aria-live="polite">
            Loading your guitar journey…
          </div>
        }
      >
        <ProgressSystem
          profile={profile}
          setProfile={setProfile}
          startFretboard={() => start({ mode: "zone", zone: 1 })}
          openPractice={() => navigate("practice")}
          openSongs={() => navigate("songs")}
          openLearn={() => navigate("learn")}
        />
      </Suspense>
    </>
  );
}

function LegacyProgress({
  profile,
  overall,
  start,
}: {
  profile: Profile;
  overall: number;
  start: (c: Config) => void;
}) {
  const byString = [1, 2, 3, 4, 5, 6].map((s) => {
      const x = Object.entries(profile.mastery)
        .filter(([k]) => k.includes(`:s${s}:`))
        .map(([, m]) => m.score);
      return x.length ? Math.round(x.reduce((a, b) => a + b) / x.length) : 0;
    }),
    sessions = profile.sessions.slice(-7),
    slow = Object.entries(profile.mastery).sort(
      (a, b) => b[1].avgMs - a[1].avgMs,
    )[0];
  return (
    <>
      <Head
        title="Your progress"
        sub="See what is strong, slow, overdue, or unseen."
      />
      <div className="master-card">
        <small>OVERALL MASTERY</small>
        <strong>{overall}%</strong>
        <div>
          <i style={{ width: `${overall}%` }} />
        </div>
        <span>
          {label(overall)} · {profile.answered} answers ·{" "}
          {profile.sessions.length} sessions
        </span>
      </div>
      <h2 className="section-title">Mastery by string</h2>
      <div className="bars">
        {byString.map((v, i) => (
          <button
            key={i}
            onClick={() => start({ mode: "string", string: i + 1 })}
          >
            <span>String {i + 1}</span>
            <i>
              <em style={{ width: `${v}%` }} />
            </i>
            <b>{v}%</b>
          </button>
        ))}
      </div>
      <h2 className="section-title">Recent retention</h2>
      <div className="trend">
        {sessions.map((s) => (
          <span
            key={s.id}
            style={{ height: `${Math.max(12, s.accuracy)}%` }}
            title={`${s.accuracy}% accuracy`}
          />
        ))}
      </div>
      <p className="muted">
        Slowest current skill: {slow?.[0] ?? "Complete a session to reveal it"}.
      </p>
      <h2 className="section-title">Fretboard heat map</h2>
      <div className="heat-legend">
        <span>· Unseen</span>
        <span>▧ Learning</span>
        <span>✓ Strong</span>
      </div>
      <div className="heatmap">
        {fretboard(profile.maxFret).map((p) => {
          const m =
            profile.mastery[masteryKey(p, "name", profile.markers)]?.score ?? 0;
          return (
            <button
              key={p.id}
              aria-label={`${p.id}, ${label(m)}`}
              className={`h${Math.min(4, Math.floor(m / 25))}`}
              onClick={() => start({ mode: "zone", zone: zoneOf(p.fret) + 1 })}
            >
              {m >= 75 ? "✓" : m ? "▧" : "·"}
            </button>
          );
        })}
      </div>
      <h2 className="section-title">Achievements</h2>
      <div className="badges">
        {profile.achievements.length ? (
          profile.achievements.map((a) => (
            <span key={a.id}>
              <Medal />
              {a.title}
            </span>
          ))
        ) : (
          <p className="muted">
            Your first badges appear after demonstrated mastery.
          </p>
        )}
      </div>
    </>
  );
}
function ReminderSettings({
  profile,
  setProfile,
}: {
  profile: Profile;
  setProfile: (profile: Profile) => void;
}) {
  const settings = profile.coach.notifications,
    [permission, setPermission] = useState(permissionLabel()),
    update = (patch: Partial<NotificationSettings>) =>
      setProfile({
        ...profile,
        coach: {
          ...profile.coach,
          notifications: {
            ...settings,
            ...patch,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          },
        },
      }),
    dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    next = nextReminder(settings);
  const ask = async () => {
    if (!notificationSupport()) {
      setPermission("unsupported");
      return;
    }
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === "granted") update({ enabled: true });
  };
  const test = () =>
    void showPracticeNotification(
      "Fretboard Quest reminder",
      "Your practice reminders are working. Keep it musical and pressure-free.",
    );
  return (
    <section className="reminder-settings">
      <div className="reminder-head">
        <Bell />
        <div>
          <h2>Practice reminders</h2>
          <p>Optional, supportive, and limited to your schedule.</p>
        </div>
        <span>{permission}</span>
      </div>
      <p className="permission-copy">
        Notifications are used only for the practice reminders you schedule.
        Permission is requested only when you press Enable.
      </p>
      {permission !== "granted" ? (
        <button
          onClick={ask}
          disabled={permission === "denied" || permission === "unsupported"}
        >
          Enable notifications
        </button>
      ) : (
        <button onClick={test}>Send test notification</button>
      )}
      {permission === "denied" && (
        <p className="audio-notice">
          Permission is blocked. You can re-enable it in your browser’s site
          settings; reminders remain disabled here.
        </p>
      )}
      <Toggle
        icon={<Bell />}
        title="Reminders enabled"
        sub="Disable this to stop every reminder"
        on={settings.enabled && permission === "granted"}
        change={(enabled) =>
          update({ enabled: permission === "granted" && enabled })
        }
      />
      <div className="reminder-days" role="group" aria-label="Reminder days">
        {dayNames.map((name, day) => (
          <button
            className={settings.days.includes(day) ? "active" : ""}
            aria-pressed={settings.days.includes(day)}
            onClick={() =>
              update({
                days: settings.days.includes(day)
                  ? settings.days.filter((x) => x !== day)
                  : [...settings.days, day],
              })
            }
            key={name}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="reminder-times">
        <label>
          Preferred time
          <input
            type="time"
            value={settings.time}
            onChange={(e) => update({ time: e.target.value })}
          />
        </label>
        <label>
          Quiet hours start
          <input
            type="time"
            value={settings.quietStart}
            onChange={(e) => update({ quietStart: e.target.value })}
          />
        </label>
        <label>
          Quiet hours end
          <input
            type="time"
            value={settings.quietEnd}
            onChange={(e) => update({ quietEnd: e.target.value })}
          />
        </label>
      </div>
      <Toggle
        icon={<Bell />}
        title="One gentle follow-up"
        sub="At most one optional follow-up while the app is open"
        on={settings.followUp}
        change={(followUp) => update({ followUp })}
      />
      <Toggle
        icon={<ChartNoAxesColumnIncreasing />}
        title="Weekly review reminder"
        sub="A Sunday prompt while the app is available"
        on={settings.weeklyReview}
        change={(weeklyReview) => update({ weeklyReview })}
      />
      <Toggle
        icon={<ChartNoAxesColumnIncreasing />}
        title="Monthly journey reminder"
        sub="A gentle prompt when your new monthly summary is available"
        on={settings.monthlyReview}
        change={(monthlyReview) => update({ monthlyReview })}
      />
      <Toggle
        icon={<Bell />}
        title="Retention-ready reminders"
        sub="Mention a pressure-free memory check when one is due"
        on={settings.retentionReview}
        change={(retentionReview) => update({ retentionReview })}
      />
      <p className="next-reminder">
        {settings.enabled && next
          ? `Next local reminder: ${next.toLocaleString()}`
          : "No reminder is currently scheduled."}
      </p>
      <p className="notification-limit">
        Browser limitation: this local-only app checks schedules while open or
        resumed. It cannot guarantee delivery when fully closed. On iPhone, web
        notifications require installing the PWA to the Home Screen first.
      </p>
    </section>
  );
}

function Settings({
  profile,
  setProfile,
}: {
  profile: Profile;
  setProfile: (p: Profile) => void;
}) {
  const file = useRef<HTMLInputElement>(null),
    [storage, setStorage] = useState("Checking…"),
    [importStatus, setImportStatus] = useState(""),
    set = <K extends keyof Profile>(k: K, v: Profile[K]) =>
      setProfile({ ...profile, [k]: v });
  useEffect(() => {
    navigator.storage
      ?.estimate()
      .then((x) =>
        setStorage(
          `${Math.round((x.usage ?? 0) / 1024)} KB used · local backup healthy`,
        ),
      )
      .catch(() => setStorage("Local storage available"));
  }, []);
  function exp() {
    const a = document.createElement("a");
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(profile, null, 2)], {
        type: "application/json",
      }),
    );
    a.href = url;
    a.download = "fretboard-quest-progress.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setImportStatus("Progress export downloaded.");
  }
  async function imp(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      if (f.size > 5 * 1024 * 1024) {
        setImportStatus(
          "Import rejected: progress files must be 5 MB or smaller.",
        );
        return;
      }
      const x: unknown = JSON.parse(await f.text());
      if (validateImport(x)) {
        localStorage.setItem(
          "fretboard-quest-import-backup",
          JSON.stringify(profile),
        );
        setProfile(normalizeImport(x));
        setImportStatus(
          "Import complete. The previous profile can be restored below.",
        );
      } else alert("This progress file is not valid.");
    } catch {
      alert("This progress file could not be read.");
    }
  }
  return (
    <>
      <Head
        title="Settings"
        sub="Shape learning, accessibility, devices, reminders, and local data."
      />
      <Suspense
        fallback={
          <div className="route-loading" role="status" aria-live="polite">
            Loading settings…
          </div>
        }
      >
        <SettingsSystem
          profile={profile}
          setProfile={setProfile}
          storage={storage}
          reminders={
            <ReminderSettings profile={profile} setProfile={setProfile} />
          }
          exportData={exp}
          importData={() => file.current?.click()}
          fileInput={
            <input
              hidden
              ref={file}
              type="file"
              accept="application/json"
              onChange={imp}
            />
          }
          importStatus={importStatus}
          setImportStatus={setImportStatus}
        />
      </Suspense>
    </>
  );
  /* Legacy flat settings markup retained temporarily for migration reference. */
  return (
    <>
      <Head
        title="Settings"
        sub="Fit the quest to your hands, eyes, and environment."
      />
      <div className="settings">
        <div className="storage-health">
          <CheckCircle2 />
          <span>
            <b>Progress storage</b>
            <small>{storage}</small>
          </span>
        </div>
        <Select
          label="Note spelling"
          value={profile.notation}
          change={(v) => set("notation", v as Profile["notation"])}
          options={["sharps", "flats", "both"]}
        />
        <Select
          label="Fret range"
          value={String(profile.maxFret)}
          change={(v) => set("maxFret", Number(v) as 12 | 24)}
          options={["12", "24"]}
        />
        <Select
          label="Appearance"
          value={profile.theme}
          change={(v) => set("theme", v as Profile["theme"])}
          options={["dark", "light", "contrast"]}
        />
        <Toggle
          icon={<RotateCcw />}
          title="Left-handed fretboard"
          sub="Reverse fret direction"
          on={profile.leftHanded}
          change={(v) => set("leftHanded", v)}
        />
        <Toggle
          icon={<Target />}
          title="Fret markers"
          sub="Hide to prevent landmark dependence"
          on={profile.markers}
          change={(v) => set("markers", v)}
        />
        <Toggle
          icon={<Volume2 />}
          title="Sound feedback"
          sub="Soft local tones after interaction"
          on={profile.sound}
          change={(v) => set("sound", v)}
        />
        <Toggle
          icon={<Vibrate />}
          title="Vibration"
          sub="Gentle optional haptics"
          on={profile.haptics}
          change={(v) => set("haptics", v)}
        />
        <Toggle
          icon={<Accessibility />}
          title="Large text"
          sub="Increase interface scale"
          on={profile.largeText}
          change={(v) => set("largeText", v)}
        />
        <Toggle
          icon={<Accessibility />}
          title="Reduced motion"
          sub="Remove nonessential movement"
          on={profile.reducedMotion}
          change={(v) => set("reducedMotion", v)}
        />
        <ReminderSettings profile={profile} setProfile={setProfile} />
        <button onClick={exp}>
          <Download /> Export progress
        </button>
        <button onClick={() => file.current?.click()}>
          <Upload /> Import with backup
        </button>
        <input
          hidden
          ref={file}
          type="file"
          accept="application/json"
          onChange={imp}
        />
        <button
          className="danger"
          onClick={() =>
            confirm("Reset all progress? An exported backup is recommended.") &&
            setProfile({ ...initial, onboarded: true, diagnosed: true })
          }
        >
          <RotateCcw /> Reset progress
        </button>
      </div>
    </>
  );
}
function Head({ title, sub }: { title: string; sub: string }) {
  return (
    <header className="page-head">
      <p className="eyebrow">FRETBOARD QUEST</p>
      <h1>{title}</h1>
      <p className="muted">{sub}</p>
    </header>
  );
}
function ModeCard({
  title,
  text,
  go,
}: {
  title: string;
  text: string;
  go: () => void;
}) {
  return (
    <button onClick={go}>
      <Target />
      <b>{title}</b>
      <small>{text}</small>
      <ChevronRight />
    </button>
  );
}
function Select({
  label,
  value,
  change,
  options,
}: {
  label: string;
  value: string;
  change: (v: string) => void;
  options: string[];
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => change(e.target.value)}>
        {options.map((x) => (
          <option key={x} value={x}>
            {x[0].toUpperCase() + x.slice(1)}
          </option>
        ))}
      </select>
    </label>
  );
}
function Toggle({
  icon,
  title,
  sub,
  on,
  change,
}: {
  icon: React.ReactNode;
  title: string;
  sub: string;
  on: boolean;
  change: (v: boolean) => void;
}) {
  return (
    <label>
      {icon}
      <span>
        {title}
        <small>{sub}</small>
      </span>
      <input
        aria-label={title}
        type="checkbox"
        checked={on}
        onChange={(e) => change(e.target.checked)}
      />
    </label>
  );
}
export default App;
