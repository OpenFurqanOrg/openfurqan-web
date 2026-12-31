/**
 * Lets Arabic typed on an ordinary keyboard find the Mushaf's spelling: الكتاب finds ٱلْكِتَـٰبُ,
 * and الصلاة finds ٱلصَّلَوٰةَ. The small alef may stand for a written one or for none, so the folded
 * text keeps it and the pattern accepts both.
 */

const SMALL_ALEF = "\u0670";
const ALEFS = /[\u0622\u0623\u0625\u0627\u0671]/;
const MARKS = /[\u0610-\u061A\u064B-\u065F\u0640\u06D6-\u06E4\u06E9-\u06ED\u200B-\u200F\u2066-\u2069]/;
const LETTERS = /[\u0621-\u063A\u0641-\u064A\u066E-\u06D3]/;
const SMALL_LETTERS: Record<string, string> = { "\u06E5": "و", "\u06E6": "ي", "\u06E7": "ي", "\u06E8": "ن" };
const SAME_LETTER: Record<string, string> = {
  "ؤ": "و", "ئ": "ي", "ى": "ي", "ة": "ه", "\u06CC": "ي", "\u06A9": "ك", "\u06C1": "ه"
};
const LONG_VOWELS = "اوي";

export type FoldedArabic = {
  text: string;
  /** Where each folded letter stands in the original. */
  starts: number[];
};

export const hasArabic = (text: string) => LETTERS.test(text);

type FoldOptions = {
  /** Only the consonants, for spellings the ordinary folding doesn't reach: يسألونك and يَسْـَٔلُونَكَ. */
  bones?: boolean;
};

export function foldArabic(text: string, { bones = false }: FoldOptions = {}): FoldedArabic {
  let folded = "";
  const starts: number[] = [];
  const add = (letter: string, start: number) => {
    if (bones && (letter === "ا" || letter === SMALL_ALEF)) return;
    // One of two: مسـٔولا and مسؤولا, داود and داوود.
    if (LONG_VOWELS.includes(letter) && folded.endsWith(letter)) return;
    folded += letter;
    starts.push(start);
  };
  /** The next letters of the same word, without its marks. */
  const lettersAfter = (index: number, count: number) => {
    let letters = "";
    for (let next = index + 1; next < text.length && letters.length < count; next += 1) {
      const char = text[next];
      if (MARKS.test(char)) continue;
      if (!LETTERS.test(char) && !(char in SMALL_LETTERS)) break;
      letters += char;
    }
    return letters;
  };
  const isWordStart = () => /(^|\s)[وف]?$/.test(folded);

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (/\s/.test(char)) {
      if (folded && !folded.endsWith(" ")) add(" ", index);
      continue;
    }
    if (MARKS.test(char) || char === "ء" || (bones && /[ؤئ]/.test(char))) continue;
    // The small alef right after its letter: ٱلصَّلَوٰةَ, هَدَىٰهُمْ, مُوسَىٰ.
    if ((char === "و" || char === "ى") && text[index + 1] === SMALL_ALEF) {
      const isLast = !lettersAfter(index + 1, 1);
      add(char === "ى" && isLast ? "ي" : "ا", index);
      index += 1;
      continue;
    }
    if (char === "ي" && isWordStart() && lettersAfter(index, 1) === SMALL_ALEF) {
      // The Mushaf joins the call to the name: يَـٰمُوسَىٰ is typed يا موسى.
      add("ي", index);
      while (text[index] !== SMALL_ALEF) index += 1;
      add("ا", index);
      add(" ", index + 1);
      continue;
    }
    if (char === "ل" && text[index - 1] === "\u0671") {
      // Written with one lam in the Mushaf: ٱلَّيْلِ, ٱلَّـٰتِى, ٱلَّـٰٓـِٔى.
      const next = lettersAfter(index, 2);
      if (next === "يل" || /^\u0670[تيى]/.test(next)) add("ل", index);
      add("ل", index);
      continue;
    }
    if (char in SMALL_LETTERS) {
      if (lettersAfter(index, 1)) add(SMALL_LETTERS[char], index);
      continue;
    }
    if (char === SMALL_ALEF) add(char, index);
    else if (ALEFS.test(char)) add("ا", index);
    else if (LETTERS.test(char)) add(SAME_LETTER[char] ?? char, index);
  }
  if (folded.endsWith(" ")) {
    folded = folded.slice(0, -1);
    starts.pop();
  }
  return { text: folded, starts };
}

/**
 * Finds what is typed in the Mushaf's text, where both are folded in the same way.
 * Null when nothing Arabic is typed.
 */
export function arabicPattern(
  typed: string,
  { bones = false, wholeWords = false }: FoldOptions & { wholeWords?: boolean } = {}
): RegExp | null {
  const { text } = foldArabic(typed, { bones });
  if (!text) return null;
  const body = Array.from(text, (letter) => {
    if (letter === "ا") return `[ا${SMALL_ALEF}]`;
    return letter === SMALL_ALEF ? `[ا${SMALL_ALEF}]?` : letter;
  }).join(`${SMALL_ALEF}?`);
  // A few consonants are part of many words, so alone they have to be the whole word.
  const isWhole = wholeWords || (bones && text.length < 4);
  return new RegExp(isWhole ? `(?<![^ ])${body}${SMALL_ALEF}?(?![^ ])` : body, "g");
}
