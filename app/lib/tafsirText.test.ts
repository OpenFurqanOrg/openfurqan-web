import { describe, expect, it } from "vitest";
import {
  cleanTafsirText,
  getTafsirParagraphDirection,
  readableTafsir,
  splitTafsirParagraphs,
  withoutEditorNotes
} from "./tafsirText";

describe("tafsir text formatting", () => {
  it("preserves intentional line breaks while normalizing inline whitespace", () => {
    expect(cleanTafsirText("First   paragraph.\r\n  Second\tparagraph.\n\n\nThird."))
      .toBe("First paragraph.\nSecond paragraph.\n\nThird.");
  });

  it("repairs replacement characters without flattening paragraphs", () => {
    expect(cleanTafsirText("wor\uFFFDd\nNext\uFFFD paragraph"))
      .toBe("word\nNext paragraph");
  });

  it("returns clean paragraphs for semantic rendering", () => {
    expect(splitTafsirParagraphs("One.\n\nTwo.\nThree.")).toEqual([
      "One.",
      "Two.",
      "Three."
    ]);
  });

  it("keeps mixed Arabic and English commentary left-to-right", () => {
    expect(
      getTafsirParagraphDirection(
        "إِلَّا تَذْكِرَةً لِّمَن يَخْشَىٰ (Rather to remind those who fear.)",
        "ltr"
      )
    ).toBe("ltr");
  });

  it("keeps standalone Arabic quotations right-to-left", () => {
    expect(
      getTafsirParagraphDirection("إِلَّا تَذْكِرَةً لِّمَن يَخْشَىٰ", "ltr")
    ).toBe("rtl");
  });

  it("respects right-to-left Tafsir editions", () => {
    expect(getTafsirParagraphDirection("An embedded English phrase", "rtl")).toBe("rtl");
  });

  it("leaves out the editors' notes in Arabic tafsirs, with the spacing they broke", () => {
    expect(withoutEditorNotes('أَيْ: إِنَّ مَنْ [[في جـ: "إلا أنه من".]] كَتَبَ')).toBe("أَيْ: إِنَّ مَنْ كَتَبَ");
    expect(withoutEditorNotes("أَهْلِ الْمَدِينَةِ [[انظر: الكافي]].")).toBe("أَهْلِ الْمَدِينَةِ.");
    expect(withoutEditorNotes("قبل [[أ]] [[ب]] بعد")).toBe("قبل بعد");
    expect(withoutEditorNotes("قبل [[زيادة من [أ]]] بعد")).toBe("قبل بعد");
    expect(readableTafsir("قبل [[انظر [[تعليق]] ص ١٧٧]]\n\n[[حاشية طويلة]]\n\nبعد", { id: "ar-tabari", language: "ar" })).toBe("قبل\n\nبعد");
  });

  it("keeps brackets that aren't notes", () => {
    const maarif = "will clarify. [[Mazhari] paraphrased]";
    expect(readableTafsir(maarif, { id: "en-tafsir-maarif-ul-quran", language: "en" })).toBe(maarif);
    expect(withoutEditorNotes("نص [[بلا نهاية")).toBe("نص [[بلا نهاية");
  });

  it("numbers Maududi's notes and puts them under the verse", () => {
    const text = "Praise[[The first note [1:2].]] be to Allah, the Lord[[Second.]] of all.";
    expect(readableTafsir(text, { id: "en-maududi", language: "en" }))
      .toBe("Praise [1] be to Allah, the Lord [2] of all.\n\n[1] The first note [1:2].\n\n[2] Second.");
  });

  it("restores Urdu's commas and the brackets around the Quran's words", () => {
    expect(readableTafsir("ایمان ‘ عمل{ الٓمّٓ } ‘‘قول’’", { id: "ur-fi-zilal", language: "ur" })).toBe("ایمان، عمل ﴿الٓمّٓ﴾ ‘‘قول’’");
  });

  it("leaves no empty boxes from the source's own fonts", () => {
    expect(cleanTafsirText("আয়িশাহ \uF088 বলেন")).toBe("আয়িশাহ বলেন");
    expect(cleanTafsirText("jarak \uF0B1 200.000 km")).toBe("jarak ± 200.000 km");
  });
});
