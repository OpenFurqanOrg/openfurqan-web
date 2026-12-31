const EDGE = 72;

// An ayah is one card in the reader and in Study mode, or several words on a Mushaf page.
const findAyah = (key: string, places = [".reader-panel"]) =>
  document.querySelectorAll<HTMLElement>(places.map((place) => `${place} [data-verse-key="${key}"]`).join());

export const STUDY_AREA = ".study-reading-area";
const READING_PLACES = [".reader-panel", STUDY_AREA];

/** The reader's element for an ayah such as "2:255", once it is on the page. */
export const getAyahElement = (key: string) => findAyah(key)[0] ?? null;

/** False once the reader has scrolled away from an ayah. */
export function isAyahInView(key: string, places?: string[]) {
  const parts = findAyah(key, places);
  const first = parts[0];
  const last = parts[parts.length - 1];
  if (!first || !last) return false;
  return first.getBoundingClientRect().top < window.innerHeight - EDGE
    && last.getBoundingClientRect().bottom > EDGE;
}

/**
 * The ayah on the part of the screen where reading happens. The focused one counts for as long as it
 * is in view. Null when the ayahs start lower down, such as while the surah list is on a phone's screen.
 */
export function getAyahBeingRead(focusedKey: string | null) {
  if (focusedKey && isAyahInView(focusedKey, READING_PLACES)) return focusedKey;
  const ayahs = document.querySelectorAll<HTMLElement>(READING_PLACES.map((place) => `${place} [data-verse-key]`).join());
  for (const ayah of ayahs) {
    const { top, bottom } = ayah.getBoundingClientRect();
    if (bottom > window.innerHeight * 0.35) return top < window.innerHeight * 0.6 ? ayah.dataset.verseKey ?? null : null;
  }
  return ayahs[ayahs.length - 1]?.dataset.verseKey ?? null;
}

/** Brings an ayah into view. One already in full view stays put, and a long one starts at its first line. */
export function scrollToAyah(element: HTMLElement) {
  const { top, bottom, height } = element.getBoundingClientRect();
  const viewport = window.innerHeight;
  if (top >= EDGE && bottom <= viewport - EDGE) return;
  element.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    block: height > viewport - EDGE * 2 ? "start" : "center"
  });
}
