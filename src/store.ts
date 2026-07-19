import {
  initial,
  type Attempt,
  type Mode,
  type Profile,
  type Question,
} from "./engine";
import { coachInitial } from "./coach";
import { normalizeSong } from "./songs";
const KEY = "fretboard-quest-v4",
  V3 = "fretboard-quest-v3",
  V2 = "fretboard-quest-v2",
  OLD = "fretboard-quest-v1",
  DB = "fretboard-quest",
  STORE = "state";
const listOr = <T>(value: unknown, fallback: T[] = []): T[] =>
  Array.isArray(value) ? (value as T[]) : fallback;
const recordOr = <T extends object>(value: unknown, fallback: T): T =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as T)
    : fallback;
export function migrateProfile(x: unknown): Profile {
  if (!x || typeof x !== "object") return initial;
  const p = x as Partial<Profile> & { schema?: number };
  if (p.schema === 4 || p.schema === 3) {
    const savedCoach = recordOr(p.coach, initial.coach),
      savedGuitar = recordOr(savedCoach.profile, initial.coach.profile),
      savedAudio = recordOr(
        savedCoach.audioSettings,
        coachInitial.audioSettings,
      ),
      savedImprovisation = recordOr(
        savedCoach.improvisation,
        coachInitial.improvisation,
      );
    return {
      ...initial,
      ...p,
      schema: 4,
      coach: {
        ...initial.coach,
        ...savedCoach,
        profile: {
          ...initial.coach.profile,
          ...savedGuitar,
          goals: listOr(savedGuitar.goals, initial.coach.profile.goals),
          styles: listOr(savedGuitar.styles, initial.coach.profile.styles),
        },
        goals: listOr(savedCoach.goals),
        journal: listOr(savedCoach.journal),
        sessions: listOr(savedCoach.sessions),
        theoryMastery: recordOr(savedCoach.theoryMastery, {}),
        tempoRecords: recordOr(savedCoach.tempoRecords, {}),
        metronomeSettings: {
          ...coachInitial.metronomeSettings,
          ...recordOr(savedCoach.metronomeSettings, {}),
        },
        audioSettings: {
          ...coachInitial.audioSettings,
          ...savedAudio,
          favoriteTunings: listOr(savedAudio.favoriteTunings),
          customTuning: listOr(
            savedAudio.customTuning,
            coachInitial.audioSettings.customTuning,
          ),
        },
        improvisation: {
          ...coachInitial.improvisation,
          ...savedImprovisation,
          favoriteProgressions: listOr(savedImprovisation.favoriteProgressions),
        },
        songs: listOr<Profile["coach"]["songs"][number]>(savedCoach.songs).map(
          normalizeSong,
        ),
        setlists: listOr(savedCoach.setlists),
        songPracticeQueue: savedCoach.songPracticeQueue ?? null,
        notifications: {
          ...coachInitial.notifications,
          ...recordOr(savedCoach.notifications, {}),
        },
      },
      mastery: recordOr(p.mastery, {}),
      sessions: listOr(p.sessions),
      achievements: listOr(p.achievements),
      catalogProgress: recordOr(p.catalogProgress, {}),
      lessonBookmarks: listOr(p.lessonBookmarks),
      lessonNotes: listOr(p.lessonNotes),
      recentlyViewedLessons: listOr(p.recentlyViewedLessons),
      capstonePlans: recordOr(p.capstonePlans, {}),
      lessonCoach: recordOr(p.lessonCoach, initial.lessonCoach),
      journeyWidgets: listOr(p.journeyWidgets, initial.journeyWidgets),
    };
  }
  if (p.schema === 2 || p.schema === 1)
    return {
      ...initial,
      ...p,
      schema: 4,
      sessions: p.sessions ?? [],
      achievements: p.achievements ?? [],
      diagnosed: p.diagnosed ?? false,
      coach: initial.coach,
    } as Profile;
  return initial;
}
export function load(): Profile {
  try {
    return migrateProfile(
      JSON.parse(
        localStorage.getItem(KEY) ??
          localStorage.getItem(V3) ??
          localStorage.getItem(V2) ??
          localStorage.getItem(OLD) ??
          "null",
      ),
    );
  } catch {
    return initial;
  }
}
function idbSave(p: Profile) {
  if (!("indexedDB" in window)) return;
  const req = indexedDB.open(DB, 2);
  req.onupgradeneeded = () => {
    if (!req.result.objectStoreNames.contains(STORE))
      req.result.createObjectStore(STORE);
    if (!req.result.objectStoreNames.contains("recordings"))
      req.result.createObjectStore("recordings");
  };
  req.onsuccess = () => {
    const tx = req.result.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(p, "profile");
  };
}
export function save(p: Profile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // IndexedDB remains the durable fallback when localStorage is full.
  }
  idbSave(p);
}
export async function recover(): Promise<Profile | null> {
  if (!("indexedDB" in window)) return null;
  return new Promise((resolve) => {
    const req = indexedDB.open(DB, 2);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE))
        req.result.createObjectStore(STORE);
      if (!req.result.objectStoreNames.contains("recordings"))
        req.result.createObjectStore("recordings");
    };
    req.onerror = () => resolve(null);
    req.onsuccess = () => {
      const q = req.result.transaction(STORE).objectStore(STORE).get("profile");
      q.onsuccess = () => {
        try {
          resolve(q.result ? migrateProfile(q.result) : null);
        } catch {
          resolve(null);
        }
      };
      q.onerror = () => resolve(null);
    };
  });
}
export function validateImport(x: unknown): x is Profile {
  if (!x || typeof x !== "object") return false;
  const p = x as Partial<Profile>;
  return (
    [1, 2, 3, 4].includes(Number(p.schema)) &&
    typeof p.xp === "number" &&
    typeof p.mastery === "object" &&
    ["sharps", "flats", "both"].includes(p.notation ?? "")
  );
}
export const normalizeImport = (x: unknown) => migrateProfile(x);
export const shouldRecover = (current: Profile, recovered: Profile) =>
  recovered.updatedAt > current.updatedAt ||
  (!current.onboarded && recovered.onboarded) ||
  recovered.answered > current.answered;

export type SessionDraft = {
  version: 1;
  config: { mode: Mode; string?: number; zone?: number };
  queue: Question[];
  index: number;
  attempts: Attempt[];
  selected: string[];
  started: number;
  hearts: number;
};
const DRAFT = "fretboard-quest-active-session";
export function saveDraft(draft: SessionDraft) {
  try {
    localStorage.setItem(DRAFT, JSON.stringify(draft));
  } catch {
    // A full or privacy-restricted store must not interrupt active practice.
  }
}
export function loadDraft(): SessionDraft | null {
  try {
    const x = JSON.parse(
      localStorage.getItem(DRAFT) ?? "null",
    ) as SessionDraft | null;
    return x?.version === 1 &&
      Array.isArray(x.queue) &&
      x.index < x.queue.length
      ? x
      : null;
  } catch {
    return null;
  }
}
export function clearDraft() {
  try {
    localStorage.removeItem(DRAFT);
  } catch {
    // Clearing recovery state is best-effort in restricted browser modes.
  }
}
