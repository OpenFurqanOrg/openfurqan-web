import { describe, expect, it } from "vitest";
import { SURAHS, SURAH_BY_NUMBER } from "../data/surahs";
import { shorten, surahDescription, surahTitle, verseDescription, verseTitle } from "./seoText";

const surah = (number: number) => SURAH_BY_NUMBER.get(number)!;

describe("search titles", () => {
  it("say what people type", () => {
    expect(verseTitle(surah(28), 24)).toBe("Surah Al-Qasas Ayat 24 (28:24) in English");
    expect(surahTitle(surah(18))).toBe("Surah Al-Kahf (The Cave) in Arabic & English");
  });

  it("use the common spelling, and never repeat a name", () => {
    expect(surahTitle(surah(36))).toBe("Surah Ya-Sin (Yaseen) in Arabic & English");
    expect(surahTitle(surah(11))).toBe("Surah Hud in Arabic & English");
    expect(verseDescription(surah(36), 82)).toContain("Surah Ya-Sin (Yaseen) verse 82 (Quran 36:82)");
  });

  it("are different for every page and fit in a search result", () => {
    const titles = SURAHS.flatMap((item) => [
      surahTitle(item),
      ...Array.from({ length: item.ayahCount }, (_, index) => verseTitle(item, index + 1))
    ]);
    expect(new Set(titles).size).toBe(6236 + 114);
    expect(Math.max(...titles.map((title) => title.length))).toBeLessThanOrEqual(60);
  });
});

describe("search descriptions", () => {
  it("fit in a search result however long the ayah is", () => {
    const long = "O you who have believed, when you contract a debt for a specified term, write it down. ".repeat(20);
    for (const item of SURAHS) {
      expect(surahDescription(item).length).toBeLessThanOrEqual(160);
      expect(verseDescription(item, item.ayahCount, long).length).toBeLessThanOrEqual(160);
    }
  });

  it("keep a short ayah whole", () => {
    expect(verseDescription(surah(112), 2, "Allah, the Eternal Refuge."))
      .toBe("Surah Al-Ikhlas verse 2 (Quran 112:2) in Arabic and English: “Allah, the Eternal Refuge.”");
    expect(verseDescription(surah(112), 2)).toBe("Surah Al-Ikhlas verse 2 (Quran 112:2) in Arabic and English.");
  });

  it("cut between words", () => {
    expect(shorten("So he watered [their flocks] for them", 16)).toBe("So he watered…");
    expect(shorten("So he watered, and then", 16)).toBe("So he watered…");
    expect(shorten("Short", 16)).toBe("Short");
  });
});
