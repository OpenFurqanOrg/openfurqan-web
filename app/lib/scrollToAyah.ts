const EDGE = 72;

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
