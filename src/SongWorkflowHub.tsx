import { useEffect, useState } from "react";
import { Music2, Zap } from "lucide-react";
import {
  buildSongPracticePlan,
  capoOptions,
  createSetlist,
  nextSongSection,
  sectionReadiness,
  soundingKey,
  songTransitions,
  updateSong,
  type SongProject,
} from "./songs";
import type { Profile } from "./engine";

type View = "dashboard" | "sections" | "plan" | "performance" | "setlists";
export function SongWorkflowHub({
  view,
  songs,
  song,
  profile,
  setProfile,
  saveSong,
  openSection,
  selectSong,
}: {
  view: View;
  songs: SongProject[];
  song: SongProject | null;
  profile: Profile;
  setProfile: (profile: Profile) => void;
  saveSong: (song: SongProject) => void;
  openSection: (id: string) => void;
  selectSong: (id: string) => void;
}) {
  const [minutes, setMinutes] = useState(20),
    [performanceIndex, setPerformanceIndex] = useState(0),
    [markerType, setMarkerType] = useState("Late change"),
    [markerNote, setMarkerNote] = useState(""),
    [compareIds, setCompareIds] = useState<string[]>([]),
    [markerSeconds, setMarkerSeconds] = useState(0),
    [performanceSeconds, setPerformanceSeconds] = useState(0),
    [countIn, setCountIn] = useState(0),
    [performanceRunning, setPerformanceRunning] = useState(false);
  useEffect(() => {
    if (!performanceRunning) return;
    const timer = window.setInterval(() => {
      if (countIn > 0) setCountIn((value) => Math.max(0, value - 1));
      else setPerformanceSeconds((value) => value + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [performanceRunning, countIn]);
  if (view === "sections") return null;
  if (!songs.length)
    return (
      <div className="empty-song">
        <Music2 />
        <h2>Create a song project first</h2>
        <p>
          Your guided workflow, performance mode, and setlists will appear here.
        </p>
      </div>
    );
  if (view === "setlists") {
    const save = (setlists: typeof profile.coach.setlists) =>
      setProfile({ ...profile, coach: { ...profile.coach, setlists } });
    return (
      <section className="setlist-workspace">
        <header className="workflow-heading">
          <div>
            <p className="eyebrow">PERFORMANCE SETS</p>
            <h2>Setlist planner</h2>
          </div>
          <button
            className="primary"
            onClick={() =>
              save([
                ...profile.coach.setlists,
                createSetlist(`Set ${profile.coach.setlists.length + 1}`),
              ])
            }
          >
            + New setlist
          </button>
        </header>
        {profile.coach.setlists.map((setlist) => (
          <article key={setlist.id}>
            <input
              aria-label="Setlist title"
              value={setlist.title}
              onChange={(e) =>
                save(
                  profile.coach.setlists.map((item) =>
                    item.id === setlist.id
                      ? {
                          ...item,
                          title: e.target.value,
                          updatedAt: Date.now(),
                        }
                      : item,
                  ),
                )
              }
            />
            <input
              type="date"
              aria-label="Performance date"
              value={setlist.performanceDate}
              onChange={(e) =>
                save(
                  profile.coach.setlists.map((item) =>
                    item.id === setlist.id
                      ? {
                          ...item,
                          performanceDate: e.target.value,
                          updatedAt: Date.now(),
                        }
                      : item,
                  ),
                )
              }
            />
            <button
              className="danger"
              onClick={() =>
                save(
                  profile.coach.setlists.filter(
                    (item) => item.id !== setlist.id,
                  ),
                )
              }
            >
              Delete setlist
            </button>
            <p className="setlist-summary">
              About {setlist.songIds.length * 3} min ·{" "}
              {
                new Set(
                  setlist.songIds
                    .map((id) => songs.find((item) => item.id === id)?.tuning)
                    .filter(Boolean),
                ).size
              }{" "}
              tuning setup(s)
            </p>
            <div>
              {songs.map((item) => (
                <label key={item.id}>
                  <input
                    type="checkbox"
                    checked={setlist.songIds.includes(item.id)}
                    onChange={(e) =>
                      save(
                        profile.coach.setlists.map((entry) =>
                          entry.id === setlist.id
                            ? {
                                ...entry,
                                songIds: e.target.checked
                                  ? [...entry.songIds, item.id]
                                  : entry.songIds.filter(
                                      (id) => id !== item.id,
                                    ),
                                updatedAt: Date.now(),
                              }
                            : entry,
                        ),
                      )
                    }
                  />{" "}
                  {item.title} · {item.tuning} · capo {item.capo} ·{" "}
                  {item.completion}%
                </label>
              ))}
            </div>
            {!!setlist.songIds.length && (
              <ol className="setlist-order">
                {setlist.songIds.map((id, index) => {
                  const selectedSong = songs.find((item) => item.id === id);
                  if (!selectedSong) return null;
                  const move = (direction: -1 | 1) => {
                    const target = index + direction;
                    if (target < 0 || target >= setlist.songIds.length) return;
                    const songIds = [...setlist.songIds];
                    [songIds[index], songIds[target]] = [
                      songIds[target],
                      songIds[index],
                    ];
                    save(
                      profile.coach.setlists.map((entry) =>
                        entry.id === setlist.id
                          ? { ...entry, songIds, updatedAt: Date.now() }
                          : entry,
                      ),
                    );
                  };
                  return (
                    <li key={id}>
                      <span>{selectedSong.title}</span>
                      <button
                        disabled={index === 0}
                        onClick={() => move(-1)}
                        aria-label={`Move ${selectedSong.title} up`}
                      >
                        ↑
                      </button>
                      <button
                        disabled={index === setlist.songIds.length - 1}
                        onClick={() => move(1)}
                        aria-label={`Move ${selectedSong.title} down`}
                      >
                        ↓
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
            <textarea
              placeholder="Tuning changes, transitions, and rehearsal notes"
              value={setlist.notes}
              onChange={(e) =>
                save(
                  profile.coach.setlists.map((item) =>
                    item.id === setlist.id
                      ? {
                          ...item,
                          notes: e.target.value,
                          updatedAt: Date.now(),
                        }
                      : item,
                  ),
                )
              }
            />
          </article>
        ))}
      </section>
    );
  }
  if (!song) return null;
  const next = nextSongSection(song),
    transitions = songTransitions(song),
    plan = buildSongPracticePlan(song, minutes),
    current = song.sections[performanceIndex] ?? song.sections[0],
    sounding = soundingKey(song.key, song.capo);
  if (view === "dashboard")
    return (
      <section className="song-dashboard-v2">
        {songs.length > 1 && (
          <label className="song-project-picker">
            Song project
            <select
              value={song.id}
              onChange={(event) => selectSong(event.target.value)}
            >
              {songs.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>
        )}
        <div>
          <p className="eyebrow">CONTINUE SONG</p>
          <h2>{song.title}</h2>
          <p>
            {next
              ? `Next: ${next.name} · ${sectionReadiness(next)}/5 evidence`
              : "Add a section"}
          </p>
          <button
            className="primary"
            disabled={!next}
            onClick={() => next && openSection(next.id)}
          >
            Open section
          </button>
        </div>
        <label className="performance-target">
          Upcoming performance target
          <input
            placeholder="Example: Open mic on August 8"
            value={song.performanceTarget ?? ""}
            onChange={(event) =>
              saveSong(
                updateSong(song, { performanceTarget: event.target.value }),
              )
            }
          />
        </label>
        {next && (
          <div className="song-next-action">
            <b>Recommended action</b>
            <p>
              Loop {next.name} at{" "}
              {next.bestCleanBpm || Math.max(40, song.tempo - 30)} BPM, then
              practice{" "}
              {transitions.find((item) => item.to.id === next.id)?.label ??
                "an adjacent transition"}
              .
            </p>
          </div>
        )}
        <div className="song-transpose">
          <b>Capo and transposition</b>
          <p>
            Shape key {song.key} + capo {song.capo} = sounding key{" "}
            <strong>{sounding}</strong>
          </p>
          {capoOptions(sounding).map((item) => (
            <span key={item.capo}>
              Capo {item.capo}: {item.shapeKey}
            </span>
          ))}
        </div>
        <div className="song-energy-map">
          {song.sections.map((item) => (
            <button
              key={item.id}
              onClick={() => openSection(item.id)}
              style={{ height: `${24 + (item.energy ?? 3) * 9}px` }}
            >
              <span>{item.name}</span>
            </button>
          ))}
        </div>
      </section>
    );
  if (view === "plan")
    return (
      <section className="song-plan-workspace">
        <header className="workflow-heading">
          <div>
            <p className="eyebrow">GUIDED SONG WORKFLOW</p>
            <h2>{minutes}-minute practice plan</h2>
          </div>
          <select
            aria-label="Song practice duration"
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
          >
            {[10, 15, 20, 30, 45].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </header>
        <div className="song-plan-timeline">
          {plan.map((block, index) => (
            <article key={block.id}>
              <span>{index + 1}</span>
              <div>
                <b>{block.title}</b>
                <small>
                  {block.minutes} min · {block.type}
                </small>
                <p>{block.instruction}</p>
              </div>
            </article>
          ))}
        </div>
        <button
          className="primary"
          onClick={() =>
            setProfile({
              ...profile,
              coach: {
                ...profile.coach,
                songPracticeQueue: {
                  songId: song.id,
                  songTitle: song.title,
                  blocks: plan,
                  createdAt: Date.now(),
                },
              },
            })
          }
        >
          <Zap /> Send this plan to Practice Now
        </button>
      </section>
    );
  return (
    <section className="performance-workspace">
      <header className="workflow-heading">
        <div>
          <p className="eyebrow">NO-RESTART MODE</p>
          <h2>{song.title} performance</h2>
        </div>
        <strong>
          {countIn > 0
            ? `Count in: ${countIn}`
            : `${String(Math.floor(performanceSeconds / 60)).padStart(2, "0")}:${String(performanceSeconds % 60).padStart(2, "0")}`}
        </strong>
      </header>
      <div className="performance-controls">
        <button
          className="primary"
          onClick={() => {
            if (
              !performanceRunning &&
              performanceSeconds === 0 &&
              countIn === 0
            ) {
              setPerformanceSeconds(0);
              setPerformanceIndex(0);
              setCountIn(4);
            }
            setPerformanceRunning(!performanceRunning);
          }}
        >
          {performanceRunning
            ? "Pause run"
            : performanceSeconds
              ? "Resume run"
              : "Start with 4-count"}
        </button>
        <button
          disabled={!performanceSeconds}
          onClick={() => {
            setPerformanceRunning(false);
            saveSong(
              updateSong(song, {
                sections: song.sections.map((section) => ({
                  ...section,
                  evidence: { ...section.evidence!, fullPerformance: true },
                })),
              }),
            );
          }}
        >
          Finish run
        </button>
      </div>
      {current && (
        <div className="performance-current">
          <small>CURRENT SECTION</small>
          <h2>{current.name}</h2>
          <p>{current.chords || song.progression}</p>
          <p>Next: {song.sections[performanceIndex + 1]?.name ?? "Finish"}</p>
          <button
            className="secondary"
            disabled={performanceIndex === 0}
            onClick={() => setPerformanceIndex(performanceIndex - 1)}
          >
            Previous
          </button>
          <button
            className="primary"
            onClick={() =>
              setPerformanceIndex(
                Math.min(song.sections.length - 1, performanceIndex + 1),
              )
            }
          >
            Next section
          </button>
        </div>
      )}
      <div className="performance-timeline">
        {song.sections.map((item, index) => (
          <button
            className={index === performanceIndex ? "on" : ""}
            key={item.id}
            onClick={() => setPerformanceIndex(index)}
          >
            {item.name}
          </button>
        ))}
      </div>
      <div className="mistake-marker">
        <select
          value={markerType}
          onChange={(e) => setMarkerType(e.target.value)}
        >
          {[
            "Late change",
            "Buzz",
            "Forgot form",
            "Lost tempo",
            "Wrong chord",
            "Noise",
          ].map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <input
          placeholder="Optional note"
          value={markerNote}
          onChange={(e) => setMarkerNote(e.target.value)}
        />
        <input
          type="number"
          min="0"
          aria-label="Recording marker time in seconds"
          value={markerSeconds}
          onChange={(event) =>
            setMarkerSeconds(Math.max(0, Number(event.target.value)))
          }
        />
        <button
          onClick={() => {
            saveSong(
              updateSong(song, {
                performanceMistakes: [
                  ...(song.performanceMistakes ?? []),
                  {
                    sectionId: current?.id ?? "",
                    type: markerType,
                    note: markerNote,
                    createdAt: Date.now(),
                    elapsedMs: performanceSeconds * 1000,
                  },
                ],
              }),
            );
            setMarkerNote("");
          }}
        >
          Mark issue
        </button>
      </div>
      <div className="recording-compare">
        <h3>Compare recordings</h3>
        {song.recordings.map((recording) => (
          <label key={recording.id}>
            <input
              type="checkbox"
              checked={compareIds.includes(recording.id)}
              disabled={
                !compareIds.includes(recording.id) && compareIds.length >= 2
              }
              onChange={(e) =>
                setCompareIds(
                  e.target.checked
                    ? [...compareIds, recording.id]
                    : compareIds.filter((id) => id !== recording.id),
                )
              }
            />{" "}
            {recording.name}
          </label>
        ))}
        <div>
          {compareIds.map((id) => {
            const recording = song.recordings.find((item) => item.id === id)!;
            return (
              <article key={id}>
                <b>{recording.name}</b>
                <small>{Math.round(recording.durationMs / 1000)}s</small>
                <p>
                  {Object.entries(recording.review)
                    .filter(([, value]) => value === true)
                    .map(([key]) => key)
                    .join(" · ") || "No positive evidence rated yet"}
                </p>
                <button
                  onClick={() =>
                    saveSong(
                      updateSong(song, {
                        recordings: song.recordings.map((item) =>
                          item.id === id
                            ? {
                                ...item,
                                markers: [
                                  ...(item.markers ?? []),
                                  {
                                    atMs: markerSeconds * 1000,
                                    type: markerType,
                                    note: markerNote,
                                  },
                                ],
                              }
                            : item,
                        ),
                      }),
                    )
                  }
                >
                  Add marker
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
