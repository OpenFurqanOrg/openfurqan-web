import { describe, expect, it } from "vitest";
import { searchSurahs } from "./searchSurahs";
import type { Surah } from "./types";

const surah = (number: number, englishName: string, englishNameTranslation: string, name: string, numberOfAyahs: number): Surah =>
  ({ number, englishName, englishNameTranslation, name, numberOfAyahs, revelationType: "Meccan" });

const SURAHS = [
  surah(1, "Al-Fatiha", "The Opening", "سُورَةُ ٱلْفَاتِحَةِ", 7),
  surah(2, "Al-Baqarah", "The Cow", "سُورَةُ ٱلْبَقَرَةِ", 286),
  surah(3, "Aal-Imran", "The Family of Imran", "سُورَةُ آلِ عِمْرَانَ", 200),
  surah(23, "Al-Mu'minun", "The Believers", "سُورَةُ ٱلْمُؤْمِنُونَ", 118),
  surah(36, "Ya-Sin", "Ya-Sin", "سُورَةُ يسٓ", 83),
  surah(67, "Al-Mulk", "The Sovereignty", "سُورَةُ ٱلْمُلْكِ", 30),
  surah(71, "Nuh", "Noah", "سُورَةُ نُوحٍ", 28)
];

const names = (query: string) => searchSurahs(SURAHS, query).map(({ surah: found }) => found.englishName);
const places = (query: string) => searchSurahs(SURAHS, query).map(({ surah: found, ayah }) => `${found.number}:${ayah}`);

describe("searchSurahs", () => {
  it("shows every surah until something is typed", () => {
    expect(names("")).toHaveLength(SURAHS.length);
    expect(names(" \u200B ")).toHaveLength(SURAHS.length);
  });

  it("finds a name however it is spelled", () => {
    for (const typed of ["mulk", "al mulk", "AL-MULK", "surah mulk", "الملك", "سورة الملك"]) {
      expect(names(typed)).toEqual(["Al-Mulk"]);
    }
    for (const typed of ["yasin", "ya sin", "yaseen", "يس"]) expect(names(typed)).toEqual(["Ya-Sin"]);
    expect(names("fatihah")).toEqual(["Al-Fatiha"]);
    expect(names("mominun")).toEqual(["Al-Mu'minun"]);
    expect(names("muminoon")).toEqual(["Al-Mu'minun"]);
    expect(names("al imran")).toEqual(["Aal-Imran"]);
    expect(names("nuh")).toEqual(["Nuh"]);
  });

  it("finds a name without its article, with another one, or spelled another way", () => {
    const list = [
      ...SURAHS,
      surah(12, "Yusuf", "Joseph", "سُورَةُ يُوسُفَ", 111),
      surah(51, "Adh-Dhariyat", "The Winnowing Winds", "سُورَةُ ٱلذَّارِيَاتِ", 60),
      surah(55, "Ar-Rahman", "The Beneficent", "سُورَةُ ٱلرَّحْمَٰنِ", 78),
      surah(56, "Al-Waqi'ah", "The Inevitable", "سُورَةُ ٱلْوَاقِعَةِ", 96),
      surah(87, "Al-A'la", "The Most High", "سُورَةُ ٱلْأَعْلَىٰ", 19),
      surah(108, "Al-Kawthar", "Abundance", "سُورَةُ ٱلْكَوْثَرِ", 3),
      surah(111, "Al-Masad", "The Palm Fiber", "سُورَةُ ٱلْمَسَدِ", 5)
    ];
    const found = (query: string) => searchSurahs(list, query).map(({ surah: { number }, match }) => `${number} ${match}`);
    for (const typed of ["al rahman", "ar rahman", "surah rahman", "surat ar-rahman", "الرحمن", "رحمن"]) {
      expect(found(typed)).toEqual(["55 whole"]);
    }
    for (const typed of ["waqiah", "surah al waqiah", "الواقعة", "الواقعه"]) expect(found(typed)).toEqual(["56 whole"]);
    for (const typed of ["surah baqarah", "suratul baqarah", "بقرة", "cow"]) expect(found(typed)).toEqual(["2 whole"]);
    expect(found("yousef")).toEqual(["12 alike"]);
    expect(found("kausar")).toEqual(["108 alike"]);
    expect(found("zariyat")).toEqual(["51 alike"]);
    expect(found("alrahman")).toEqual(["55 alike"]);
    expect(found("lahab")).toEqual(["111 whole"]);
    expect(found("allah")).not.toContain("87 whole");
  });

  it("puts the surah whose whole name is typed first", () => {
    const list = [
      surah(37, "As-Saffat", "Those Ranged in Rows", "سُورَةُ ٱلصَّافَّاتِ", 182),
      surah(61, "As-Saff", "The Row", "سُورَةُ ٱلصَّفِّ", 14)
    ];
    expect(searchSurahs(list, "saff").map(({ surah: { number } }) => number)).toEqual([61, 37]);
  });

  it("finds a surah by its meaning or number", () => {
    expect(names("the cow")).toEqual(["Al-Baqarah"]);
    expect(names("67")).toEqual(["Al-Mulk"]);
    expect(names("٦٧")).toEqual(["Al-Mulk"]);
  });

  it("goes to one ayah", () => {
    for (const typed of ["2:255", "2 255", "2.255", "٢:٢٥٥", "baqarah 255"]) expect(places(typed)).toEqual(["2:255"]);
  });

  it("keeps the surah in view while an ayah is typed, and ignores ayahs that don't exist", () => {
    expect(names("67:")).toEqual(["Al-Mulk"]);
    expect(places("67:31")).toEqual([]);
    expect(places("67:0")).toEqual([]);
  });
});
