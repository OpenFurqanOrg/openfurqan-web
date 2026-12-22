const EDGE = 72;

// An ayah is one card in the reader, or several words on a Mushaf page.
const findAyah = (key: string) =>
  document.querySelectorAll<HTMLElement>(`.reader-panel [data-verse-key="${key}"]`);

/** The reader's element for an ayah such as "2:255", once it is on the page. */
export const getAyahElement = (key: string) => findAyah(key)[0] ?? null;

/** False once the reader has scrolled away from an ayah. */
export function isAyahInView(key: string) {
  const parts = findAyah(key);
  const first = parts[0];
  const last = parts[parts.length - 1];
  if (!first || !last) return false;
  return first.getBoundingClientRect().top < window.innerHeight - EDGE
    && last.getBoundingClientRect().bottom > EDGE;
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
