import { useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Music2,
  Settings2,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import type { Profile } from "./engine";
import { sectionReadiness } from "./songs";
import {
  adaptivePracticeMix,
  nextProgressAction,
  practiceDays,
  practiceMinutes,
  readinessScores,
  skillBreakdown,
  timeDistribution,
  weaknessInbox,
  type ProgressSkill,
} from "./progress";
import {
  annualHeatmap,
  capstoneShowcase,
  currentJourneyLevel,
  guitarIdentity,
  journeyMilestones,
  journeyPersonalRecords,
  journeyReview,
  practiceStory,
  skillTrees,
  totalPracticeMinutes,
} from "./journey";

type Range = 7 | 30 | 9999;
const skillNames: Record<ProgressSkill, string> = {
  fretboard: "Fretboard knowledge",
  chords: "Chords",
  rhythm: "Rhythm",
  theory: "Theory",
  ear: "Ear training",
  technique: "Technique",
  songs: "Songs",
  performance: "Performance",
};

export function ProgressSystem({
  profile,
  setProfile,
  openPractice,
  openSongs,
  openLearn,
  startFretboard,
}: {
  profile: Profile;
  setProfile: (profile: Profile) => void;
  openPractice: () => void;
  openSongs: () => void;
  openLearn: () => void;
  startFretboard: () => void;
}) {
  const [view, setView] = useState<
      | "journey"
      | "skills"
      | "reviews"
      | "analytics"
      | "history"
      | "goals"
      | "journal"
      | "showcase"
    >("journey"),
    [range, setRange] = useState<Range>(30),
    [goalTitle, setGoalTitle] = useState(""),
    [goalTarget, setGoalTarget] = useState(4),
    [journalWin, setJournalWin] = useState(""),
    [journalChallenge, setJournalChallenge] = useState(""),
    [journalNext, setJournalNext] = useState(""),
    [customizing, setCustomizing] = useState(false);
  const skills = useMemo(() => skillBreakdown(profile), [profile]),
    readiness = useMemo(() => readinessScores(profile), [profile]),
    action = useMemo(() => nextProgressAction(profile), [profile]),
    weaknesses = useMemo(() => weaknessInbox(profile), [profile]),
    days = useMemo(
      () => practiceDays(profile, range === 9999 ? 90 : range),
      [profile, range],
    ),
    distribution = useMemo(
      () => timeDistribution(profile, range),
      [profile, range],
    ),
    sessionsInRange = profile.sessions.filter(
      (session) => Date.now() - session.ended < range * 86400000,
    ),
    firstAccuracy = sessionsInRange[0]?.accuracy ?? 0,
    latestAccuracy = sessionsInRange.at(-1)?.accuracy ?? 0,
    accuracyChange = latestAccuracy - firstAccuracy,
    weekly = useMemo(() => journeyReview(profile, "week"), [profile]),
    monthly = useMemo(() => journeyReview(profile, "month"), [profile]),
    identity = useMemo(() => guitarIdentity(profile), [profile]),
    journeyLevel = useMemo(() => currentJourneyLevel(profile), [profile]),
    journeyTimeline = useMemo(() => journeyMilestones(profile), [profile]),
    records = useMemo(() => journeyPersonalRecords(profile), [profile]),
    trees = useMemo(() => skillTrees(profile), [profile]),
    year = useMemo(() => annualHeatmap(profile), [profile]),
    showcase = useMemo(() => capstoneShowcase(profile), [profile]),
    widgets = new Set(profile.journeyWidgets);
  const launchAction = () => {
    if (action.type === "fretboard") startFretboard();
    else if (action.type === "song") openSongs();
    else if (action.type === "lesson") openLearn();
    else openPractice();
  };
  return (
    <div className="progress-system">
      <div className="progress-tabs" role="tablist" aria-label="Progress views">
        {(
          [
            "journey",
            "skills",
            "reviews",
            "analytics",
            "history",
            "goals",
            "journal",
            "showcase",
          ] as const
        ).map((id) => (
          <button
            role="tab"
            aria-selected={view === id}
            className={view === id ? "on" : ""}
            onClick={() => setView(id)}
            key={id}
          >
            {id[0].toUpperCase() + id.slice(1)}
          </button>
        ))}
      </div>

      {view === "journey" && (
        <>
          <section className="journey-identity">
            <div>
              <p className="eyebrow">MY GUITAR JOURNEY</p>
              <h1>{identity.role}</h1>
              <p>{identity.description}</p>
              <span>{journeyLevel.title}</span>
            </div>
            <button
              className="secondary"
              onClick={() => setCustomizing(!customizing)}
            >
              <Settings2 /> Customize
            </button>
            {customizing && (
              <div className="journey-widget-picker">
                {[
                  "identity",
                  "summary",
                  "recommendation",
                  "goals",
                  "records",
                  "milestones",
                ].map((widget) => (
                  <label key={widget}>
                    <input
                      type="checkbox"
                      checked={widgets.has(widget)}
                      onChange={() =>
                        setProfile({
                          ...profile,
                          journeyWidgets: widgets.has(widget)
                            ? profile.journeyWidgets.filter(
                                (item) => item !== widget,
                              )
                            : [...profile.journeyWidgets, widget],
                        })
                      }
                    />
                    {widget}
                  </label>
                ))}
              </div>
            )}
          </section>
          {widgets.has("summary") && (
            <section className="journey-story">
              <Sparkles />
              <div>
                <p className="eyebrow">MY PRACTICE STORY</p>
                <p>{practiceStory(profile)}</p>
              </div>
            </section>
          )}
          <section className="progress-hero">
            <div>
              <small>ALL-TIME PRACTICE</small>
              <strong>{totalPracticeMinutes(profile)}</strong>
              <span>focused minutes</span>
            </div>
            <div>
              <small>THIS WEEK</small>
              <strong>{weekly.activeDays}</strong>
              <span>active days</span>
            </div>
            <div>
              <small>RETENTION DUE</small>
              <strong>
                {
                  Object.values(profile.catalogProgress).filter(
                    (item) =>
                      item.status === "review-due" ||
                      (item.reviewDue ?? Infinity) <= Date.now(),
                  ).length
                }
              </strong>
              <span>skills ready</span>
            </div>
            <div>
              <small>MILESTONES</small>
              <strong>{journeyTimeline.length}</strong>
              <span>earned through evidence</span>
            </div>
          </section>
          {widgets.has("recommendation") && (
            <section className="next-progress-action">
              <div>
                <p className="eyebrow">NEXT BEST ACTION</p>
                <h2>{action.title}</h2>
                <p>{action.detail}</p>
              </div>
              <button className="primary" onClick={launchAction}>
                <Zap /> Start now
              </button>
            </section>
          )}
          {widgets.has("goals") && (
            <section className="progress-panel">
              <header>
                <div>
                  <p className="eyebrow">CURRENT GOALS</p>
                  <h2>Your next meaningful outcomes</h2>
                </div>
                <button onClick={() => setView("goals")}>Manage</button>
              </header>
              {profile.coach.goals.slice(0, 3).map((goal) => (
                <p key={goal.id}>
                  <b>{goal.title}</b> · {goal.progress}/{goal.target}{" "}
                  {goal.unit}
                </p>
              ))}
              {!profile.coach.goals.length && (
                <p className="muted">
                  Add a goal to connect practice with the guitarist you want to
                  become.
                </p>
              )}
            </section>
          )}
          <section className="journey-context-grid">
            <article>
              <small>CURRENT PATH</small>
              <b>
                {profile.coach.profile.styles[0]
                  ? `${profile.coach.profile.styles[0]} Guitar`
                  : "Core Guitar Academy"}
              </b>
              <span>
                {profile.coach.profile.goals[0] ??
                  "Build complete musicianship"}
              </span>
            </article>
            <article>
              <small>CURRENT CAPSTONE</small>
              <b>
                {Object.entries(profile.capstonePlans)
                  .find(([, plan]) => plan.status !== "complete")?.[0]
                  ?.replaceAll("-", " ") ?? "Choose your first capstone"}
              </b>
              <button onClick={openLearn}>Open capstones</button>
            </article>
            <article>
              <small>MONTHLY SUMMARY</small>
              <b>{monthly.minutes} focused minutes</b>
              <span>{monthly.highlight}</span>
            </article>
          </section>
          {widgets.has("records") && (
            <section className="progress-panel">
              <header>
                <div>
                  <p className="eyebrow">PERSONAL RECORDS</p>
                  <h2>Your strongest evidence</h2>
                </div>
                <button onClick={() => setView("history")}>All records</button>
              </header>
              <div className="record-grid">
                {records.slice(0, 4).map(([name, value]) => (
                  <div key={name}>
                    <small>{name}</small>
                    <b>{value}</b>
                  </div>
                ))}
              </div>
            </section>
          )}
          {widgets.has("milestones") && (
            <section className="progress-panel">
              <header>
                <div>
                  <p className="eyebrow">LATEST MILESTONES</p>
                  <h2>Skills worth celebrating</h2>
                </div>
                <button onClick={() => setView("history")}>Timeline</button>
              </header>
              <div className="milestone-list">
                {journeyTimeline.slice(0, 3).map((item) => (
                  <article key={item.id}>
                    <CheckCircle2 />
                    <div>
                      <b>{item.title}</b>
                      <span>{item.detail}</span>
                    </div>
                  </article>
                ))}
                {!journeyTimeline.length && (
                  <p className="muted">
                    Your first demonstrated milestone will appear here.
                  </p>
                )}
              </div>
            </section>
          )}
          <section className="progress-panel">
            <header>
              <div>
                <p className="eyebrow">HONEST READINESS</p>
                <h2>Five kinds of progress</h2>
              </div>
            </header>
            <div className="readiness-grid">
              {Object.entries(readiness).map(([name, score]) => (
                <div key={name}>
                  <span>{name}</span>
                  <b>{score}%</b>
                  <i>
                    <em style={{ width: `${score}%` }} />
                  </i>
                </div>
              ))}
            </div>
            <p className="muted">
              Knowledge measures recall. Retention requires repeated sessions.
              Performance requires full-run evidence—one correct answer never
              counts as complete mastery.
            </p>
          </section>
          <section className="progress-panel">
            <header>
              <div>
                <p className="eyebrow">CONSISTENCY</p>
                <h2>Last 28 days</h2>
              </div>
              <span>
                {
                  practiceDays(profile).filter(
                    (day) => day.minutes || day.sessions,
                  ).length
                }{" "}
                active days
              </span>
            </header>
            <div className="practice-calendar">
              {practiceDays(profile).map((day) => (
                <span
                  key={day.key}
                  title={`${day.key}: ${day.minutes} min`}
                  className={`d${Math.min(4, Math.ceil(day.minutes / 10) + (day.sessions ? 1 : 0))}`}
                />
              ))}
            </div>
          </section>
          <section className="progress-panel">
            <header>
              <div>
                <p className="eyebrow">SKILL TREES</p>
                <h2>How your musicianship connects</h2>
              </div>
            </header>
            <div className="skill-trees">
              {trees.map((tree) => (
                <article key={tree.title}>
                  <b>{tree.title}</b>
                  <div>
                    {tree.nodes.map((node) => (
                      <span className={node.status} key={node.id}>
                        {node.title}
                        <small>{node.status.replaceAll("-", " ")}</small>
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </>
      )}

      {view === "skills" && (
        <>
          <section className="progress-panel">
            <header>
              <div>
                <p className="eyebrow">WHOLE-GUITAR VIEW</p>
                <h2>Skill-area breakdown</h2>
              </div>
            </header>
            <div className="skill-score-list">
              {(Object.entries(skills) as [ProgressSkill, number][]).map(
                ([skill, score]) => (
                  <button
                    key={skill}
                    onClick={
                      skill === "songs" || skill === "performance"
                        ? openSongs
                        : skill === "fretboard"
                          ? startFretboard
                          : openLearn
                    }
                  >
                    <span>{skillNames[skill]}</span>
                    <i>
                      <em style={{ width: `${score}%` }} />
                    </i>
                    <b>{score}%</b>
                  </button>
                ),
              )}
            </div>
          </section>
          <section className="progress-panel">
            <header>
              <div>
                <p className="eyebrow">TIME BALANCE</p>
                <h2>Where practice went</h2>
              </div>
            </header>
            {distribution.length ? (
              <div className="distribution-list">
                {distribution.map(([skill, minutes]) => (
                  <div key={skill}>
                    <span>{skill}</span>
                    <b>{minutes} min</b>
                    <i
                      style={{
                        width: `${Math.max(8, (minutes / distribution[0][1]) * 100)}%`,
                      }}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted">
                Complete a coached session to reveal your practice balance.
              </p>
            )}
          </section>
          <section className="progress-panel">
            <header>
              <div>
                <p className="eyebrow">SONG READINESS</p>
                <h2>Your repertoire</h2>
              </div>
              <button onClick={openSongs}>Open Songs</button>
            </header>
            <div className="song-readiness-list">
              {profile.coach.songs.map((song) => (
                <article key={song.id}>
                  <div>
                    <b>{song.title}</b>
                    <small>
                      {song.completion}% overall · {song.recordings.length}{" "}
                      takes
                    </small>
                  </div>
                  {song.sections.map((section) => (
                    <span key={section.id}>
                      {section.name}: {sectionReadiness(section)}/5 ·{" "}
                      {section.bestCleanBpm || "—"}/{song.tempo} BPM
                    </span>
                  ))}
                </article>
              ))}
              {!profile.coach.songs.length && (
                <p className="muted">
                  Create a song project to track performance readiness.
                </p>
              )}
            </div>
          </section>
        </>
      )}

      {view === "reviews" && (
        <>
          <section className="review-comparison">
            {[weekly, monthly].map((review) => (
              <article key={review.period}>
                <small>{review.period.toUpperCase()} REVIEW</small>
                <h2>{review.minutes} focused minutes</h2>
                <p>{review.highlight}</p>
                <ul>
                  <li>{review.activeDays} active days</li>
                  <li>{review.retentionCompleted} retention reviews</li>
                  <li>Strongest: {review.strongest}</li>
                  <li>Focus next: {review.weakest}</li>
                  <li>Genre: {review.mostPracticedGenre}</li>
                </ul>
                <b>{review.recommendation}</b>
              </article>
            ))}
          </section>
          <section className="progress-panel weakness-panel">
            <header>
              <div>
                <p className="eyebrow">WEAKNESS INBOX</p>
                <h2>Highest-value repairs</h2>
              </div>
            </header>
            {weaknesses.map((item, index) => (
              <button
                key={item.id}
                onClick={item.area === "Song" ? openSongs : startFretboard}
              >
                <strong>{index + 1}</strong>
                <div>
                  <small>{item.area}</small>
                  <b>{item.title}</b>
                  <span>{item.detail}</span>
                </div>
                <Zap />
              </button>
            ))}
            {!weaknesses.length && (
              <p className="muted">
                No weakness evidence yet. Complete a session to create a useful
                repair list.
              </p>
            )}
          </section>
          <section className="progress-panel">
            <header>
              <div>
                <p className="eyebrow">ADAPTIVE PLAN</p>
                <h2>How Practice Now should divide time</h2>
              </div>
              <button onClick={openPractice}>Open Practice</button>
            </header>
            <div className="adaptive-mix">
              {adaptivePracticeMix(profile).map((item) => (
                <div key={item.label}>
                  <b>{item.percent}%</b>
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </section>
          <section className="progress-panel">
            <header>
              <div>
                <p className="eyebrow">WEEKLY COACH REPORT</p>
                <h2>{practiceMinutes(profile, 7)} focused minutes</h2>
              </div>
            </header>
            <p>
              {distribution.length
                ? `You invested most in ${distribution[0][0]}. ${weaknesses[0] ? `Your best next repair is ${weaknesses[0].title}.` : "Keep the balance steady."}`
                : "Complete one short guided session to generate a meaningful report."}
            </p>
            <ul>
              <li>
                Improvement: accuracy {accuracyChange >= 0 ? "+" : ""}
                {accuracyChange}% in the selected period.
              </li>
              <li>
                Most practiced: {distribution[0]?.[0] ?? "No activity yet"}.
              </li>
              <li>
                Next-week priority: {weaknesses[0]?.title ?? action.title}.
              </li>
            </ul>
          </section>
        </>
      )}

      {view === "analytics" && (
        <>
          <section className="progress-panel">
            <header>
              <div>
                <p className="eyebrow">PRACTICE HEATMAP</p>
                <h2>One year of showing up</h2>
              </div>
              <span>
                {year.filter((day) => day.minutes || day.sessions).length}{" "}
                active days
              </span>
            </header>
            <div
              className="annual-heatmap"
              aria-label="Annual practice heatmap"
            >
              {year.map((day) => (
                <span
                  key={day.key}
                  title={`${day.key}: ${day.minutes} min`}
                  className={`d${Math.min(4, Math.ceil(day.minutes / 10) + (day.sessions ? 1 : 0))}`}
                />
              ))}
            </div>
          </section>
          <section className="progress-panel">
            <header>
              <div>
                <p className="eyebrow">PRACTICE TIME OVER TIME</p>
                <h2>Last 30 days</h2>
              </div>
            </header>
            <div className="progress-trend" aria-label="Practice time chart">
              {practiceDays(profile, 30).map((day) => (
                <span
                  key={day.key}
                  title={`${day.key}: ${day.minutes} min`}
                  style={{
                    height: `${Math.max(4, Math.min(100, day.minutes * 4))}%`,
                  }}
                />
              ))}
            </div>
          </section>
          <section className="progress-panel">
            <header>
              <div>
                <p className="eyebrow">SKILL DISTRIBUTION</p>
                <h2>Where your practice went</h2>
              </div>
            </header>
            <div className="distribution-list">
              {distribution.map(([skill, minutes]) => (
                <div key={skill}>
                  <span>{skill}</span>
                  <b>{minutes} min</b>
                  <i
                    style={{
                      width: `${Math.max(8, (minutes / (distribution[0]?.[1] || 1)) * 100)}%`,
                    }}
                  />
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {view === "history" && (
        <>
          <div className="range-switch" aria-label="Progress time range">
            {([7, 30, 9999] as Range[]).map((value) => (
              <button
                className={range === value ? "on" : ""}
                onClick={() => setRange(value)}
                key={value}
              >
                {value === 9999 ? "All time" : `${value} days`}
              </button>
            ))}
          </div>
          <section className="progress-panel">
            <header>
              <div>
                <p className="eyebrow">IMPROVEMENT TREND</p>
                <h2>Accuracy and activity</h2>
              </div>
              <span>
                {accuracyChange >= 0 ? "+" : ""}
                {accuracyChange}% accuracy
              </span>
            </header>
            <div className="progress-trend">
              {days.map((day) => (
                <span
                  key={day.key}
                  title={`${day.key}: ${day.minutes} min`}
                  style={{
                    height: `${Math.max(5, Math.min(100, day.minutes * 4 + day.sessions * 12))}%`,
                  }}
                />
              ))}
            </div>
          </section>
          <section className="progress-panel">
            <header>
              <div>
                <p className="eyebrow">PERSONAL RECORDS</p>
                <h2>Your best evidence</h2>
              </div>
              <Trophy />
            </header>
            <div className="record-grid">
              {records.map(([name, value]) => (
                <div key={name}>
                  <small>{name}</small>
                  <b>{value}</b>
                </div>
              ))}
            </div>
          </section>
          <section className="progress-panel">
            <header>
              <div>
                <p className="eyebrow">MILESTONES</p>
                <h2>Learning timeline</h2>
              </div>
            </header>
            <div className="milestone-list">
              {journeyTimeline.map((item) => (
                <article key={item.id}>
                  <CheckCircle2 />
                  <div>
                    <b>{item.title}</b>
                    <span>{item.detail}</span>
                    <small>
                      {new Date(item.earnedAt).toLocaleDateString()}
                    </small>
                  </div>
                </article>
              ))}
              {!journeyTimeline.length && (
                <p className="muted">
                  Mastered lessons, recordings, and achievements will appear
                  here.
                </p>
              )}
            </div>
          </section>
          <section className="progress-panel">
            <header>
              <div>
                <p className="eyebrow">RECORDING HISTORY</p>
                <h2>Compare evidence over time</h2>
              </div>
              <Music2 />
            </header>
            <div className="recording-history">
              {profile.coach.songs.flatMap((song) =>
                song.recordings.map((recording) => (
                  <article key={recording.id}>
                    <div>
                      <b>
                        {song.title} · {recording.name}
                      </b>
                      <small>
                        {new Date(recording.createdAt).toLocaleDateString()} ·{" "}
                        {Math.round(recording.durationMs / 1000)} sec
                      </small>
                    </div>
                    <span>
                      {Object.entries(recording.review)
                        .filter(([, value]) => value === true)
                        .map(([key]) => key)
                        .join(" · ") || "Awaiting self-review"}
                    </span>
                    <span>
                      {recording.markers?.length ?? 0} mistake markers
                    </span>
                  </article>
                )),
              )}
              {!profile.coach.songs.some((song) => song.recordings.length) && (
                <p className="muted">
                  Saved local song recordings will be compared here.
                </p>
              )}
            </div>
          </section>
        </>
      )}

      {view === "goals" && (
        <>
          <section className="progress-panel goal-builder">
            <header>
              <div>
                <p className="eyebrow">MEASURABLE GOALS</p>
                <h2>Choose an outcome</h2>
              </div>
              <Target />
            </header>
            <div>
              <input
                placeholder="Example: Practice four days this week"
                value={goalTitle}
                onChange={(event) => setGoalTitle(event.target.value)}
              />
              <label>
                Target
                <input
                  type="number"
                  min="1"
                  value={goalTarget}
                  onChange={(event) =>
                    setGoalTarget(Math.max(1, Number(event.target.value)))
                  }
                />
              </label>
              <button
                className="primary"
                disabled={!goalTitle.trim()}
                onClick={() => {
                  const now = Date.now();
                  setProfile({
                    ...profile,
                    coach: {
                      ...profile.coach,
                      goals: [
                        ...profile.coach.goals,
                        {
                          id: crypto.randomUUID(),
                          title: goalTitle.trim(),
                          target: goalTarget,
                          progress: 0,
                          unit: "repetitions",
                          deadline: "",
                          notes: "",
                          complete: false,
                          createdAt: now,
                        },
                      ],
                    },
                  });
                  setGoalTitle("");
                }}
              >
                Add goal
              </button>
            </div>
          </section>
          <section className="progress-panel">
            <header>
              <div>
                <p className="eyebrow">ACTIVE GOALS</p>
                <h2>Milestones with actions</h2>
              </div>
            </header>
            <div className="goal-list">
              {profile.coach.goals.map((goal) => (
                <article key={goal.id}>
                  <div>
                    <b>{goal.title}</b>
                    <span>
                      {goal.progress}/{goal.target} {goal.unit}
                    </span>
                    <i>
                      <em
                        style={{
                          width: `${Math.min(100, (goal.progress / goal.target) * 100)}%`,
                        }}
                      />
                    </i>
                  </div>
                  <button
                    onClick={() =>
                      setProfile({
                        ...profile,
                        coach: {
                          ...profile.coach,
                          goals: profile.coach.goals.map((item) =>
                            item.id === goal.id
                              ? {
                                  ...item,
                                  progress: Math.min(
                                    item.target,
                                    item.progress + 1,
                                  ),
                                  complete: item.progress + 1 >= item.target,
                                }
                              : item,
                          ),
                        },
                      })
                    }
                  >
                    +1
                  </button>
                  <button onClick={openPractice}>
                    <Clock /> Practice
                  </button>
                </article>
              ))}
              {!profile.coach.goals.length && (
                <p className="muted">
                  Add a specific goal so practice can connect effort to an
                  outcome.
                </p>
              )}
            </div>
          </section>
        </>
      )}

      {view === "journal" && (
        <>
          <section className="progress-panel journal-editor">
            <header>
              <div>
                <p className="eyebrow">GUITAR JOURNAL</p>
                <h2>Remember what practice felt like</h2>
              </div>
              <BookOpen />
            </header>
            <label>
              Today's win
              <input
                value={journalWin}
                placeholder="Example: Barre chords finally clicked"
                onChange={(event) => setJournalWin(event.target.value)}
              />
            </label>
            <label>
              Current challenge
              <input
                value={journalChallenge}
                placeholder="Example: I still rush sixteenth notes"
                onChange={(event) => setJournalChallenge(event.target.value)}
              />
            </label>
            <label>
              Next small action
              <input
                value={journalNext}
                placeholder="Example: Repeat the bridge at 60 BPM"
                onChange={(event) => setJournalNext(event.target.value)}
              />
            </label>
            <button
              className="primary"
              disabled={!journalWin.trim() && !journalChallenge.trim()}
              onClick={() => {
                setProfile({
                  ...profile,
                  coach: {
                    ...profile.coach,
                    journal: [
                      ...profile.coach.journal,
                      {
                        id: crypto.randomUUID(),
                        date: Date.now(),
                        practiced: [],
                        improved: journalWin.trim() || "Not recorded",
                        difficult: journalChallenge.trim() || "Not recorded",
                        next: journalNext.trim() || "Continue the current plan",
                        mood: "steady",
                        energy: 3,
                        fatigue: 3,
                        confidence: 3,
                      },
                    ],
                  },
                });
                setJournalWin("");
                setJournalChallenge("");
                setJournalNext("");
              }}
            >
              Save reflection locally
            </button>
          </section>
          <section className="progress-panel">
            <header>
              <div>
                <p className="eyebrow">PAST REFLECTIONS</p>
                <h2>Your practice thoughts</h2>
              </div>
            </header>
            <div className="journal-list">
              {[...profile.coach.journal].reverse().map((entry) => (
                <article key={entry.id}>
                  <small>{new Date(entry.date).toLocaleDateString()}</small>
                  <b>{entry.improved}</b>
                  <span>Challenge: {entry.difficult}</span>
                  <span>Next: {entry.next}</span>
                </article>
              ))}
              {!profile.coach.journal.length && (
                <p className="muted">
                  Your first honest reflection will appear here.
                </p>
              )}
            </div>
          </section>
        </>
      )}

      {view === "showcase" && (
        <section className="progress-panel">
          <header>
            <div>
              <p className="eyebrow">CAPSTONE SHOWCASE</p>
              <h2>Work worth remembering</h2>
            </div>
            <Trophy />
          </header>
          <div className="showcase-grid">
            {showcase.map((item) => (
              <article key={item.id}>
                <small>{new Date(item.completedAt).toLocaleDateString()}</small>
                <h3>{item.id.replaceAll("-", " ")}</h3>
                <p>{item.recordings.length} related local recordings</p>
                <p>{[...new Set(item.skills)].join(" · ")}</p>
              </article>
            ))}
            {!showcase.length && (
              <div>
                <Music2 />
                <p>
                  Completed capstones, their recordings, dates, and skills will
                  appear here.
                </p>
                <button onClick={openLearn}>Explore capstones</button>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
