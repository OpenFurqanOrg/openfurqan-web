import "server-only";

import { SURAHS } from "../data/surahs";
import { arabicPattern, foldArabic, hasArabic } from "./arabicSearch";
import { readDataJson } from "./dataPath";
import { searchSurahs } from "./searchSurahs";
import type { Surah } from "./types";
import { normalizeQuranDisplayArabic } from "./utils";

type SearchIndexEntry = {
  k: string;
  s: number;
  a: number;
  ar: string;
  en: string;
  sa?: string;
  sn?: string;
  rp?: string;
  pg?: number | null;
  j?: number | null;
  wg?: string[];
  tl?: string[];
  rb?: string[];
  ra?: string[];
  lb?: string[];
  la?: string[];
};

export type LocalSearchResult = {
  surah: number | null;
  ayah: number | null;
  text: string;
  translation: string;
  matchType?: "surah" | "arabic" | "translation" | "gloss" | "transliteration" | "root" | "lemma";
  matchLabel?: string;
  page?: number | null;
  juz?: number | null;
  matchedRoot?: string | null;
};

export type LocalSearch = {
  results: LocalSearchResult[];
  /** How many ayahs and surahs match in all, and of each kind. */
  total: number;
  totals: Partial<Record<NonNullable<LocalSearchResult["matchType"]>, number>>;
};

type ScoredResult = LocalSearchResult & { score: number };

type PreparedSearchEntry = SearchIndexEntry & {
  enNorm: string;
  glossNorm: string;
  translitNorm: string;
};

/** An ayah's Arabic, spelled so that ordinary typing finds it. */
type ArabicEntry = { text: string; roots: string[]; lemmas: string[] };

const LOCAL_MAX_RESULTS = 200;
/** Of each kind, this many come along even when others rank higher, so its filter has something to show. */
const MIN_OF_EACH_KIND = 40;
const TAG_RE = /<[^>]*>/g;
const MULTISPACE_RE = /\s+/g;
const COMBINING_MARKS_RE = /[\u0300-\u036f]/g;

const rawIndex = readDataJson<SearchIndexEntry[]>("quran-search-index.json");
let preparedIndex: PreparedSearchEntry[] | null = null;
// Only a search in Arabic needs these.
let arabicIndex: ArabicEntry[] | null = null;
let arabicBones: string[] | null = null;

const surahList: Surah[] = SURAHS.map((surah) => ({
  number: surah.number,
  englishName: surah.englishName,
  englishNameTranslation: surah.translation,
  name: surah.arabicName,
  numberOfAyahs: surah.ayahCount,
  revelationType: surah.revelationType
}));

const cleanText = (value: string | null | undefined): string =>
  String(value || "")
    .replace(TAG_RE, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(MULTISPACE_RE, " ")
    .trim();

const normalizeForSearch = (value: string): string =>
  cleanText(value)
    .toLowerCase()
    .normalize("NFKD")
    .replace(COMBINING_MARKS_RE, "")
    .replace(MULTISPACE_RE, " ")
    .trim();

const normalizeBuckwalterLike = (value: string): string =>
  String(value || "").replace(/\s+/g, "").trim();

const includesAllTerms = (haystack: string, terms: string[]) =>
  Boolean(haystack) && terms.every((term) => haystack.includes(term));

const containsWholeTerm = (haystack: string, term: string) =>
  Boolean(term) && new RegExp(`(^|\\s)${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=\\s|$)`).test(haystack);

const unique = (values: Array<string | undefined>) => {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    const item = String(value || "").trim();
    if (!item || seen.has(item)) continue;
    seen.add(item);
    out.push(item);
  }
  return out;
};

const getPreparedIndex = () => {
  if (preparedIndex) return preparedIndex;

  preparedIndex = rawIndex.map((entry) => ({
    ...entry,
    enNorm: normalizeForSearch(entry.en),
    glossNorm: normalizeForSearch((entry.wg || []).join(" ")),
    translitNorm: normalizeForSearch((entry.tl || []).join(" "))
  }));

  return preparedIndex;
};

const getArabicIndex = () => {
  arabicIndex ??= rawIndex.map((entry) => ({
    text: foldArabic(entry.ar).text,
    roots: unique((entry.ra || []).map((root) => foldArabic(root).text)),
    lemmas: unique((entry.la || []).map((lemma) => foldArabic(lemma).text))
  }));
  return arabicIndex;
};

