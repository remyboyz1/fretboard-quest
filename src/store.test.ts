import { afterEach, describe, expect, it, vi } from "vitest";
import { initial } from "./engine";
import {
  clearDraft,
  load,
  loadDraft,
  migrateProfile,
  saveDraft,
  shouldRecover,
  validateImport,
} from "./store";

afterEach(() => vi.unstubAllGlobals());

describe("profile migrations and recovery", () => {
  it("fills every current coach field without discarding old mastery", () => {
    const migrated = migrateProfile({
      ...initial,
      coach: { profile: initial.coach.profile },
      mastery: { saved: { score: 42 } },
    });
    expect(migrated.coach.notifications).toBeDefined();
    expect(migrated.coach.songs).toEqual([]);
    expect(migrated.coach.audioSettings.customTuning).toHaveLength(6);
    expect(migrated.lessonCoach).toEqual({ version: 1, runtimes: {} });
    expect(migrated.mastery.saved.score).toBe(42);
  });
  it("recovers newer settings even when answer counts are unchanged", () => {
    const current = {
      ...initial,
      onboarded: true,
      answered: 10,
      updatedAt: 100,
    };
    const recovered = { ...current, theme: "light" as const, updatedAt: 200 };
    expect(shouldRecover(current, recovered)).toBe(true);
  });
  it("does not replace newer local state with an older IndexedDB mirror", () => {
    expect(
      shouldRecover(
        { ...initial, updatedAt: 200 },
        { ...initial, updatedAt: 100 },
      ),
    ).toBe(false);
  });
  it("rejects future and malformed imports", () => {
    expect(validateImport({ ...initial, schema: 5 })).toBe(false);
    expect(validateImport({ schema: 3, xp: "bad", mastery: {} })).toBe(false);
  });
  it("falls back safely when persisted profile JSON is corrupt", () => {
    vi.stubGlobal("localStorage", {
      getItem: vi.fn(() => "{not-json"),
    });
    expect(load()).toEqual(initial);
  });
  it("repairs malformed collections without discarding valid profile data", () => {
    const migrated = migrateProfile({
      ...initial,
      name: "Keep me",
      xp: 420,
      sessions: "broken",
      mastery: { kept: { score: 70 } },
      coach: {
        ...initial.coach,
        songs: "broken",
        journal: { bad: true },
        profile: { ...initial.coach.profile, goals: "broken" },
      },
    });
    expect(migrated.name).toBe("Keep me");
    expect(migrated.xp).toBe(420);
    expect(migrated.mastery.kept.score).toBe(70);
    expect(migrated.sessions).toEqual([]);
    expect(migrated.coach.songs).toEqual([]);
    expect(migrated.coach.journal).toEqual([]);
    expect(migrated.coach.profile.goals).toEqual(initial.coach.profile.goals);
  });
  it("ignores storage quota failures while saving or clearing a session draft", () => {
    vi.stubGlobal("localStorage", {
      setItem: vi.fn(() => {
        throw new DOMException("Storage full", "QuotaExceededError");
      }),
      removeItem: vi.fn(() => {
        throw new DOMException("Storage unavailable", "SecurityError");
      }),
      getItem: vi.fn(() => null),
    });
    expect(() =>
      saveDraft({
        version: 1,
        config: { mode: "find" },
        queue: [],
        index: 0,
        attempts: [],
        selected: [],
        started: 0,
        hearts: 3,
      }),
    ).not.toThrow();
    expect(() => clearDraft()).not.toThrow();
    expect(loadDraft()).toBeNull();
  });
});
