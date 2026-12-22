"use client";

import { useActions, useQuranData, useUIState } from "../../contexts";

const LAST_JUZ = 30;
const LAST_PAGE = 604;

type PagerStep = { name: string; go: () => void } | null;

// The way on at the end of a surah, juz or page, without scrolling back up to the list.
export default function ReaderPager() {
  const { selectedSurah, surahByNumber } = useQuranData();
  const { readerScopeMode, readerJuzNumber, readerPageNumber } = useUIState();
  const { handleSelectSurah, handleSelectJuz, handleSelectPage } = useActions();

  const step = (offset: 1 | -1): PagerStep => {
    if (readerScopeMode === "juz") {
      const juz = readerJuzNumber + offset;
      return juz >= 1 && juz <= LAST_JUZ ? { name: `Juz ${juz}`, go: () => handleSelectJuz(juz) } : null;
    }
    if (readerScopeMode === "page") {
      const page = readerPageNumber + offset;
      return page >= 1 && page <= LAST_PAGE ? { name: `Page ${page}`, go: () => handleSelectPage(page) } : null;
    }
    const surah = selectedSurah && surahByNumber.get(selectedSurah.number + offset);
    return surah ? { name: surah.englishName, go: () => handleSelectSurah(surah) } : null;
  };

  const previous = step(-1);
  const next = step(1);

  return (
    <nav className="reader-pager" aria-label={`Previous and next ${readerScopeMode}`}>
      {previous && (
        <button type="button" className="reader-pager-btn" onClick={previous.go}>
          <span className="reader-pager-label">Previous</span>
          <span className="reader-pager-name">{previous.name}</span>
        </button>
      )}
      {next && (
        <button type="button" className="reader-pager-btn is-next" onClick={next.go}>
          <span className="reader-pager-label">Next</span>
          <span className="reader-pager-name">{next.name}</span>
        </button>
      )}
    </nav>
  );
}