const getArabicBones = () => {
  arabicBones ??= rawIndex.map((entry) => foldArabic(entry.ar, { bones: true }).text);
  return arabicBones;
};

const matches = (pattern: RegExp | null, text: string) => {
  if (!pattern) return false;
  pattern.lastIndex = 0;
  return pattern.test(text);
};

/** How well each ayah's Arabic matches what is typed: 0 for not at all. */
const scoreArabic = (value: string): number[] => {
  const score = (texts: string[], bones: boolean) => {
    const phrase = arabicPattern(value, { bones });
    const words = arabicPattern(value, { bones, wholeWords: true });
    const terms = value.split(/\s+/).map((term) => arabicPattern(term, { bones })).filter((term) => term !== null);
    if (!terms.length) return texts.map(() => 0);
    return texts.map((text) => {
      if (!terms.every((term) => matches(term, text))) return 0;
      if (matches(words, text)) return words && text.replace(words, "") === "" ? 42 : 36;
      return matches(phrase, text) ? 33 : 31;
    });
  };
  const scores = score(getArabicIndex().map((entry) => entry.text), false);
  // Nothing is spelled that way: compare the consonants alone.
  return scores.some(Boolean) ? scores : score(getArabicBones(), true);
};

const getMode = (query: string) => {
  const trimmed = query.trim();
  if (/^root\s*:/i.test(trimmed)) {
    return { mode: "root" as const, value: trimmed.replace(/^root\s*:/i, "").trim() };
  }
  if (/^lemma\s*:/i.test(trimmed)) {
    return { mode: "lemma" as const, value: trimmed.replace(/^lemma\s*:/i, "").trim() };
  }
  if (/^surah\s*:/i.test(trimmed)) {
    return { mode: "surah" as const, value: trimmed.replace(/^surah\s*:/i, "").trim() };
  }
  return { mode: "all" as const, value: trimmed };
};

const SURAH_SCORES = { whole: 50, start: 18, part: 12, alike: 0 };

const searchSurahStarts = (query: string): ScoredResult[] =>
  searchSurahs(surahList, query)
    .filter(({ ayah, match }) => ayah === null || match === "whole")
    .slice(0, 10)
    .map(({ surah, ayah, match }) => {
      const entry = ayah === null ? null : rawIndex.find(({ s, a }) => s === surah.number && a === ayah);
      return {
        surah: surah.number,
        ayah: ayah ?? 1,
        text: entry ? normalizeQuranDisplayArabic(entry.ar) : surah.name,
        translation: entry?.en ?? `Surah ${surah.englishName}`,
        matchType: "surah" as const,
        matchLabel: "Surah name",
        page: entry?.pg ?? null,
        juz: entry?.j ?? null,
        score: SURAH_SCORES[match]
      };
    });

const withoutSearchScore = (result: ScoredResult): LocalSearchResult => ({
  surah: result.surah,
  ayah: result.ayah,
  text: result.text,
  translation: result.translation,
  matchType: result.matchType,
  matchLabel: result.matchLabel,
  page: result.page,
  juz: result.juz,
  matchedRoot: result.matchedRoot
});

const findMatchedArabicRoot = (
  entry: SearchIndexEntry,
  arabic: RegExp | null,
  normalizedBuckwalter: string
) => {
  const arabicRoots = entry.ra || [];
  const matchedArabic = arabicRoots.find((root) => matches(arabic, foldArabic(root).text));
  if (matchedArabic) return matchedArabic;

  if (normalizedBuckwalter) {
    const buckRoots = entry.rb || [];
    const matchedIndex = buckRoots.findIndex((root) => {
      const normalizedRoot = normalizeBuckwalterLike(root);
      return normalizedRoot === normalizedBuckwalter || normalizedRoot.includes(normalizedBuckwalter);
    });
    if (matchedIndex >= 0) {
      return arabicRoots[matchedIndex] || arabicRoots[0] || null;
    }
  }

  return arabicRoots[0] || null;
};

