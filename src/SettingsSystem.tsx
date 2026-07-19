import { useState, type ReactNode } from "react";
import {
  Accessibility,
  Bell,
  CheckCircle2,
  Download,
  Mic,
  RotateCcw,
  Target,
  Trash2,
  Upload,
  Vibrate,
  Volume2,
} from "lucide-react";
import type { Experience } from "./coach";
import { initial, type Profile } from "./engine";
import { microphoneSupport } from "./audio";
import { notificationSupport } from "./reminders";
import { deleteRecordingBlob } from "./songs";
import { normalizeImport } from "./store";

type View = "learning" | "interface" | "device" | "reminders" | "data";

function hasImportBackup() {
  try {
    return Boolean(localStorage.getItem("fretboard-quest-import-backup"));
  } catch {
    return false;
  }
}

function Choice({
  label,
  value,
  options,
  change,
}: {
  label: string;
  value: string | number;
  options: (string | number)[];
  change: (value: string) => void;
}) {
  return (
    <label className="settings-row">
      <span>
        <b>{label}</b>
      </span>
      <select value={value} onChange={(event) => change(event.target.value)}>
        {options.map((option) => (
          <option value={option} key={option}>
            {typeof option === "string" ? option.replaceAll("-", " ") : option}
          </option>
        ))}
      </select>
    </label>
  );
}

function Switch({
  icon,
  title,
  detail,
  checked,
  change,
  disabled = false,
}: {
  icon: ReactNode;
  title: string;
  detail: string;
  checked: boolean;
  change: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className={`settings-row ${disabled ? "disabled" : ""}`}>
      {icon}
      <span>
        <b>{title}</b>
        <small>{detail}</small>
      </span>
      <input
        aria-label={title}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => change(event.target.checked)}
      />
    </label>
  );
}

function testFeedback(haptics: boolean) {
  if (haptics && navigator.vibrate) navigator.vibrate(35);
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  const context = new Audio(),
    oscillator = context.createOscillator(),
    gain = context.createGain();
  oscillator.frequency.value = 660;
  gain.gain.value = 0.035;
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.16);
  oscillator.stop(context.currentTime + 0.16);
  oscillator.onended = () => void context.close();
}

