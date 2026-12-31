import type { Surah } from "./types";

export type SurahMatch = {
  surah: Surah;
  /** Set when the search names one ayah, such as "2:255" or "mulk 5". */
  ayah: number | null;
  /** The surah's whole name or meaning, its start, a part of it, or a name that only looks alike. */
  match: "whole" | "start" | "part" | "alike";
};

// Names and spellings that many readers and printed copies use for these surahs.
const OTHER_NAMES: Record<number, string[]> = {
  9: ["Al-Bara'ah", "براءة"],
  17: ["Bani Isra'il", "بني إسرائيل"],
  40: ["Al-Mu'min", "المؤمن"],
  41: ["Ha-Mim As-Sajdah", "حم السجدة"],
  68: ["Nun", "ن"],
  76: ["Ad-Dahr", "الدهر"],
  93: ["Ad-Dhuha"],
  94: ["Al-Inshirah", "الانشراح"],
  96: ["Iqra", "اقرأ"],
  111: ["Al-Lahab", "اللهب"]
};

const ARTICLE = /^(the|a[ae]?l|a[dnrstz]|ash|adh|ath)[\s-]+(?=\p{L})/u;
const JOINED_ARTICLE = /^(al|a[dnrstz]|ash|adh|ath)(?=\p{L}{3})/u;

export const latinDigits = (text: string) =>
  text.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) & 0xf));

const plain = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\u0671/g, "\u0627")
    .replace(/\u0621/g, "")
    .replace(/[\u0649\u06CC]/g, "\u064A")
    .replace(/\u0629/g, "\u0647")
    .trim()
    .replace(/^(s(u|oo|ou)ra(h|t|tu?l?)?|\u0633\u0648\u0631\u0647)[\s-]+/, "");

/** One spelling for the many ways a surah's name is typed: "yaseen", "Ya-Sin" and "ya sin" are the same. */
const squeeze = (text: string) =>
  text
    .replace(/[^\p{L}\p{N}]/gu, "")
    .replace(/ee/g, "i")
    .replace(/oo|ou/g, "u")
    .replace(/au/g, "aw")
    .replace(/ai/g, "ay")
    .replace(/(\p{L})\1+/gu, "$1")
    // Allah stays as it is, or it would be Al-A'la.
    .replace(/(?<!^al)ah$/, "a");

/** With the article and without it, so "al rahman", "ar rahman" and "rahman" all find Ar-Rahman. */
const spellings = (text: string) => {
  const name = plain(text);
  return [...new Set([squeeze(name), squeeze(name.replace(ARTICLE, "").replace(/^\u0627\u0644(?=\p{L}{2})/u, ""))])]
    .filter(Boolean);
};

/** The consonants, for the vowels and letters people write in different ways: "yousef", "kausar", "zariyat". */
const consonants = (name: string) =>
  name
    .replace(/th/g, "s")
    .replace(/dh/g, "z")
    .replace(/([kg])h/g, "$1")
    .replace(/q/g, "k")
    .replace(/mb/g, "nb")
    .replace(/[aeiou]|(?<=.)y/g, "")
    .replace(/(.)\1+/g, "$1");

type Names = { names: string[]; meanings: string[] };
const namesCache = new WeakMap<Surah, Names>();

const namesOf = (surah: Surah) => {
  let entry = namesCache.get(surah);
  if (!entry) {
    entry = {
      names: [surah.englishName, surah.name, ...(OTHER_NAMES[surah.number] ?? [])].flatMap(spellings),
      meanings: spellings(surah.englishNameTranslation)
    };
    namesCache.set(surah, entry);
  }
  return entry;
};

const findSurahs = (surahs: Surah[], text: string): Array<Omit<SurahMatch, "ayah">> => {
  const wanted = spellings(text);
  if (!wanted.length) return surahs.map((surah) => ({ surah, match: "part" }));

  const found = surahs.flatMap((surah): Array<Omit<SurahMatch, "ayah">> => {
    const { names, meanings } = namesOf(surah);
    const all = [...names, ...meanings];
    if (String(surah.number) === wanted[0] || wanted.some((word) => all.includes(word))) {
      return [{ surah, match: "whole" }];
    }
    if (wanted.some((word) => names.some((name) => name.startsWith(word)))) return [{ surah, match: "start" }];
    return all.some((name) => name.includes(wanted[0] ?? "")) || String(surah.number).includes(wanted[0] ?? "")
      ? [{ surah, match: "part" }]
      : [];
  });
  if (found.length) return found.sort((a, b) => Number(b.match === "whole") - Number(a.match === "whole"));

  const guesses = [...new Set(wanted.flatMap((word) => [word, word.replace(JOINED_ARTICLE, "")]).map(consonants))]
    .filter((guess) => guess.length > 1);
  return surahs
    .filter((surah) => namesOf(surah).names.map(consonants).some((name) =>
      guesses.some((guess) => name === guess || (guess.length > 2 && name.startsWith(guess)))
    ))
    .map((surah) => ({ surah, match: "alike" }));
};

/** Every surah when nothing is typed. A surah whose whole name is typed comes first. */
export function searchSurahs(surahs: Surah[], query: string): SurahMatch[] {
  const text = latinDigits(String(query || ""));
  const place = text.match(/^\s*(.*[^\s:.,-])[\s:.,-]+(\d{1,3})\s*$/);
  if (place) {
    const [, name = "", number] = place;
    const ayah = Number(number);
    const named = /^\d+$/.test(name)
      ? surahs.filter((surah) => surah.number === Number(name)).map((surah) => ({ surah, match: "whole" as const }))
      : findSurahs(surahs, name);
    const matches = named.filter(({ surah }) => ayah >= 1 && ayah <= surah.numberOfAyahs);
    if (matches.length) return matches.map((match) => ({ ...match, ayah }));
  }
  return findSurahs(surahs, text).map((match) => ({ ...match, ayah: null }));
}
