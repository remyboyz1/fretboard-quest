export type SongSectionStatus =
  "not-started" | "learning" | "slow" | "tempo" | "ready";
export type SongSection = {
  id: string;
  name: string;
  status: SongSectionStatus;
  chords: string;
  notes: string;
  difficult: boolean;
  loopSeconds: number;
  bestCleanBpm?: number;
  arrangementRole?: string;
  energy?: 1 | 2 | 3 | 4 | 5;
  noteCategories?: {
    chords: string;
    rhythm: string;
    technique: string;
    arrangement: string;
    tone: string;
    performance: string;
  };
  evidence?: {
    learnedSlowly: boolean;
    cleanAtPracticeTempo: boolean;
    cleanAtTargetTempo: boolean;
    fullPerformance: boolean;
    repeatedAnotherDay: boolean;
  };
};
export type PracticeRecording = {
  id: string;
  songId: string;
  sectionId: string;
  name: string;
  createdAt: number;
  durationMs: number;
  bytes: number;
  mimeType: string;
  review: {
    timing: boolean;
    clean: boolean;
    muting: boolean;
    comfortable: boolean;
    musical: boolean;
    next: string;
  };
  markers?: { atMs: number; type: string; note: string }[];
};
export type SongProject = {
  id: string;
  title: string;
  artist: string;
  key: string;
  capo: number;
  tuning: string;
  tempo: number;
  timeSignature: string;
  progression: string;
  notes: string;
  practiceGoal: string;
  completion: number;
  sections: SongSection[];
  recordings: PracticeRecording[];
  createdAt: number;
  updatedAt: number;
  performanceTarget?: string;
  performanceMistakes?: {
    sectionId: string;
    type: string;
    note: string;
    createdAt: number;
    elapsedMs?: number;
  }[];
};
export type SongSetlist = {
  id: string;
  title: string;
  songIds: string[];
  performanceDate: string;
  notes: string;
  createdAt: number;
  updatedAt: number;
};
export type SongPracticeBlock = {
  id: string;
  type: "setup" | "section" | "transition" | "performance";
  title: string;
  minutes: number;
  instruction: string;
  sectionIds: string[];
};

export const SECTION_STATUSES: {
  id: SongSectionStatus;
  label: string;
  score: number;
}[] = [
  { id: "not-started", label: "Not started", score: 0 },
  { id: "learning", label: "Learning", score: 25 },
  { id: "slow", label: "Playable slowly", score: 55 },
  { id: "tempo", label: "Playable at tempo", score: 80 },
  { id: "ready", label: "Performance ready", score: 100 },
];
export const SECTION_NAMES = [
  "Intro",
  "Verse",
  "Pre-chorus",
  "Chorus",
  "Bridge",
  "Solo",
  "Outro",
];

export function newSection(name = "Verse"): SongSection {
  return {
    id: crypto.randomUUID(),
    name,
    status: "not-started",
    chords: "",
    notes: "",
    difficult: false,
    loopSeconds: 60,
    bestCleanBpm: 0,
    arrangementRole: "Open chords",
    energy: 3,
    noteCategories: {
      chords: "",
      rhythm: "",
      technique: "",
      arrangement: "",
      tone: "",
      performance: "",
    },
    evidence: {
      learnedSlowly: false,
      cleanAtPracticeTempo: false,
      cleanAtTargetTempo: false,
      fullPerformance: false,
      repeatedAnotherDay: false,
    },
  };
}
export function createSong(title: string, artist = ""): SongProject {
  const now = Date.now();
  return {
    id: crypto.randomUUID(),
    title: title.trim() || "Untitled song",
    artist: artist.trim(),
    key: "C",
    capo: 0,
    tuning: "Standard",
    tempo: 80,
    timeSignature: "4/4",
    progression: "",
    notes: "",
    practiceGoal: "Play one section cleanly",
    completion: 0,
    sections: [newSection("Intro"), newSection("Verse"), newSection("Chorus")],
    recordings: [],
    createdAt: now,
    updatedAt: now,
    performanceTarget: "",
    performanceMistakes: [],
  };
}

