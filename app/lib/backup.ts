import { saveItem } from "./browserStorage";
import { STORAGE_KEYS } from "./constants";
import {
  changePersistedAudioNotes,
  listPersistedAudioNotes,
  UNSAVED_RECORDING_ID,
  type PersistedAudioNote
} from "./recordings";
import { normalizeThemeName } from "./themes";
import type {
  AudioNoteMeta,
  MemorizationProgressStore,
  Notes,
  ReadingStats
} from "./types";
import { getLocalDateString } from "./utils";

/**
 * A copy of what the reader has made, as one file: a line of JSON, then the recordings' sound,
 * one after another. Nothing is uploaded.
 */

const FILE_KIND = "openfurqan-web-backup";
const FILE_VERSION = 1;
const NEW_LINE = 10;
const LONGEST_FIRST_LINE = 64 * 1024 * 1024;

type BackupHeader = {
  kind: typeof FILE_KIND;
  version: number;
  savedAt: string;
  items: Record<string, unknown>;
  recordings: AudioNoteMeta[];
};

export type Backup = BackupHeader & { sounds: Blob[] };

type Dated = { date: string };
type AnyRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is AnyRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isRecordOf = (isValue: (value: unknown) => boolean) => (value: unknown) =>
  isRecord(value) && Object.values(value).every(isValue);
const isListOf = (isValue: (value: unknown) => boolean) => (value: unknown) =>
  Array.isArray(value) && value.every(isValue);
const isType = (type: "string" | "number" | "boolean") => (value: unknown) => typeof value === type;
const isText = isType("string");
const isNumber = isType("number");
const isSwitch = isType("boolean");
const isDated = (value: unknown) => isRecord(value) && isText(value.date);

const newer = (field: string) => (here: AnyRecord, saved: AnyRecord) =>
  Number(saved[field] ?? 0) > Number(here[field] ?? 0) ? saved : here;

const addMissing = (here: AnyRecord, saved: AnyRecord) => ({ ...saved, ...here });

