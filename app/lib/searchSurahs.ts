import type { Surah } from "./types";

export type SurahMatch = {
  surah: Surah;
  /** Set when the search names one ayah, such as "2:255" or "mulk 5". */
  ayah: number | null;
};

const latinDigits = (text: string) =>
  text.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) & 0xf));

/** One spelling for the many ways a surah's name is typed: "yaseen", "Ya-Sin" and "ya sin" are the same. */
const fold = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\u0671/g, "\u0627")
    .replace(/[\u0649\u06CC]/g, "\u064A")
    .replace(/\u0629/g, "\u0647")
    .replace(/^\s*(surah|sura|\u0633\u0648\u0631\u0647)\s+/, "")
    .replace(/[^\p{L}\p{N}]/gu, "")
    .replace(/ee/g, "i")
    .replace(/oo|ou/g, "u")
    .replace(/au/g, "aw")
    .replace(/ai/g, "ay")
    .replace(/(\p{L})\1+/gu, "$1")
    .replace(/ah$/, "a");

const findSurahs = (surahs: Surah[], text: string) => {
  const wanted = fold(text);
  if (!wanted) return surahs;
  return surahs.filter((surah) =>
    [surah.englishName, surah.englishNameTranslation, surah.name].some((name) => fold(name).includes(wanted))
    || String(surah.number).includes(wanted)
  );
};

export function searchSurahs(surahs: Surah[], query: string): SurahMatch[] {
  const text = latinDigits(String(query || ""));
  const place = text.match(/^\s*(.*[^\s:.,-])[\s:.,-]+(\d{1,3})\s*$/);
  if (place) {
    const [, name = "", number] = place;
    const ayah = Number(number);
    const named = /^\d+$/.test(name)
      ? surahs.filter((surah) => surah.number === Number(name))
      : findSurahs(surahs, name);
    const matches = named.filter((surah) => ayah >= 1 && ayah <= surah.numberOfAyahs);
    if (matches.length) return matches.map((surah) => ({ surah, ayah }));
  }
  return findSurahs(surahs, text).map((surah) => ({ surah, ayah: null }));
}