export function normalizeSong(project: SongProject): SongProject {
  return {
    ...project,
    performanceTarget: project.performanceTarget ?? "",
    performanceMistakes: project.performanceMistakes ?? [],
    sections: project.sections.map((section) => ({
      ...newSection(section.name),
      ...section,
      noteCategories: {
        chords: section.noteCategories?.chords ?? "",
        rhythm: section.noteCategories?.rhythm ?? "",
        technique: section.noteCategories?.technique ?? "",
        arrangement: section.noteCategories?.arrangement ?? "",
        tone: section.noteCategories?.tone ?? "",
        performance: section.noteCategories?.performance ?? "",
      },
      evidence: {
        learnedSlowly: section.evidence?.learnedSlowly ?? false,
        cleanAtPracticeTempo: section.evidence?.cleanAtPracticeTempo ?? false,
        cleanAtTargetTempo: section.evidence?.cleanAtTargetTempo ?? false,
        fullPerformance: section.evidence?.fullPerformance ?? false,
        repeatedAnotherDay: section.evidence?.repeatedAnotherDay ?? false,
      },
    })),
  };
}

export const nextSongSection = (project: SongProject) =>
  [...project.sections].sort(
    (a, b) =>
      Number(b.difficult) - Number(a.difficult) ||
      (a.bestCleanBpm || 0) - (b.bestCleanBpm || 0),
  )[0];

export function nextSectionTempo(
  section: SongSection,
  target: number,
  clean: boolean,
) {
  const current = section.bestCleanBpm || Math.max(40, target - 30);
  return clean ? Math.min(target, current + 4) : Math.max(30, current - 4);
}
export const sectionReadiness = (section: SongSection) =>
  [
    section.evidence?.learnedSlowly,
    section.evidence?.cleanAtPracticeTempo,
    section.evidence?.cleanAtTargetTempo,
    section.evidence?.fullPerformance,
    section.evidence?.repeatedAnotherDay,
  ].filter(Boolean).length;
export function songTransitions(project: SongProject) {
  return project.sections.slice(1).map((to, index) => ({
    id: `${project.sections[index].id}->${to.id}`,
    from: project.sections[index],
    to,
    label: `${project.sections[index].name} → ${to.name}`,
  }));
}
export function buildSongPracticePlan(
  project: SongProject,
  minutes: number,
): SongPracticeBlock[] {
  const target = nextSongSection(project),
    transitions = songTransitions(project),
    transition =
      transitions.find((item) => item.to.id === target?.id) ?? transitions[0],
    setup = Math.max(1, Math.round(minutes * 0.1)),
    sectionMinutes = Math.max(1, Math.round(minutes * 0.45)),
    transitionMinutes = transition ? Math.max(1, Math.round(minutes * 0.2)) : 0,
    performanceMinutes = Math.max(
      1,
      minutes - setup - sectionMinutes - transitionMinutes,
    );
  const blocks: SongPracticeBlock[] = [
    {
      id: "setup",
      type: "setup",
      title: "Tune and map the form",
      minutes: setup,
      instruction: `Use ${project.tuning}; confirm ${project.key}, ${project.timeSignature}, and section order.`,
      sectionIds: [],
    },
  ];
  if (target)
    blocks.push({
      id: `section-${target.id}`,
      type: "section",
      title: `Repair ${target.name}`,
      minutes: sectionMinutes,
      instruction: `Loop at ${target.bestCleanBpm || Math.max(40, project.tempo - 30)} BPM. ${target.chords || project.progression || "Use saved chord notes."}`,
      sectionIds: [target.id],
    });
  if (transition)
    blocks.push({
      id: `transition-${transition.id}`,
      type: "transition",
      title: transition.label,
      minutes: transitionMinutes,
      instruction:
        "Loop the final bar of the first section and first bar of the next without stopping.",
      sectionIds: [transition.from.id, transition.to.id],
    });
  blocks.push({
    id: "performance",
    type: "performance",
    title: "No-restart run",
    minutes: performanceMinutes,
    instruction:
      "Play the full form, mark mistakes, and recover at the next section boundary.",
    sectionIds: project.sections.map((item) => item.id),
  });
  return blocks;
}
const CHROMATIC = [
  "C",
  "C♯",
  "D",
  "D♯",
  "E",
  "F",
  "F♯",
  "G",
  "G♯",
  "A",
  "A♯",
  "B",
];
export function transposeKey(key: string, semitones: number) {
  const normalized = key
      .replace("Db", "C♯")
      .replace("Eb", "D♯")
      .replace("Gb", "F♯")
      .replace("Ab", "G♯")
      .replace("Bb", "A♯"),
    index = CHROMATIC.indexOf(normalized);
  return index < 0 ? key : CHROMATIC[(index + semitones + 120) % 12];
}
export const soundingKey = (shapeKey: string, capo: number) =>
  transposeKey(shapeKey, capo);
