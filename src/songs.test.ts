import { describe, expect, it, vi } from "vitest";
import {
  createSong,
  buildSongPracticePlan,
  capoOptions,
  formatBytes,
  recordingStorageBytes,
  songCompletion,
  songTransitions,
  soundingKey,
  updateSong,
} from "./songs";

describe("song workspace", () => {
  it("creates a structured local project", () => {
    vi.stubGlobal("crypto", { randomUUID: () => "id" });
    const song = createSong("  Gravity ", "John Mayer");
    expect(song.title).toBe("Gravity");
    expect(song.sections.map((x) => x.name)).toEqual([
      "Intro",
      "Verse",
      "Chorus",
    ]);
  });
  it("summarizes section readiness", () => {
    expect(
      songCompletion([
        {
          id: "1",
          name: "A",
          status: "ready",
          chords: "",
          notes: "",
          difficult: false,
          loopSeconds: 60,
        },
        {
          id: "2",
          name: "B",
          status: "learning",
          chords: "",
          notes: "",
          difficult: false,
          loopSeconds: 60,
        },
      ]),
    ).toBe(63);
  });
  it("recomputes completion on update", () => {
    const song = createSong("Test");
    const sections = song.sections.map((section) => ({
      ...section,
      status: "tempo" as const,
    }));
    expect(updateSong(song, { sections }).completion).toBe(80);
  });
  it("tracks and formats recording storage", () => {
    const song = createSong("Test");
    song.recordings = [
      {
        id: "r",
        songId: song.id,
        sectionId: song.sections[0].id,
        name: "Take",
        createdAt: 0,
        durationMs: 1,
        bytes: 1536,
        mimeType: "audio/webm",
        review: {
          timing: false,
          clean: false,
          muting: false,
          comfortable: false,
          musical: false,
          next: "",
        },
      },
    ];
    expect(recordingStorageBytes([song])).toBe(1536);
    expect(formatBytes(1536)).toBe("1.5 KB");
  });
  it("builds a time-budgeted song workflow with transition and performance", () => {
    const song = createSong("Test");
    song.sections[1].difficult = true;
    const plan = buildSongPracticePlan(song, 20);
    expect(plan.reduce((sum, block) => sum + block.minutes, 0)).toBe(20);
    expect(plan.some((block) => block.type === "transition")).toBe(true);
    expect(plan.at(-1)?.type).toBe("performance");
    expect(songTransitions(song)).toHaveLength(2);
  });
  it("calculates sounding keys and practical capo alternatives", () => {
    expect(soundingKey("G", 2)).toBe("A");
    expect(capoOptions("A").find((option) => option.capo === 2)?.shapeKey).toBe(
      "G",
    );
  });
});
