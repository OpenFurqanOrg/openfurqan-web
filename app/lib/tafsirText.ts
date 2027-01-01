/**
 * The Arabic tafsirs carry their modern editors' notes inline, [[like this]]: manuscript variants and
 * references, some pages long, sometimes one inside another. Readers get the tafsir's own text, spaced
 * as if the notes had never been there. Brackets that don't pair up are not notes.
 */
export const withoutEditorNotes = (text: string) => {
  let depth = 0;
  const kept = text
    // Where three brackets close together, the first belongs to the note's own text.
    .split(/(\[\[|\]\](?!\](?!\])))/)
    .map((part) => {
      if (part === "[[") return depth++ === 0 ? "\0" : "";
      if (part === "]]" && depth > 0) return --depth, "";
      return depth > 0 ? "" : part;
    })
    .join("");
  if (depth > 0) return text;

  return kept.replace(/ *(?:\0 *)+([.,:;!?،؛؟\n]|$)?/g, (note, next?: string) =>
    next ?? (note.includes(" ") ? " " : "")
  );
};

/** Maududi's notes sit inside the verse, [[like this]]. Numbered, they follow it instead. */
const withNotesBelow = (text: string) => {
  const notes: string[] = [];
  const verse = text.replace(/\[\[([\s\S]*?)\]\](?!\])/g, (_, note: string) => {
    const mark = `[${notes.length + 1}]`;
    notes.push(`${mark} ${note.trim()}`);
    return ` ${mark}`;
  });
  return [verse, ...notes].join("\n\n");
};

/** Some Urdu books came through with Urdu's comma as a spaced ‘ and the Quran's words in braces. */
const readableUrdu = (text: string) =>
  text
    .replace(/(?<=\S)[ \t]+\u2018(?=[ \t\n])/g, "،")
    .replace(/\{\s*([^{}]*?)\s*\}/g, "﴿$1﴾")
    .replace(/(?<=\S)﴿/g, " ﴿");

export const cleanTafsirText = (input: string) => {
  let text = input.replace(/\r\n?/g, "\n").replace(/[\u2028\u2029]/g, "\n");
  text = text.replace(/(\p{L})\uFFFD(\p{L})/gu, "$1$2");
  // The Symbol font's ±, which the Tafsir Tahlili uses for "about".
  text = text.replace(/\uF0B1/g, "±");
  // Private characters come from the source's own fonts, and show as empty boxes in any other.
  text = text.replace(/[\uFFFD\uE000-\uF8FF]+/gu, " ");
  text = text.replace(/[^\S\n]+/g, " ");
  text = text.replace(/ *\n */g, "\n");
  text = text.replace(/\n{3,}/g, "\n\n");
  return text.trim();
};

/** A tafsir as the reader shows it. The words are the source's own; only its markup changes. */
export const readableTafsir = (input: string, { id, language }: { id: string; language: string }) => {
  if (id === "en-maududi") return cleanTafsirText(withNotesBelow(input));
  if (language === "ar") return cleanTafsirText(withoutEditorNotes(input));
  if (language === "ur") return cleanTafsirText(readableUrdu(input));
  return cleanTafsirText(input);
};

export const splitTafsirParagraphs = (input: string) =>
  cleanTafsirText(input)
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

export const getTafsirParagraphDirection = (
  paragraph: string,
  editionDirection: "ltr" | "rtl"
) => {
  if (editionDirection === "rtl") return "rtl";

  const letters = paragraph.match(/\p{L}/gu) || [];
  if (letters.length === 0) return editionDirection;

  const arabicLetters = paragraph.match(/\p{Script=Arabic}/gu) || [];
  return arabicLetters.length / letters.length >= 0.75 ? "rtl" : editionDirection;
};