export const capoOptions = (sounding: string) =>
  [0, 2, 3, 5, 7].map((capo) => ({
    capo,
    shapeKey: transposeKey(sounding, -capo),
    soundingKey: sounding,
  }));
export function createSetlist(title = "New set"): SongSetlist {
  const now = Date.now();
  return {
    id: crypto.randomUUID(),
    title,
    songIds: [],
    performanceDate: "",
    notes: "",
    createdAt: now,
    updatedAt: now,
  };
}
export function songCompletion(sections: SongSection[]) {
  if (!sections.length) return 0;
  return Math.round(
    sections.reduce(
      (sum, section) =>
        sum + SECTION_STATUSES.find((x) => x.id === section.status)!.score,
      0,
    ) / sections.length,
  );
}
export function updateSong(
  project: SongProject,
  patch: Partial<SongProject>,
): SongProject {
  const next = { ...project, ...patch, updatedAt: Date.now() };
  return { ...next, completion: songCompletion(next.sections) };
}
export const recordingStorageBytes = (songs: SongProject[]) =>
  songs
    .flatMap((song) => song.recordings)
    .reduce((sum, recording) => sum + recording.bytes, 0);
export const formatBytes = (bytes: number) =>
  bytes < 1024
    ? `${bytes} B`
    : bytes < 1048576
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / 1048576).toFixed(1)} MB`;

const DB = "fretboard-quest",
  RECORDINGS = "recordings";
function recordingDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) return reject(new Error("unsupported"));
    const request = indexedDB.open(DB, 2);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains("state"))
        request.result.createObjectStore("state");
      if (!request.result.objectStoreNames.contains(RECORDINGS))
        request.result.createObjectStore(RECORDINGS);
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}
export async function saveRecordingBlob(id: string, blob: Blob) {
  const db = await recordingDb();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(RECORDINGS, "readwrite");
    tx.objectStore(RECORDINGS).put(blob, id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error);
    };
  });
}
export async function getRecordingBlob(id: string) {
  const db = await recordingDb();
  return new Promise<Blob | null>((resolve) => {
    const request = db.transaction(RECORDINGS).objectStore(RECORDINGS).get(id);
    request.onsuccess = () => {
      db.close();
      resolve(request.result ?? null);
    };
    request.onerror = () => {
      db.close();
      resolve(null);
    };
  });
}
export async function deleteRecordingBlob(id: string) {
  const db = await recordingDb();
  return new Promise<void>((resolve) => {
    const tx = db.transaction(RECORDINGS, "readwrite");
    tx.objectStore(RECORDINGS).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      resolve();
    };
  });
}

export class LocalPracticeRecorder {
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  async start() {
    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    )
      throw new Error("unsupported");
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const preferred = [
      "audio/webm;codecs=opus",
      "audio/mp4",
      "audio/webm",
    ].find((type) => MediaRecorder.isTypeSupported(type));
    this.recorder = new MediaRecorder(
      this.stream,
      preferred ? { mimeType: preferred } : undefined,
    );
    this.chunks = [];
    this.recorder.ondataavailable = (event) => {
      if (event.data.size) this.chunks.push(event.data);
    };
    this.recorder.start(500);
  }
  stop(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      if (!this.recorder) return reject(new Error("not-recording"));
      const recorder = this.recorder;
      const release = () => {
        this.stream?.getTracks().forEach((track) => track.stop());
        this.stream = null;
        this.recorder = null;
        this.chunks = [];
      };
      recorder.onstop = () => {
        const blob = new Blob(this.chunks, {
          type: recorder.mimeType || "audio/webm",
        });
        release();
        resolve(blob);
      };
      recorder.onerror = () => {
        release();
        reject(new Error("recording-failed"));
      };
      try {
        recorder.stop();
      } catch (error) {
        release();
        reject(error);
      }
    });
  }
  cancel() {
    const recorder = this.recorder;
    if (recorder && recorder.state !== "inactive") {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      recorder.onerror = null;
      try {
        recorder.stop();
      } catch {
        // Tracks are still released below if the recorder is already invalid.
      }
    }
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.recorder = null;
    this.chunks = [];
  }
}
