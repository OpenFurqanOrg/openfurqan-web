import { Blob as NodeBlob, File as NodeFile } from "node:buffer";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PersistedAudioNote } from "./recordings";

const recordings = vi.hoisted(() => new Map<string, PersistedAudioNote>());
vi.mock("./recordings", () => ({
  UNSAVED_RECORDING_ID: "unsaved-recording",
  listPersistedAudioNotes: async () => [...recordings.values()],
  changePersistedAudioNotes: async (change: (store: unknown) => void) =>
    change({
      put: (recording: PersistedAudioNote) => recordings.set(recording.id, recording),
      delete: (id: string) => recordings.delete(id)
    })
}));

import { createBackup, readBackup, restoreBackup } from "./backup";

const put = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));
const get = (key: string) => JSON.parse(localStorage.getItem(key) ?? "null");
const recording = (id: string, sound: string) =>
  ({
    id, title: id, durationMs: 1, mimeType: "audio/wav", size: sound.length, createdAt: 5, updatedAt: 5,
    blob: new Blob([sound], { type: "audio/wav" })
  }) as PersistedAudioNote;
const restoreFrom = async (file: Blob) => restoreBackup((await readBackup(file))!);

describe("a copy of the reader's data", () => {
  beforeEach(() => {
    // jsdom's Blob can't be read in parts.
    vi.stubGlobal("Blob", NodeBlob);
    vi.stubGlobal("File", NodeFile);
    vi.stubGlobal("indexedDB", {});
    localStorage.clear();
    recordings.clear();
  });

  it("brings everything back in a new browser", async () => {
    put("quran_notes", { "2:255": "আয়াতুল কুরসি\nছুটির পরে পড়া" });
    put("quran_bookmarks", ["2:255"]);
    put("quran_theme", "sky");
    put("quran_font_scale", { arabic: 1.2, translation: 1 });
    recordings.set("a", recording("a", "first\nsound"));
    recordings.set("unsaved-recording", recording("unsaved-recording", "second"));
    const file = await createBackup();
    expect(file.name).toMatch(/^OpenFurqan-\d{4}-\d\d-\d\d\.openfurqan$/);

    localStorage.clear();
    recordings.clear();
    await restoreFrom(file);

    expect(get("quran_notes")).toEqual({ "2:255": "আয়াতুল কুরসি\nছুটির পরে পড়া" });
    expect(get("quran_bookmarks")).toEqual(["2:255"]);
    expect(get("quran_theme")).toBe("sky");
    expect(get("quran_font_scale")).toEqual({ arabic: 1.2, translation: 1 });
    expect(await recordings.get("a")!.blob.text()).toBe("first\nsound");
    expect(await recordings.get("anote-5-unsaved")!.blob.text()).toBe("second");
  });

  it("removes nothing that is already here, and does no harm twice", async () => {
    put("quran_notes", { "1:1": "from the copy", "2:1": "same", "3:1": "old thought" });
    put("quran_bookmarks", ["1:1", "2:1"]);
    put("quran_quick_notes", [{ id: "q", title: "t", body: "old", updatedAt: 1 }]);
    put("quran_memorization_progress", { x: { lastReviewedAt: 9, repetitions: 3 }, y: { lastReviewedAt: 1 } });
    put("quran_reading_stats", {
      history: [{ date: "2026-12-01", versesRead: 9 }], currentStreak: 1, longestStreak: 8, totalVersesRead: 50, surahProgress: { 1: [1, 2] }
    });
    recordings.set("a", recording("a", "copy"));
    const file = await createBackup();

    put("quran_notes", { "2:1": "same", "3:1": "new thought", "4:1": "only here" });
    put("quran_bookmarks", ["2:1", "5:1"]);
    put("quran_quick_notes", [{ id: "q", title: "t", body: "new", updatedAt: 2 }]);
    put("quran_memorization_progress", { x: { lastReviewedAt: 4, repetitions: 1 }, y: { lastReviewedAt: 2 } });
    put("quran_reading_stats", {
      history: [{ date: "2026-12-30", versesRead: 4 }, { date: "2026-12-01", versesRead: 2 }],
      currentStreak: 2, longestStreak: 2, totalVersesRead: 6, surahProgress: { 1: [2, 3], 5: [1] }
    });
    recordings.set("a", recording("a", "here"));

    for (let time = 0; time < 2; time += 1) {
      await restoreFrom(file);
      expect(get("quran_notes")).toEqual({
        "1:1": "from the copy", "2:1": "same", "3:1": "new thought\n\nold thought", "4:1": "only here"
      });
      expect(get("quran_bookmarks").sort()).toEqual(["1:1", "2:1", "5:1"]);
      expect(get("quran_quick_notes")[0].body).toBe("new");
      expect(get("quran_memorization_progress")).toEqual({ x: { lastReviewedAt: 9, repetitions: 3 }, y: { lastReviewedAt: 2 } });
      expect(get("quran_reading_stats")).toEqual({
        history: [{ date: "2026-12-30", versesRead: 4 }, { date: "2026-12-01", versesRead: 9 }],
        currentStreak: 2, longestStreak: 8, totalVersesRead: 50, surahProgress: { 1: [1, 2, 3], 5: [1] }
      });
      expect(await recordings.get("a")!.blob.text()).toBe("here");
    }
  });

  it("refuses other files, damaged copies and items it doesn't know", async () => {
    recordings.set("a", recording("a", "sound"));
    put("quran_bookmarks", ["1:1"]);
    const file = await createBackup();
    expect(await readBackup(file.slice(0, file.size - 2))).toBeNull();
    expect(await readBackup(new Blob(["PK\u0003\u0004 a zip\nfile"]))).toBeNull();
    expect(await readBackup(new Blob([]))).toBeNull();

    const items = { quran_bookmarks: [{ html: "x" }], quran_notes: { "1:1": 5 }, quran_theme: "neon", other: 1, constructor: 1 };
    const backup = await readBackup(new Blob([
      JSON.stringify({ kind: "openfurqan-web-backup", version: 1, savedAt: "", items, recordings: [] }), "\n"
    ]));
    expect(backup?.items).toEqual({});
  });

  it("changes nothing when the copy doesn't fit", async () => {
    put("quran_bookmarks", ["1:1"]);
    put("quran_notes", { "1:1": "a long note" });
    const file = await createBackup();
    localStorage.clear();
    put("quran_bookmarks", ["9:9"]);

    const real = localStorage;
    vi.stubGlobal("localStorage", {
      get length() { return real.length; },
      key: (index: number) => real.key(index),
      getItem: (key: string) => real.getItem(key),
      removeItem: (key: string) => real.removeItem(key),
      setItem: (key: string, value: string) => {
        if (key === "quran_notes") throw Object.assign(new Error("full"), { name: "QuotaExceededError" });
        real.setItem(key, value);
      }
    });
    await expect(restoreFrom(file)).rejects.toThrow();
    vi.stubGlobal("localStorage", real);
    expect(get("quran_bookmarks")).toEqual(["9:9"]);
    expect(get("quran_notes")).toBeNull();
  });
});
