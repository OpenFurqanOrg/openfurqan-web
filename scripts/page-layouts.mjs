// A Mushaf page must show its words in reading order, and cover the ayahs its page entry names.
export function checkPageLayouts(layouts, pages) {
  let last = [0, 0, 0];
  layouts.forEach((layout, index) => {
    const page = index + 1;
    if (layout.pageNumber !== page) throw new Error(`Mushaf page ${page} is missing`);
    const segments = layout.lines.flatMap(line => line.segments);
    for (const { type, surahNumber, ayahNumber, position } of segments) {
      // The marker closes its ayah, so it comes after every word.
      const place = [surahNumber, ayahNumber, type === "marker" ? Infinity : position];
      const step = place.findIndex((value, i) => value !== last[i]);
      if (step < 0 || !(place[step] > last[step])) throw new Error(`Mushaf page ${page} is out of order at ${surahNumber}:${ayahNumber}`);
      last = place;
    }
    const entry = pages[page];
    if (segments[0]?.verseKey !== entry?.first_verse_key || segments.at(-1)?.verseKey !== entry?.last_verse_key) {
      throw new Error(`Mushaf page ${page} does not match its ayah range`);
    }
  });
}
