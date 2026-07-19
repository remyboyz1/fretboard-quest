import { useMemo, useState } from "react";
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Gamepad2,
  Lock,
  Search,
  Target,
} from "lucide-react";
import {
  allLessons,
  filterLessons,
  learningPaths,
  lockedReason,
  nextCatalogLesson,
  recordLessonEvidence,
  skillLevels,
  type CatalogFilters,
  type CatalogProgress,
  type LearningPath,
  type Lesson,
} from "./catalog";
import type { Mode, Profile } from "./engine";
import { capstoneProjects } from "./catalog-phase4";
import { LessonCoach } from "./LessonCoach";
import { coachForLesson } from "./lesson-registry";
import {
  applyPlacementResult,
  buildDailyAcademyPlan,
  coursesForPath,
  placementDomains,
  recommendAcademyLessons,
} from "./academy-coach";

const blankProgress = (lessonId: string): CatalogProgress => ({
  lessonId,
  status: "not-started",
  viewed: false,
  guidedCompleted: false,
  practiceCompleted: false,
  recallPassed: false,
  applicationCompleted: false,
  assessmentPassed: false,
  successfulSessions: 0,
});

export function CatalogView({
  profile,
  setProfile,
  start,
}: {
  profile: Profile;
  setProfile: (profile: Profile) => void;
  start: (config: { mode: Mode; count?: number }) => void;
}) {
  const [selected, setSelected] = useState<Lesson | null>(null);
  const [selectedPath, setSelectedPath] = useState<LearningPath | null>(null);
  const [view, setView] = useState<"path" | "browse" | "capstones">("path");
  const [limit, setLimit] = useState(18);
  const [placementOpen, setPlacementOpen] = useState(false);
  const [placementScores, setPlacementScores] = useState<
    Record<string, number>
  >({});
  const [filters, setFilters] = useState<CatalogFilters>({
    query: "",
    level: "all",
    topic: "all",
    duration: "all",
    microphone: "all",
  });
  const update = (lessonId: string, patch: Partial<CatalogProgress>) => {
    const current =
      profile.catalogProgress[lessonId] ?? blankProgress(lessonId);
    setProfile({
      ...profile,
      catalogProgress: {
        ...profile.catalogProgress,
        [lessonId]: { ...current, ...patch },
      },
    });
  };
  const open = (item: Lesson) => {
    const current = profile.catalogProgress[item.id] ?? blankProgress(item.id);
    setProfile({
      ...profile,
      catalogProgress: {
        ...profile.catalogProgress,
        [item.id]: {
          ...current,
          viewed: true,
          status:
            current.status === "not-started" ? "introduced" : current.status,
        },
      },
      recentlyViewedLessons: [
        item.id,
        ...profile.recentlyViewedLessons.filter((id) => id !== item.id),
      ].slice(0, 8),
    });
    setSelected(item);
  };
  const bookmark = (lessonId: string) => {
    const saved = profile.lessonBookmarks.some(
      (item) => item.lessonId === lessonId,
    );
    setProfile({
      ...profile,
      lessonBookmarks: saved
        ? profile.lessonBookmarks.filter((item) => item.lessonId !== lessonId)
        : [...profile.lessonBookmarks, { lessonId, createdAt: Date.now() }],
    });
  };
  const saveNote = (lessonId: string, text: string) => {
    const remaining = profile.lessonNotes.filter(
      (item) => item.lessonId !== lessonId,
    );
    setProfile({
      ...profile,
      lessonNotes: text.trim()
        ? [...remaining, { lessonId, text, updatedAt: Date.now() }]
        : remaining,
    });
  };
  const recordEvidence = (
    lessonId: string,
    evidence: "guided" | "practice" | "application" | "recall",
  ) => {
    const current =
        profile.catalogProgress[lessonId] ?? blankProgress(lessonId),
      result = recordLessonEvidence(current, evidence),
      lesson = allLessons.find((item) => item.id === lessonId),
      next = lesson ? nextCatalogLesson(lesson) : null,
      advance = current.status !== "mastered" && result.status === "mastered";
    const catalogProgress = {
      ...profile.catalogProgress,
      [lessonId]: result,
      ...(advance && next
        ? {
            [next.id]: {
              ...(profile.catalogProgress[next.id] ?? blankProgress(next.id)),
              viewed: true,
              status:
                profile.catalogProgress[next.id]?.status === "not-started" ||
                !profile.catalogProgress[next.id]
                  ? ("introduced" as const)
                  : profile.catalogProgress[next.id].status,
            },
          }
        : {}),
    };
    setProfile({
      ...profile,
      catalogProgress,
      recentlyViewedLessons:
        advance && next
          ? [
              next.id,
              ...profile.recentlyViewedLessons.filter((id) => id !== next.id),
            ].slice(0, 8)
          : profile.recentlyViewedLessons,
    });
    if (advance) setSelected(next);
  };
  const recommendations = useMemo(
      () => recommendAcademyLessons(profile),
      [profile],
    ),
    dailyPlan = useMemo(() => buildDailyAcademyPlan(profile), [profile]),
    recommended = recommendations[0]?.lesson ?? allLessons[0];
  if (selected) {
    const pilot = coachForLesson(selected);
    if (pilot)
      return (
        <LessonCoach
          lesson={selected}
          profile={profile}
          setProfile={setProfile}
          exit={() => setSelected(null)}
          complete={() => {
            const courseLessons = allLessons.filter(
                (item) => coachForLesson(item)?.courseId === pilot.courseId,
              ),
              next = nextCatalogLesson(courseLessons.at(-1) ?? selected);
            setSelected(next);
          }}
        />
      );
    const reason = lockedReason(selected, profile.catalogProgress);
    const progress =
      profile.catalogProgress[selected.id] ?? blankProgress(selected.id);
    const note =
      profile.lessonNotes.find((item) => item.lessonId === selected.id)?.text ??
      "";
    return (
      <article className="catalog-lesson">
        <button className="catalog-back" onClick={() => setSelected(null)}>
          <ChevronLeft /> Back to{" "}
          {view === "path"
            ? "My path"
            : view === "browse"
              ? "Browse"
              : "Capstones"}
        </button>
        <div className="catalog-lesson-title">
          <div>
            <p className="eyebrow">
              {skillLevels.find((level) => level.id === selected.level)?.title}{" "}
              · {selected.duration} MIN
            </p>
            <h1>{selected.title}</h1>
          </div>
          <button
            className="icon-button"
            aria-label="Bookmark lesson"
            onClick={() => bookmark(selected.id)}
          >
            <Bookmark
              fill={
                profile.lessonBookmarks.some(
                  (item) => item.lessonId === selected.id,
                )
                  ? "currentColor"
                  : "none"
              }
            />
          </button>
        </div>
        <section className="lesson-objective">
          <Target />
          <div>
            <b>Learning objective</b>
            <p>{selected.objective.statement}</p>
          </div>
        </section>
        <section>
          <h2>Why it matters</h2>
          <p>{selected.whyItMatters}</p>
        </section>
        {reason && (
          <section className="lesson-lock">
            <Lock />
            <div>
              <b>Recommended prerequisite</b>
              <p>{reason}</p>
              <button
                className="secondary"
                onClick={() => {
                  const prerequisite = allLessons.find(
                    (item) =>
                      item.id ===
                      selected.prerequisites.find((p) => !p.optional)?.lessonId,
                  );
                  if (prerequisite) open(prerequisite);
                }}
              >
                Open prerequisite
              </button>
            </div>
          </section>
        )}
        {selected.sections.map((section) => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            <p>{section.content}</p>
          </section>
        ))}
        <section>
          <h2>Pick up your guitar</h2>
          <div className="lesson-exercises">
            {selected.exercises.map((exercise) => (
              <div key={exercise.id}>
                <small>{exercise.type}</small>
                <b>{exercise.title}</b>
                <p>{exercise.instruction}</p>
                {exercise.mode && (
                  <button
                    className="secondary"
                    onClick={() => {
                      start({ mode: exercise.mode!, count: 5 });
                    }}
                  >
                    <Gamepad2 /> Start exercise
                  </button>
                )}
                {exercise.type === "guided" && !progress.guidedCompleted && (
                  <button
                    className="secondary"
                    onClick={() => recordEvidence(selected.id, "guided")}
                  >
                    <CheckCircle2 /> Guided work done
                  </button>
                )}
                {exercise.type === "play" && !progress.practiceCompleted && (
                  <button
                    className="secondary"
                    onClick={() => recordEvidence(selected.id, "practice")}
                  >
                    <CheckCircle2 /> Playing work done
                  </button>
                )}
                {exercise.type === "recall" && (
                  <button
                    className="secondary"
                    disabled={progress.successfulSessions >= 2}
                    onClick={() => recordEvidence(selected.id, "recall")}
                  >
                    <Target /> Record clean recall (
                    {Math.min(progress.successfulSessions, 2)}/2)
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
        <section className="lesson-application">
          <b>Musical application · {selected.application.minutes} min</b>
          <p>{selected.application.instruction}</p>
        </section>
        <section>
          <h2>Common mistakes</h2>
          <ul>
            {selected.commonMistakes.map((mistake) => (
              <li key={mistake}>{mistake}</li>
            ))}
          </ul>
        </section>
        <section className="completion-check">
          <h2>Completion check</h2>
          <p>{selected.completionCheck}</p>
          <button
            className={progress.applicationCompleted ? "secondary" : "primary"}
            disabled={progress.applicationCompleted}
            onClick={() => recordEvidence(selected.id, "application")}
          >
            <CheckCircle2 />{" "}
            {progress.applicationCompleted
              ? "Application completed"
              : "Musical application complete"}
          </button>
          <small>
            Mastery requires guided work, playing, musical application, and two
            successful recall sessions. Current status:{" "}
            {progress.status.replace("-", " ")}.
          </small>
          <div
            className="mastery-checklist"
            aria-label="Lesson mastery requirements"
          >
            <span className={progress.guidedCompleted ? "done" : ""}>
              <CheckCircle2 /> Guided work
            </span>
            <span className={progress.practiceCompleted ? "done" : ""}>
              <CheckCircle2 /> Playing work
            </span>
            <span className={progress.applicationCompleted ? "done" : ""}>
              <CheckCircle2 /> Musical application
            </span>
            <span className={progress.successfulSessions >= 2 ? "done" : ""}>
              <CheckCircle2 /> Clean recall{" "}
              {Math.min(progress.successfulSessions, 2)}/2
            </span>
          </div>
          {progress.status !== "mastered" && (
            <p className="completion-guidance">
              Complete every item above. When the final item is recorded, the
              next lesson opens automatically.
            </p>
          )}
        </section>
        <section className="lesson-notes">
          <h2>Personal notes</h2>
          <textarea
            aria-label="Personal lesson notes"
            defaultValue={note}
            placeholder="Fingerings, tempo, questions, or reminders…"
            onBlur={(event) => saveNote(selected.id, event.target.value)}
          />
          <small>Saved locally when you leave this field.</small>
        </section>
      </article>
    );
  }
  if (selectedPath) {
    const pathCourses = coursesForPath(selectedPath);
    return (
      <section className="specialized-path-view">
        <button className="catalog-back" onClick={() => setSelectedPath(null)}>
          <ChevronLeft /> Back to My path
        </button>
        <header>
          <p className="eyebrow">SPECIALIZED PATH</p>
          <h1>{selectedPath.title}</h1>
          <p>{selectedPath.goal}</p>
        </header>
        <div className="specialized-course-list">
          {pathCourses.map((course, courseIndex) => {
            const lessons = course.modules.flatMap((module) => module.lessons),
              mastered = lessons.filter(
                (lesson) =>
                  profile.catalogProgress[lesson.id]?.status === "mastered",
              ).length,
              nextLesson =
                lessons.find(
                  (lesson) =>
                    profile.catalogProgress[lesson.id]?.status !== "mastered",
                ) ?? lessons[0];
            return (
              <article key={course.id}>
                <small>
                  COURSE {courseIndex + 1} · {mastered}/{lessons.length}{" "}
                  MASTERED
                </small>
                <h2>{course.title}</h2>
                <p>{course.description}</p>
                <div className="path-course-lessons">
                  {lessons.map((lesson) => (
                    <button key={lesson.id} onClick={() => open(lesson)}>
                      <span>{lesson.title}</span>
                      <small>
                        {profile.catalogProgress[lesson.id]?.status?.replaceAll(
                          "-",
                          " ",
                        ) ?? "not started"}
                      </small>
                      <ChevronRight />
                    </button>
                  ))}
                </div>
                {nextLesson && (
                  <button className="primary" onClick={() => open(nextLesson)}>
                    {mastered ? "Continue course" : "Start course"}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </section>
    );
  }
  const visible = filterLessons(filters);
  const availableNext = allLessons
    .filter(
      (item) =>
        !lockedReason(item, profile.catalogProgress) &&
        profile.catalogProgress[item.id]?.status !== "mastered",
    )
    .slice(0, 3);
  return (
    <section className="catalog-browser">
      <div
        className="catalog-view-tabs"
        role="tablist"
        aria-label="Catalog views"
      >
        <button
          role="tab"
          aria-selected={view === "path"}
          className={view === "path" ? "on" : ""}
          onClick={() => setView("path")}
        >
          My path
        </button>
        <button
          role="tab"
          aria-selected={view === "browse"}
          className={view === "browse" ? "on" : ""}
          onClick={() => setView("browse")}
        >
          Browse lessons
        </button>
        <button
          role="tab"
          aria-selected={view === "capstones"}
          className={view === "capstones" ? "on" : ""}
          onClick={() => setView("capstones")}
        >
          Capstones
        </button>
      </div>
      {view === "path" && (
        <>
          <section className="academy-placement">
            <div>
              <p className="eyebrow">PLACEMENT</p>
              <h2>
                {profile.diagnosed
                  ? "Placement saved"
                  : "Skip what you already know"}
              </h2>
              <p>
                {profile.diagnosticReport ||
                  "Rate seven foundations. This can waive prerequisites, but never awards mastery."}
              </p>
            </div>
            <button
              className="secondary"
              onClick={() => setPlacementOpen(!placementOpen)}
            >
              {placementOpen
                ? "Close"
                : profile.diagnosed
                  ? "Retake"
                  : "Start placement"}
            </button>
            {placementOpen && (
              <div className="placement-grid">
                {placementDomains.map((domain) => (
                  <label key={domain.id}>
                    {domain.title}
                    <select
                      value={placementScores[domain.id] ?? 0}
                      onChange={(event) =>
                        setPlacementScores({
                          ...placementScores,
                          [domain.id]: Number(event.target.value),
                        })
                      }
                    >
                      <option value="0">New to this</option>
                      <option value="1">Basic control</option>
                      <option value="2">Confident</option>
                      <option value="3">Advanced</option>
                    </select>
                  </label>
                ))}
                <button
                  className="primary"
                  onClick={() => {
                    setProfile(applyPlacementResult(profile, placementScores));
                    setPlacementOpen(false);
                  }}
                >
                  Save placement
                </button>
              </div>
            )}
          </section>
          <div className="catalog-recommend">
            <div>
              <span>START HERE</span>
              <h2>
                {recommendations[0]?.reason ?? "Your first guided lesson"}
              </h2>
              <p>
                {recommended.title} · {recommended.objective.statement}
              </p>
            </div>
            <button className="primary" onClick={() => open(recommended)}>
              {profile.catalogProgress[recommended.id]
                ? "Continue lesson"
                : "Start lesson"}{" "}
              <ChevronRight />
            </button>
          </div>
          <section className="daily-academy-plan">
            <div className="path-heading">
              <div>
                <p className="eyebrow">DAILY PRACTICE COACH</p>
                <h2>Your {profile.dailyMinutes}-minute lesson mix</h2>
              </div>
            </div>
            <div className="catalog-grid">
              {dailyPlan.map((block) => (
                <button
                  className="catalog-card"
                  key={block.lesson.id}
                  onClick={() => open(block.lesson)}
                >
                  <small>
                    {block.role.toUpperCase()} · {block.minutes} MIN
                  </small>
                  <b>{block.lesson.title}</b>
                  <span>{block.reason}</span>
                </button>
              ))}
            </div>
          </section>
          <section className="daily-academy-plan">
            <div className="path-heading">
              <div>
                <p className="eyebrow">SPECIALIZED PATHS</p>
                <h2>Train toward the music you want to play</h2>
              </div>
            </div>
            <div className="catalog-grid">
              {learningPaths.slice(2).map((path) => (
                <button
                  className="catalog-card"
                  key={path.id}
                  disabled={!path.courseIds.length}
                  onClick={() => setSelectedPath(path)}
                >
                  <small>{path.courseIds.length} COURSES</small>
                  <b>{path.title}</b>
                  <span>{path.goal}</span>
                </button>
              ))}
            </div>
          </section>
          <div className="path-next">
            <div className="path-heading">
              <div>
                <p className="eyebrow">YOUR NEXT STEPS</p>
                <h2>Keep moving forward</h2>
              </div>
              <button className="secondary" onClick={() => setView("browse")}>
                View full catalog
              </button>
            </div>
            <div className="catalog-grid">
              {availableNext.map((item) => (
                <button
                  className="catalog-card"
                  key={item.id}
                  onClick={() => open(item)}
                >
                  <div className="catalog-card-top">
                    <span>
                      {
                        skillLevels.find((level) => level.id === item.level)
                          ?.title
                      }
                    </span>
                    <ChevronRight />
                  </div>
                  <h2>{item.title}</h2>
                  <p>{item.objective.statement}</p>
                  <div className="catalog-meta">
                    <span>
                      <Clock /> {item.duration} min
                    </span>
                    <span>{item.skills.join(" · ")}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
          <div className="level-roadmap">
            <div className="path-heading">
              <div>
                <p className="eyebrow">CURRICULUM ROADMAP</p>
                <h2>Beginner to advanced</h2>
              </div>
            </div>
            {skillLevels.map((level) => {
              const levelLessons = allLessons.filter(
                  (item) => item.level === level.id,
                ),
                completed = levelLessons.filter(
                  (item) =>
                    profile.catalogProgress[item.id]?.status === "mastered",
                ).length;
              return (
                <button
                  key={level.id}
                  onClick={() => {
                    setFilters({ ...filters, level: level.id });
                    setLimit(18);
                    setView("browse");
                  }}
                >
                  <span>{level.order}</span>
                  <div>
                    <b>{level.title}</b>
                    <small>
                      {completed}/{levelLessons.length} mastered
                    </small>
                  </div>
                  <ChevronRight />
                </button>
              );
            })}
          </div>
          {(profile.lessonBookmarks.length > 0 ||
            profile.recentlyViewedLessons.length > 0) && (
            <div className="saved-learning">
              <div>
                {profile.lessonBookmarks.length > 0 && (
                  <>
                    <p className="eyebrow">BOOKMARKS</p>
                    {profile.lessonBookmarks
                      .slice(-4)
                      .reverse()
                      .map((bookmark) => {
                        const item = allLessons.find(
                          (lesson) => lesson.id === bookmark.lessonId,
                        );
                        return (
                          item && (
                            <button
                              key={bookmark.lessonId}
                              onClick={() => open(item)}
                            >
                              <Bookmark /> <span>{item.title}</span>{" "}
                              <ChevronRight />
                            </button>
                          )
                        );
                      })}
                  </>
                )}
              </div>
              <div>
                {profile.recentlyViewedLessons.length > 0 && (
                  <>
                    <p className="eyebrow">RECENTLY VIEWED</p>
                    {profile.recentlyViewedLessons.slice(0, 4).map((id) => {
                      const item = allLessons.find(
                        (lesson) => lesson.id === id,
                      );
                      return (
                        item && (
                          <button key={id} onClick={() => open(item)}>
                            <Clock /> <span>{item.title}</span> <ChevronRight />
                          </button>
                        )
                      );
                    })}
                  </>
                )}
              </div>
            </div>
          )}
        </>
      )}
      {view === "browse" && (
        <>
          <div className="catalog-filters">
            <label className="catalog-search">
              <Search />
              <input
                aria-label="Search lessons"
                placeholder="Search lessons and skills"
                value={filters.query}
                onChange={(event) =>
                  setFilters({ ...filters, query: event.target.value })
                }
              />
            </label>
            <select
              aria-label="Filter by level"
              value={filters.level}
              onChange={(event) =>
                setFilters({
                  ...filters,
                  level: event.target.value as CatalogFilters["level"],
                })
              }
            >
              <option value="all">All levels</option>
              {skillLevels.map((level) => (
                <option key={level.id} value={level.id}>
                  {level.title}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by topic"
              value={filters.topic}
              onChange={(event) =>
                setFilters({
                  ...filters,
                  topic: event.target.value as CatalogFilters["topic"],
                })
              }
            >
              <option value="all">All topics</option>
              <option value="instrument">Instrument</option>
              <option value="technique">Technique</option>
              <option value="rhythm">Rhythm</option>
              <option value="chords">Chords</option>
              <option value="fretboard">Fretboard</option>
              <option value="theory">Theory</option>
              <option value="scales">Scales</option>
              <option value="ear">Ear training</option>
              <option value="triads">Triads</option>
              <option value="arpeggios">Arpeggios</option>
              <option value="improvisation">Improvisation</option>
              <option value="repertoire">Songs</option>
              <option value="performance">Performance</option>
            </select>
            <select
              aria-label="Filter by duration"
              value={filters.duration}
              onChange={(event) =>
                setFilters({
                  ...filters,
                  duration: event.target.value as CatalogFilters["duration"],
                })
              }
            >
              <option value="all">Any duration</option>
              <option value="short">5–7 minutes</option>
              <option value="medium">8+ minutes</option>
            </select>
          </div>
          <p className="catalog-count">
            {visible.length} coach-led lessons across the complete academy
          </p>
          <div className="catalog-grid">
            {visible.slice(0, limit).map((item) => {
              const reason = lockedReason(item, profile.catalogProgress),
                progress = profile.catalogProgress[item.id];
              return (
                <button
                  className="catalog-card"
                  key={item.id}
                  onClick={() => open(item)}
                >
                  <div className="catalog-card-top">
                    <span>
                      {
                        skillLevels
                          .find((level) => level.id === item.level)
                          ?.title.split(" · ")[0]
                      }
                    </span>
                    {reason ? <Lock /> : <ChevronRight />}
                  </div>
                  <h2>{item.title}</h2>
                  <p>{item.objective.statement}</p>
                  <div className="catalog-meta">
                    <span>
                      <Clock /> {item.duration} min
                    </span>
                    <span>{item.skills.join(" · ")}</span>
                  </div>
                  {reason && (
                    <small>Preview available · prerequisite recommended</small>
                  )}
                  {progress && (
                    <small>{progress.status.replace("-", " ")}</small>
                  )}
                </button>
              );
            })}
          </div>
          {visible.length > limit && (
            <button
              className="secondary catalog-more"
              onClick={() => setLimit(limit + 18)}
            >
              Show more lessons
            </button>
          )}
        </>
      )}
      {view === "capstones" && (
        <div className="capstone-section">
          <p className="eyebrow">ADVANCED FINAL ASSESSMENT</p>
          <h2>Personal capstone projects</h2>
          <p>
            Choose one project when you are ready. Your plan and evidence stay
            on this device.
          </p>
          <div className="catalog-grid">
            {capstoneProjects.map((project) => {
              const active = profile.capstonePlans[project.id];
              return (
                <article className="catalog-card" key={project.id}>
                  <div className="catalog-card-top">
                    <span>4-WEEK PROJECT</span>
                    {active && <CheckCircle2 />}
                  </div>
                  <h2>{project.title}</h2>
                  <p>{project.brief}</p>
                  <small>{project.evidence.join(" · ")}</small>
                  <button
                    className={active ? "secondary" : "primary"}
                    onClick={() =>
                      setProfile({
                        ...profile,
                        capstonePlans: {
                          ...profile.capstonePlans,
                          [project.id]: active ?? {
                            startedAt: Date.now(),
                            status: "planning",
                          },
                        },
                      })
                    }
                  >
                    {active ? "Capstone selected" : "Choose capstone"}
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
