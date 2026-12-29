import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { dataPath } from "./dataPath";

export type VerseSeoText = {
  ar: string;
  en: string;
};

export type SurahSeoText = Record<string, VerseSeoText>;

const DATA_DIR = dataPath("quran-seo");
const surahCache = new Map<number, Promise<SurahSeoText>>();

const fileNameForSurah = (surahNumber: number) =>
  `surah-${String(surahNumber).padStart(3, "0")}.json`;

const isVerseSeoText = (value: unknown): value is VerseSeoText =>
  Boolean(
    value
      && typeof value === "object"
      && typeof (value as { ar?: unknown }).ar === "string"
      && typeof (value as { en?: unknown }).en === "string"
  );

const normalizeSurahPayload = (payload: unknown): SurahSeoText => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {};
  }
  const record = payload as Record<string, unknown>;
  const out: SurahSeoText = {};
  for (const [ayahKey, verse] of Object.entries(record)) {
    const ayahNumber = Number(ayahKey);
    if (!Number.isInteger(ayahNumber) || ayahNumber < 1) continue;
    if (!isVerseSeoText(verse)) continue;
    out[String(ayahNumber)] = { ar: verse.ar, en: verse.en };
  }
  return out;
};

const loadSurahSeoTextInternal = async (surahNumber: number): Promise<SurahSeoText> => {
  const path = join(DATA_DIR, fileNameForSurah(surahNumber));
  const raw = await readFile(path, "utf8");
  const parsed = JSON.parse(raw) as unknown;
  return normalizeSurahPayload(parsed);
};

export const loadSurahSeoText = async (surahNumber: number): Promise<SurahSeoText> => {
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
    return {};
  }
  const cached = surahCache.get(surahNumber);
  if (cached) {
    return cached;
  }

  const pending = loadSurahSeoTextInternal(surahNumber).catch((error) => {
    surahCache.delete(surahNumber);
    throw error;
  });
  surahCache.set(surahNumber, pending);
  return pending;
};

export const loadVerseSeoText = async (surahNumber: number, ayahNumber: number) => {
  const surah = await loadSurahSeoText(surahNumber);
  return surah[String(ayahNumber)] || null;
};

export type SeoWord = {
  arabic: string;
  meaning: string;
  transliteration: string;
};

type WordRecord = { a: string; t: string; tr: string };

let allWords: Promise<Record<string, Record<string, WordRecord[]>>> | null = null;

/** The words of an ayah with their meanings. Read only while the pages are being built. */
export const loadVerseSeoWords = async (surahNumber: number, ayahNumber: number): Promise<SeoWord[]> => {
  allWords ??= readFile(dataPath("quran-words.json"), "utf8").then((raw) => JSON.parse(raw));
  const words = (await allWords)[String(surahNumber)]?.[String(ayahNumber)] ?? [];
  return words.map((word) => ({
    arabic: word.a.trim(),
    meaning: word.t.trim(),
    transliteration: word.tr.trim()
  }));
};
