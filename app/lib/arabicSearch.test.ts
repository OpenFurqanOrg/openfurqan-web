import { describe, expect, it } from "vitest";
import { arabicPattern, foldArabic } from "./arabicSearch";

const finds = (typed: string, mushaf: string, options: Parameters<typeof arabicPattern>[1] = {}) =>
  Boolean(arabicPattern(typed, options)?.test(foldArabic(mushaf, options).text));

describe("Arabic typed on an ordinary keyboard", () => {
  it("finds the Mushaf's spelling", () => {
    const pairs: Array<[string, string]> = [
      ["الرحمن الرحيم", "ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ"],
      ["الكتاب", "ذَٰلِكَ ٱلْكِتَـٰبُ لَا رَيْبَ ۛ فِيهِ"],
      ["الصلاة", "وَيُقِيمُونَ ٱلصَّلَوٰةَ"],
      ["الزكاة", "وَءَاتُوا۟ ٱلزَّكَوٰةَ"],
      ["قل هو الله أحد", "قُلْ هُوَ ٱللَّهُ أَحَدٌ"],
      ["يا أيها الذين آمنوا", "يَـٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟"],
      ["يا موسى", "يَـٰمُوسَىٰ"],
      ["الليل", "وَٱخْتِلَـٰفِ ٱلَّيْلِ وَٱلنَّهَارِ"],
      ["ابراهيم", "إِبْرَٰهِـۧمَ"],
      ["موسى", "وَإِذْ وَٰعَدْنَا مُوسَىٰٓ"],
      ["هدى", "هُدًۭى لِّلْمُتَّقِينَ"],
      ["مسؤولا", "كَانَ عَنْهُ مَسْـُٔولًۭا"],
      ["رحمه", "وَرَحْمَةٌۭ"]
    ];
    for (const [typed, mushaf] of pairs) expect(finds(typed, mushaf), typed).toBe(true);
  });

  it("finds what is copied from the Mushaf itself", () => {
    const ayah = "ذَٰلِكَ ٱلْكِتَـٰبُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًۭى لِّلْمُتَّقِينَ";
    expect(finds(ayah, ayah, { wholeWords: true })).toBe(true);
  });

  it("falls back to the consonants for what is still spelled another way", () => {
    const mushaf = "يَسْـَٔلُونَكَ عَنِ ٱلْأَهِلَّةِ";
    expect(finds("يسألونك", mushaf)).toBe(false);
    expect(finds("يسألونك", mushaf, { bones: true })).toBe(true);
  });

  it("keeps different words apart", () => {
    expect(finds("الله", "لَهُۥ مَا فِى ٱلسَّمَـٰوَٰتِ")).toBe(false);
    expect(finds("كتاب", "كَتَبَ ٱللَّهُ")).toBe(false);
    expect(finds("ملك", "ٱلْمُلْكُ يَوْمَئِذٍ", { wholeWords: true })).toBe(false);
  });

  it("is nothing without Arabic letters", () => {
    expect(arabicPattern("mercy")).toBeNull();
    expect(arabicPattern(" ـَ ")).toBeNull();
  });

  it("knows where each letter stands", () => {
    const text = "ذَٰلِكَ ٱلْكِتَـٰبُ لَا";
    const { text: folded, starts } = foldArabic(text);
    const found = folded.matchAll(arabicPattern("الكتاب") as RegExp).next().value;
    const start = found?.index ?? 0;
    expect(text.slice(starts[start], starts[start + (found?.[0].length ?? 0)])).toBe("ٱلْكِتَـٰبُ");
  });
});
