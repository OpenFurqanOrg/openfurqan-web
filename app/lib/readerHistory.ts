// On phones the list and the reader share one page. Opening something from the list adds a step to the
// browser's history, so Back returns to the list instead of leaving the site.
const ONE_COLUMN = "(max-width: 1024px)";

type ReaderStep = "list" | "reader";

export const readerStep = (state: unknown = window.history.state) =>
  (state as { readerStep?: ReaderStep } | null)?.readerStep;

/** Call before opening a surah, juz, page or ayah. Moving on from there stays within the same step. */
export function openReaderStep() {
  if (readerStep() === "reader" || !window.matchMedia(ONE_COLUMN).matches) return;
  const { href } = window.location;
  window.history.replaceState({ readerStep: "list" }, "", href);
  // The browser remembers this for each step: Back shows the list from its top, wherever this was opened.
  window.history.scrollRestoration = "manual";
  window.history.pushState({ readerStep: "reader" }, "", href);
  window.history.scrollRestoration = "auto";
}

/** Changes the address without adding a step. */
export function replaceUrl(url: string | URL) {
  window.history.replaceState({ readerStep: readerStep() }, "", url);
}
