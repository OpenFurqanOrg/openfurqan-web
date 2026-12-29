import type { SurahMeta } from "../data/surahs";

/** Titles and descriptions for search results, written the way people search: "surah yaseen ayat 82", "28:24". */

// Other names and spellings in wide use.
const ALSO_CALLED: Record<number, string> = {
  17: "Bani Israil",
  20: "Taha",
  36: "Yaseen",
  38: "Saad",
  40: "Al-Mu'min",
  41: "Ha Mim Sajdah",
  47: "Al-Qital",
  68: "Nun",
  76: "Ad-Dahr",
  94: "Al-Inshirah",
  96: "Iqra",
  99: "Az-Zilzal",
  111: "Al-Lahab"
};

/** The site's own picture, for pages that have none. A page that sets openGraph loses the inherited one. */
export const SHARE_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "OpenFurqan — Read and Study the Quran"
};

// Search results cut longer ones.
const TITLE_LENGTH = 60;
const DESCRIPTION_LENGTH = 160;

/** Cuts between words, and never leaves an opening bracket or a comma at the end. */
export function shorten(text: string, length: number) {
  if (text.length <= length) return text;
  const cut = text.slice(0, length);
  const words = cut.slice(0, Math.max(cut.lastIndexOf(" "), 0));
  return `${words.replace(/[\s,;:.\-–—([{"“'‘]+$/u, "")}…`;
}

const nameWithOther = (surah: SurahMeta) => {
  const other = ALSO_CALLED[surah.number];
  return other ? `${surah.englishName} (${other})` : surah.englishName;
};

export function surahTitle(surah: SurahMeta) {
  const plain = `Surah ${surah.englishName} in Arabic & English`;
  const aside = ALSO_CALLED[surah.number] ?? surah.translation;
  const full = `Surah ${surah.englishName} (${aside}) in Arabic & English`;
  return aside === surah.englishName || full.length > TITLE_LENGTH ? plain : full;
}

export function surahDescription(surah: SurahMeta) {
  const meaning = surah.translation === surah.englishName ? "" : `, ${surah.translation},`;
  return `Read Surah ${nameWithOther(surah)}${meaning} in Arabic (${surah.arabicName}) with English translation. `
    + `Surah ${surah.number} of the Quran: ${surah.ayahCount} ayahs, ${surah.revelationType}.`;
}

export const verseTitle = (surah: SurahMeta, ayah: number) =>
  `Surah ${surah.englishName} Ayat ${ayah} (${surah.number}:${ayah}) in English`;

export function verseDescription(surah: SurahMeta, ayah: number, english?: string) {
  const intro = `Surah ${nameWithOther(surah)} verse ${ayah} (Quran ${surah.number}:${ayah}) in Arabic and English`;
  if (!english) return `${intro}.`;
  return `${intro}: “${shorten(english, DESCRIPTION_LENGTH - intro.length - 4)}”`;
}