function mergeByDate<T extends Dated>(here: T[], saved: T[], amount: (day: T) => number): T[] {
  const days = new Map(saved.map((day) => [day.date, day]));
  for (const day of here) {
    const other = days.get(day.date);
    if (!other || amount(day) >= amount(other)) days.set(day.date, day);
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

function mergeNotes(here: Notes, saved: Notes): Notes {
  const notes = { ...saved, ...here };
  for (const [key, text] of Object.entries(saved)) {
    const own = here[key];
    if (!own || own.includes(text)) continue;
    // Two different notes on one ayah: both are kept.
    notes[key] = text.includes(own) ? text : `${own}\n\n${text}`;
  }
  return notes;
}

function mergeQuickNotes(here: AnyRecord[], saved: AnyRecord[]) {
  const notes = new Map(saved.map((note) => [note.id, note]));
  for (const note of here) {
    const other = notes.get(note.id);
    notes.set(note.id, other ? newer("updatedAt")(note, other) : note);
  }
  return [...notes.values()].sort((a, b) => Number(b.updatedAt) - Number(a.updatedAt));
}

function mergeProgress(here: MemorizationProgressStore, saved: MemorizationProgressStore) {
  const cards = { ...saved };
  for (const [id, card] of Object.entries(here)) {
    if (!cards[id] || (card.lastReviewedAt ?? 0) >= (cards[id].lastReviewedAt ?? 0)) cards[id] = card;
  }
  return cards;
}

function mergeStats(here: ReadingStats, saved: ReadingStats): ReadingStats {
  const history = mergeByDate(here.history, saved.history, (day) => day.versesRead).reverse();
  const surahProgress = { ...saved.surahProgress };
  for (const [surah, ayahs] of Object.entries(here.surahProgress)) {
    const number = Number(surah);
    surahProgress[number] = [...new Set([...(surahProgress[number] ?? []), ...ayahs])];
  }
  return {
    history,
    // Counted again from the history when the next ayah is read.
    currentStreak: Math.max(here.currentStreak, saved.currentStreak),
    longestStreak: Math.max(here.longestStreak, saved.longestStreak),
    totalVersesRead: Math.max(here.totalVersesRead, saved.totalVersesRead),
    surahProgress
  };
}

type Item = {
  isValid: (value: unknown) => boolean;
  /** Joins what is here with the copy. Without it, the copy takes the place of what is here. */
  merge?: (here: never, saved: never) => unknown;
};

const ITEMS: Record<string, Item> = {
  [STORAGE_KEYS.bookmarks]: {
    isValid: isListOf((value) => typeof value === "string" && /^\d{1,3}:\d{1,3}$/.test(value)),
    merge: (here: string[], saved: string[]) => [...new Set([...here, ...saved])]
  },
  [STORAGE_KEYS.notes]: { isValid: isRecordOf(isText), merge: mergeNotes },
  [STORAGE_KEYS.unsavedNotes]: { isValid: isRecordOf(isText), merge: addMissing },
  [STORAGE_KEYS.quickNotes]: {
    isValid: isListOf((note) => isRecord(note) && isText(note.id) && isText(note.title) && isText(note.body)),
    merge: mergeQuickNotes
  },
  [STORAGE_KEYS.quickNoteDraft]: { isValid: isRecord, merge: (here: AnyRecord) => here },
  [STORAGE_KEYS.lastRead]: { isValid: isRecord, merge: newer("timestamp") },
  [STORAGE_KEYS.studySession]: { isValid: isRecord, merge: newer("updatedAt") },
  [STORAGE_KEYS.plan]: { isValid: isRecord, merge: (here: AnyRecord) => here },
  [STORAGE_KEYS.readingStats]: {
    isValid: (value) =>
      isRecord(value) &&
      isListOf(isDated)(value.history) &&
      isRecordOf(Array.isArray)(value.surahProgress) &&
      [value.currentStreak, value.longestStreak, value.totalVersesRead].every(isNumber),
    merge: mergeStats
  },
  [STORAGE_KEYS.studyReadingProgress]: { isValid: isRecordOf(isNumber), merge: addMissing },
  quran_study_marks: { isValid: isRecordOf(isSwitch), merge: addMissing },
  quran_hifz: { isValid: isRecordOf(isSwitch), merge: addMissing },
  [STORAGE_KEYS.memorizationProgress]: { isValid: isRecordOf(isRecord), merge: mergeProgress },
  [STORAGE_KEYS.memorizationSessionHistory]: {
    isValid: isListOf(isDated),
    merge: (here: (Dated & { reviewed: number })[], saved: (Dated & { reviewed: number })[]) =>
      mergeByDate(here, saved, (day) => day.reviewed).slice(-30)
  },

  quran_study_goal: { isValid: isRecord },
  quran_tafsir_edition: { isValid: isText },
  [STORAGE_KEYS.fontScale]: { isValid: isRecordOf(isNumber) },
  [STORAGE_KEYS.translations]: { isValid: isListOf(isText) },
  [STORAGE_KEYS.showWordByWord]: { isValid: isSwitch },
  [STORAGE_KEYS.showRootDetails]: { isValid: isSwitch },
  [STORAGE_KEYS.showTransliteration]: { isValid: isSwitch },
  [STORAGE_KEYS.showStudyTransliteration]: { isValid: isSwitch },
  [STORAGE_KEYS.playbackRate]: { isValid: isNumber },
  [STORAGE_KEYS.reciter]: { isValid: isText },
  [STORAGE_KEYS.arabicFont]: { isValid: isText },
  [STORAGE_KEYS.theme]: { isValid: (value) => Boolean(normalizeThemeName(value as string)) },
  [STORAGE_KEYS.haptics]: { isValid: isSwitch },
  [STORAGE_KEYS.memorizationSettings]: { isValid: isRecord },
  [STORAGE_KEYS.memorizationAutoPlay]: { isValid: isSwitch },
  [STORAGE_KEYS.memorizationDeckState]: { isValid: isRecord }
};

function readItem(key: string): unknown {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    return ITEMS[key].isValid(value) ? value : null;
  } catch {
    return null;
  }
}

/** Throws when the recordings can't be read, so no copy is made that lacks them. */
export async function createBackup(): Promise<File> {
  const items: Record<string, unknown> = {};
  for (const key of Object.keys(ITEMS)) {
    const value = readItem(key);
    if (value !== null) items[key] = value;
  }

  const recordings = "indexedDB" in window ? await listPersistedAudioNotes() : [];
  const header: BackupHeader = {
    kind: FILE_KIND,
    version: FILE_VERSION,
    savedAt: new Date().toISOString(),
    items,
    recordings: recordings.map(({ blob, ...meta }) => ({
      ...meta,
      // One not saved yet becomes an ordinary recording in the copy.
      id: meta.id === UNSAVED_RECORDING_ID ? `anote-${meta.createdAt}-unsaved` : meta.id,
      size: blob.size
    }))
  };
  return new File(
    [JSON.stringify(header), "\n", ...recordings.map((recording) => recording.blob)],
    `OpenFurqan-${getLocalDateString()}.openfurqan`,
    { type: "application/octet-stream" }
  );
}

async function readFirstLine(file: Blob): Promise<string | null> {
  for (let length = 64 * 1024; length <= LONGEST_FIRST_LINE; length *= 4) {
    const bytes = new Uint8Array(await file.slice(0, length).arrayBuffer());
    const end = bytes.indexOf(NEW_LINE);
    if (end >= 0) return new TextDecoder().decode(bytes.subarray(0, end));
    if (length >= file.size) return null;
  }
  return null;
}

const isRecording = (value: unknown) =>
  isRecord(value) &&
  [value.id, value.title, value.mimeType].every(isText) &&
  [value.durationMs, value.createdAt, value.updatedAt].every(isNumber) &&
  Number.isSafeInteger(value.size) &&
  Number(value.size) >= 0;

/** Null when the file isn't a copy made here, or is cut short. */
export async function readBackup(file: Blob): Promise<Backup | null> {
  const line = await readFirstLine(file);
  if (line === null) return null;
  let header: unknown;
  try {
    header = JSON.parse(line);
  } catch {
    return null;
  }
  if (!isRecord(header) || header.kind !== FILE_KIND || header.version !== FILE_VERSION) return null;
  if (!isRecord(header.items) || !isListOf(isRecording)(header.recordings)) return null;

  const { items, recordings, ...rest } = header as BackupHeader;
  let start = new TextEncoder().encode(line).length + 1;
  const sounds = recordings.map(({ size, mimeType }) => {
    const sound = file.slice(start, start + size, mimeType);
    start += size;
    return sound;
  });
  if (start !== file.size) return null;
  return {
    ...rest,
    items: Object.fromEntries(Object.entries(items).filter(([key, value]) => Object.hasOwn(ITEMS, key) && ITEMS[key].isValid(value))),
    recordings,
    sounds
  };
}

/** Adds the copy to what is here. Where it doesn't all fit, everything stays as it was and this throws. */
export async function restoreBackup({ items, recordings, sounds }: Backup): Promise<void> {
  const before = new Map(Object.keys(items).map((key) => [key, localStorage.getItem(key)]));
  const undo = () => {
    before.forEach((_, key) => localStorage.removeItem(key));
    before.forEach((text, key) => { if (text !== null) localStorage.setItem(key, text); });
  };

  for (const [key, saved] of Object.entries(items)) {
    const here = readItem(key);
    const { merge } = ITEMS[key];
    const value = merge && here !== null ? merge(here as never, saved as never) : saved;
    if (!saveItem(key, JSON.stringify(value))) {
      undo();
      throw new Error("The copy doesn't fit.");
    }
  }

  const added: string[] = [];
  try {
    const known = recordings.length ? (await listPersistedAudioNotes()).map((recording) => recording.id) : [];
    for (const [index, meta] of recordings.entries()) {
      if (known.includes(meta.id)) continue;
      // Read in full first: Safari doesn't store a piece of a chosen file.
      const blob = new Blob([await sounds[index].arrayBuffer()], { type: meta.mimeType });
      await changePersistedAudioNotes((store) => store.put({ ...meta, blob } satisfies PersistedAudioNote));
      added.push(meta.id);
    }
  } catch (error) {
    undo();
    await changePersistedAudioNotes((store) => added.forEach((id) => store.delete(id))).catch(() => {});
    throw error;
  }
}