export function SettingsSystem({
  profile,
  setProfile,
  storage,
  reminders,
  exportData,
  importData,
  fileInput,
  importStatus,
  setImportStatus,
}: {
  profile: Profile;
  setProfile: (profile: Profile) => void;
  storage: string;
  reminders: ReactNode;
  exportData: () => void;
  importData: () => void;
  fileInput: ReactNode;
  importStatus: string;
  setImportStatus: (message: string) => void;
}) {
  const [view, setView] = useState<View>("learning"),
    hapticsAvailable =
      typeof navigator !== "undefined" && "vibrate" in navigator,
    installed =
      typeof matchMedia !== "undefined" &&
      matchMedia("(display-mode: standalone)").matches,
    update = <K extends keyof Profile>(key: K, value: Profile[K]) =>
      setProfile({ ...profile, [key]: value }),
    updateCoach = (patch: Partial<Profile["coach"]["profile"]>) =>
      setProfile({
        ...profile,
        coach: {
          ...profile.coach,
          profile: { ...profile.coach.profile, ...patch },
        },
      });
  const restore = () => {
    try {
      const backup = localStorage.getItem("fretboard-quest-import-backup");
      if (
        backup &&
        confirm(
          "Restore the profile saved immediately before your last import?",
        )
      ) {
        setProfile(normalizeImport(JSON.parse(backup)));
        setImportStatus("Previous profile restored.");
      }
    } catch {
      setImportStatus("The previous backup is damaged and cannot be restored.");
    }
  };
  const resetAll = async () => {
    if (
      !confirm(
        "This resets all learning progress, song projects, goals, and local recordings. Continue?",
      )
    )
      return;
    await Promise.all(
      profile.coach.songs.flatMap((song) =>
        song.recordings.map((recording) => deleteRecordingBlob(recording.id)),
      ),
    );
    setProfile({
      ...initial,
      onboarded: true,
      diagnosed: true,
      coach: {
        ...initial.coach,
        profile: { ...profile.coach.profile, complete: true },
      },
    });
  };
  return (
    <div className="settings-system">
      <section className="settings-summary">
        <div>
          <b>{profile.dailyMinutes} min</b>
          <small>daily plan</small>
        </div>
        <div>
          <b>{profile.coach.profile.experience.replaceAll("-", " ")}</b>
          <small>starting level</small>
        </div>
        <div>
          <b>{profile.coach.profile.instrument}</b>
          <small>instrument</small>
        </div>
      </section>
      <div
        className="settings-tabs"
        role="tablist"
        aria-label="Settings categories"
      >
        {(
          ["learning", "interface", "device", "reminders", "data"] as View[]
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

      {view === "learning" && (
        <section className="settings-section">
          <header>
            <p className="eyebrow">LEARNING PROFILE</p>
            <h2>How the coach teaches you</h2>
            <p>
              These choices affect recommendations, difficulty, notation, and
              instrument advice.
            </p>
          </header>
          <Choice
            label="Daily practice plan"
            value={profile.dailyMinutes}
            options={[5, 10, 15, 20, 30, 45, 60]}
            change={(value) => update("dailyMinutes", Number(value))}
          />
          <Choice
            label="Experience level"
            value={profile.coach.profile.experience}
            options={[
              "complete-beginner",
              "beginner",
              "early-intermediate",
              "intermediate",
              "advanced",
            ]}
            change={(experience) =>
              updateCoach({ experience: experience as Experience })
            }
          />
          <Choice
            label="Instrument"
            value={profile.coach.profile.instrument}
            options={["acoustic", "electric", "both"]}
            change={(instrument) =>
              updateCoach({
                instrument:
                  instrument as Profile["coach"]["profile"]["instrument"],
              })
            }
          />
          <Choice
            label="Tuning"
            value={profile.coach.profile.tuning}
            options={["Standard", "Drop D", "DADGAD", "Open G"]}
            change={(tuning) => updateCoach({ tuning })}
          />
          <Choice
            label="Note spelling"
            value={profile.notation}
            options={["sharps", "flats", "both"]}
            change={(notation) =>
              update("notation", notation as Profile["notation"])
            }
          />
          <Choice
            label="Fret range"
            value={profile.maxFret}
            options={[12, 24]}
            change={(value) => update("maxFret", Number(value) as 12 | 24)}
          />
          <Switch
            icon={<RotateCcw />}
            title="Left-handed fretboard"
            detail="Reverse fret direction throughout drills"
            checked={profile.leftHanded}
            change={(leftHanded) =>
              setProfile({
                ...profile,
                leftHanded,
                coach: {
                  ...profile.coach,
                  profile: {
                    ...profile.coach.profile,
                    handedness: leftHanded ? "left" : "right",
                  },
                },
              })
            }
          />
          <Switch
            icon={<Target />}
            title="Fret markers"
            detail="Hide markers to reduce landmark dependence"
            checked={profile.markers}
            change={(markers) => update("markers", markers)}
          />
          <button
            className="settings-action"
            onClick={() =>
              confirm(
                "Reopen coach setup? Your learning progress will remain saved.",
              ) && updateCoach({ complete: false })
            }
          >
            <RotateCcw /> Revisit complete coach setup
          </button>
        </section>
      )}

      {view === "interface" && (
        <section className="settings-section">
          <header>
            <p className="eyebrow">INTERFACE & ACCESSIBILITY</p>
            <h2>Make the app comfortable</h2>
          </header>
          <Choice
            label="Appearance"
            value={profile.theme}
            options={["dark", "light", "contrast"]}
            change={(theme) => update("theme", theme as Profile["theme"])}
          />
          <Switch
            icon={<Accessibility />}
            title="Large text"
            detail="Increase interface scale and readability"
            checked={profile.largeText}
            change={(largeText) => update("largeText", largeText)}
          />
          <Switch
            icon={<Accessibility />}
            title="Reduced motion"
            detail="Remove nonessential movement"
            checked={profile.reducedMotion}
            change={(reducedMotion) => update("reducedMotion", reducedMotion)}
          />
          <div className="settings-preview">
            <span>Live preview</span>
            <b>C♯ · String 2 · Fret 2</b>
            <small>Touch controls remain at least 44px tall.</small>
          </div>
        </section>
      )}

      {view === "device" && (
        <section className="settings-section">
          <header>
            <p className="eyebrow">DEVICE & FEEDBACK</p>
            <h2>Local hardware features</h2>
            <p>No audio is uploaded. Support varies by browser and device.</p>
          </header>
          <div className="capability-grid">
            <div>
              <Mic />
              <b>Microphone</b>
              <span>{microphoneSupport()}</span>
            </div>
            <div>
              <Vibrate />
              <b>Haptics</b>
              <span>{hapticsAvailable ? "available" : "unsupported"}</span>
            </div>
            <div>
              <Bell />
              <b>Notifications</b>
              <span>{notificationSupport() ? "available" : "unsupported"}</span>
            </div>
            <div>
              <Download />
              <b>Installed app</b>
              <span>{installed ? "installed" : "browser mode"}</span>
            </div>
          </div>
          <Switch
            icon={<Volume2 />}
            title="Sound feedback"
            detail="Soft tones generated locally"
            checked={profile.sound}
            change={(sound) => update("sound", sound)}
          />
          <Switch
            icon={<Vibrate />}
            title="Vibration"
            detail={
              hapticsAvailable
                ? "Gentle optional haptics"
                : "Not supported by this browser"
            }
            checked={profile.haptics && hapticsAvailable}
            disabled={!hapticsAvailable}
            change={(haptics) => update("haptics", haptics)}
          />
          <button
            className="settings-action"
            onClick={() => testFeedback(profile.haptics)}
          >
            <Volume2 /> Test feedback
          </button>
          <p className="settings-limit">
            Pitch detection works best with one clean note in a quiet room.
            Browser chord recognition remains experimental and should not be
            treated as authoritative.
          </p>
        </section>
      )}

      {view === "reminders" && reminders}

      {view === "data" && (
        <section className="settings-section data-settings">
          <header>
            <p className="eyebrow">LOCAL DATA & SAFETY</p>
            <h2>Your progress stays on this device</h2>
          </header>
          <div className="storage-health">
            <CheckCircle2 />
            <span>
              <b>Progress storage</b>
              <small>{storage}</small>
            </span>
          </div>
          <div className="data-counts">
            <div>
              <b>{profile.sessions.length + profile.coach.sessions.length}</b>
              <span>sessions</span>
            </div>
            <div>
              <b>{profile.coach.songs.length}</b>
              <span>songs</span>
            </div>
            <div>
              <b>
                {profile.coach.songs.reduce(
                  (sum, song) => sum + song.recordings.length,
                  0,
                )}
              </b>
              <span>recordings</span>
            </div>
            <div>
              <b>{Object.keys(profile.catalogProgress).length}</b>
              <span>lessons tracked</span>
            </div>
          </div>
          <button className="settings-action" onClick={exportData}>
            <Download /> Export progress backup
          </button>
          <button className="settings-action" onClick={importData}>
            <Upload /> Import with automatic backup
          </button>
          {fileInput}
          {hasImportBackup() && (
            <button className="settings-action" onClick={restore}>
              <RotateCcw /> Restore pre-import profile
            </button>
          )}
          {importStatus && (
            <p className="settings-status" role="status">
              {importStatus}
            </p>
          )}
          <div className="danger-zone">
            <div>
              <b>Reset all progress</b>
              <p>
                Removes learning history, song projects, goals, and recording
                recordings. Export first.
              </p>
            </div>
            <button onClick={() => void resetAll()}>
              <Trash2 /> Reset everything
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
