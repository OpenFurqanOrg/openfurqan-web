import { describe, expect, it, vi } from "vitest";

const ayah = (s: number, a: number, ar: string, en: string, more = {}) => ({ k: `${s}:${a}`, s, a, ar, en, ...more });

vi.mock("./dataPath", () => ({
  readDataJson: () => [
    ayah(1, 1, "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ", "In the Name of Allah, the Most Merciful", { ra: ["رحم"], rb: ["rHm"] }),
    ayah(1, 3, "ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ", "The Most Merciful", { ra: ["رحم"], rb: ["rHm"] }),
    ayah(2, 3, "وَيُقِيمُونَ ٱلصَّلَوٰةَ", "and establish prayer", { wg: ["and establish", "the prayer"], tl: ["wayuqīmūna", "l-ṣalata"] }),
    ayah(2, 189, "۞ يَسْـَٔلُونَكَ عَنِ ٱلْأَهِلَّةِ", "They ask you about the crescent moons"),
    ayah(12, 12, "أَرْسِلْهُ مَعَنَا غَدًۭا", "Send him with us tomorrow"),
    ...Array.from({ length: 260 }, (_, index) => ayah(26, index + 1, "وَمَا", "Allah knows best")),
    ayah(112, 1, "قُلْ هُوَ ٱللَّهُ أَحَدٌ", "Say, He is One")
  ]
}));

const { searchLocalQuran } = await import("./localQuranSearch");
const places = (query: string) => searchLocalQuran(query).results.map(({ surah, ayah: number }) => `${surah}:${number}`);

describe("searchLocalQuran", () => {
  it("finds Arabic typed without the Mushaf's marks, the closest first", () => {
    expect(places("الرحمن الرحيم")).toEqual(["1:3", "1:1"]);
    expect(places("الصلاة")).toEqual(["2:3"]);
    expect(places("قل هو الله أحد")).toEqual(["112:1"]);
    expect(places("يسألونك")).toEqual(["2:189"]);
  });

  it("puts a surah first when its name is typed", () => {
    expect(places("al baqarah")).toEqual(["2:1"]);
    expect(places("surah yusuf")).toEqual(["12:1"]);
    expect(places("yaseen")).toEqual(["36:1"]);
    expect(places("سورة البقرة")).toEqual(["2:1"]);
    expect(searchLocalQuran("yusuf 12").results[0]).toMatchObject({ surah: 12, ayah: 12, translation: "Send him with us tomorrow" });
  });

  it("guesses a surah only when nothing else is found", () => {
    expect(places("yousef")).toEqual(["12:1"]);
    expect(places("prayer")).toEqual(["2:3"]);
  });

  it("counts every match, also those it leaves out", () => {
    const { results, total, totals } = searchLocalQuran("allah knows");
    expect(results).toHaveLength(200);
    expect(total).toBe(260);
    expect(totals).toEqual({ translation: 260 });
    expect(searchLocalQuran("xyzzy")).toEqual({ results: [], total: 0, totals: {} });
  });

  it("finds roots and transliteration", () => {
    expect(places("root:رحم")).toEqual(["1:1", "1:3"]);
    expect(places("root:rHm")).toEqual(["1:1", "1:3"]);
    expect(places("salata")).toEqual(["2:3"]);
  });
});