export const searchLocalQuran = (query: string, limit = LOCAL_MAX_RESULTS): LocalSearch => {
  const { mode, value } = getMode(query);
  const normalized = normalizeForSearch(value);
  const normalizedBuckwalter = normalizeBuckwalterLike(value);
  if (!normalized && !normalizedBuckwalter) return { results: [], total: 0, totals: {} };

  const surahs = mode === "all" || mode === "surah" ? searchSurahStarts(value) : [];
  const results = mode === "surah" ? [] : searchAyahs(mode, value, normalized, normalizedBuckwalter);
  // A name that only looks alike is a guess, for when nothing else is found.
  results.push(...surahs.filter(({ score }) => score || !results.length));

  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if ((a.surah || 0) !== (b.surah || 0)) return (a.surah || 0) - (b.surah || 0);
    return (a.ayah || 0) - (b.ayah || 0);
  });

  const totals: LocalSearch["totals"] = {};
  const shown = results.filter(({ matchType }, index) => {
    if (!matchType) return false;
    const count = (totals[matchType] ?? 0) + 1;
    totals[matchType] = count;
    return index < limit || count <= Math.min(limit, MIN_OF_EACH_KIND);
  });

  return { results: shown.map(withoutSearchScore), total: results.length, totals };
};

function searchAyahs(
  mode: "all" | "root" | "lemma",
  value: string,
  normalized: string,
  normalizedBuckwalter: string
): ScoredResult[] {
  const isArabic = hasArabic(value);
  const arabic = isArabic ? arabicPattern(value) : null;
  const arabicEntries = isArabic ? getArabicIndex() : null;
  const arabicScores = isArabic && mode === "all" ? scoreArabic(value) : null;
  const terms = normalized && !isArabic ? normalized.split(" ").filter(Boolean) : [];
  const results: ScoredResult[] = [];

  getPreparedIndex().forEach((entry, index) => {
    let score = 0;
    let matchType: LocalSearchResult["matchType"];
    let matchLabel = "";

    const hasRootMatch =
      Boolean(arabicEntries?.[index]?.roots.some((root) => matches(arabic, root)))
      || (!!normalizedBuckwalter && (entry.rb || []).some((root) => normalizeBuckwalterLike(root).includes(normalizedBuckwalter)));

    const hasLemmaMatch =
      Boolean(arabicEntries?.[index]?.lemmas.some((lemma) => matches(arabic, lemma)))
      || (!!normalizedBuckwalter && (entry.lb || []).some((lemma) => normalizeBuckwalterLike(lemma).includes(normalizedBuckwalter)));

    if (mode === "root") {
      if (!hasRootMatch) return;
      score = 34;
      matchType = "root";
      matchLabel = `Root match`;
    } else if (mode === "lemma") {
      if (!hasLemmaMatch) return;
      score = 34;
      matchType = "lemma";
      matchLabel = `Lemma match`;
    } else {
      const arabicScore = arabicScores?.[index] ?? 0;
      if (arabicScore) {
        score = arabicScore;
        matchType = "arabic";
        matchLabel = arabicScore === 42 ? "Exact Arabic" : "Arabic text";
      }

      if (terms.length) {
        if (entry.enNorm === normalized) {
          score = 30;
          matchType = "translation";
          matchLabel = "Exact translation";
        } else if (containsWholeTerm(entry.enNorm, normalized)) {
          score = 26;
          matchType = "translation";
          matchLabel = "English translation";
        } else if (includesAllTerms(entry.enNorm, terms)) {
          score = 23 + (entry.enNorm.startsWith(normalized) ? 1 : 0);
          matchType = "translation";
          matchLabel = "English translation";
        } else if (includesAllTerms(entry.glossNorm, terms)) {
          score = 20;
          matchType = "gloss";
          matchLabel = "Word meaning";
        } else if (includesAllTerms(entry.translitNorm, terms)) {
          score = 17;
          matchType = "transliteration";
          matchLabel = "Transliteration";
        }
      }

      if (hasLemmaMatch && score < 16) {
        score = 16;
        matchType = "lemma";
        matchLabel = "Lemma match";
      }

      if (hasRootMatch && score < 15) {
        score = 15;
        matchType = "root";
        matchLabel = "Root match";
      }
    }

    if (!score) return;

    results.push({
      surah: entry.s,
      ayah: entry.a,
      text: normalizeQuranDisplayArabic(entry.ar),
      translation: entry.en,
      matchType,
      matchLabel,
      page: entry.pg ?? null,
      juz: entry.j ?? null,
      matchedRoot: hasRootMatch ? findMatchedArabicRoot(entry, arabic, normalizedBuckwalter) : null,
      score
    });
  });

  return results;
}
