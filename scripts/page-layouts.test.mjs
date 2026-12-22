// @vitest-environment node
import { describe, expect, it } from "vitest";
import { checkPageLayouts } from "./page-layouts.mjs";

const word = (ayahNumber, position) => ({ type: "word", verseKey: `1:${ayahNumber}`, surahNumber: 1, ayahNumber, position });
const marker = ayahNumber => ({ type: "marker", verseKey: `1:${ayahNumber}`, surahNumber: 1, ayahNumber, position: null });
const page = (pageNumber, ...lines) => ({ pageNumber, lines: lines.map(segments => ({ segments })) });
const entry = (first, last) => ({ first_verse_key: first, last_verse_key: last });

describe("Mushaf page layouts", () => {
  const pages = { 1: entry("1:1", "1:2"), 2: entry("1:3", "1:3") };
  const second = page(2, [word(3, 1), marker(3)]);

  it("accepts words in reading order, across empty lines and pages", () => {
    expect(() => checkPageLayouts([page(1, [], [word(1, 1), word(1, 2)], [marker(1), word(2, 1), marker(2)]), second], pages)).not.toThrow();
  });

  it("rejects words out of order, repeated words and a missing page", () => {
    expect(() => checkPageLayouts([page(1, [word(1, 1), word(2, 1)], [word(1, 2), marker(1), marker(2)]), second], pages)).toThrow("page 1 is out of order at 1:1");
    expect(() => checkPageLayouts([page(1, [word(1, 1), word(1, 1), marker(1), word(2, 1), marker(2)]), second], pages)).toThrow("out of order");
    expect(() => checkPageLayouts([second], pages)).toThrow("page 1 is missing");
  });

  it("rejects a page whose ayahs differ from its page entry", () => {
    expect(() => checkPageLayouts([page(1, [word(1, 1), marker(1)]), second], pages)).toThrow("page 1 does not match its ayah range");
  });
});
