/**
 * What readers make here (bookmarks, notes, progress, settings) is kept in localStorage.
 * Safari allows a site about 2.6 million Arabic letters there.
 */

export type SaveProblem = "full" | "blocked";

const OLD_COPY_PREFIX = "quran_api_cache:";
const SAVE_FAILED = "openfurqan:save-failed";

/** Opened surahs were once copied to localStorage too, and could leave no room for notes. */
export function removeOldCopies() {
  try {
    Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index))
      .filter((key) => key?.startsWith(OLD_COPY_PREFIX))
      .forEach((key) => localStorage.removeItem(key!));
  } catch {
    // Storage is turned off: there is nothing to remove.
  }
}

/** Saves the text and says whether it is stored. Where it isn't, the reader is told (SaveNotice). */
export function saveItem(key: string, text: string): boolean {
  try {
    localStorage.setItem(key, text);
    return true;
  } catch {
    // Full, or turned off.
  }
  removeOldCopies();
  try {
    localStorage.setItem(key, text);
    return true;
  } catch (error) {
    const isFull = error instanceof Error && /quota/i.test(error.name);
    window.dispatchEvent(
      new CustomEvent<SaveProblem>(SAVE_FAILED, { detail: isFull ? "full" : "blocked" })
    );
    return false;
  }
}

export function onSaveFailed(listener: (problem: SaveProblem) => void) {
  const handle = (event: Event) => listener((event as CustomEvent<SaveProblem>).detail);
  window.addEventListener(SAVE_FAILED, handle);
  return () => window.removeEventListener(SAVE_FAILED, handle);
}
