// On phones the list and the reader share one page, and windows such as Settings open over them. Each
// gets a step in the browser's history, so Back closes the window or returns to the list instead of
// leaving the site.
const ONE_COLUMN = "(max-width: 1024px)";

type ReaderStep = "list" | "reader";
type StepState = { readerStep?: ReaderStep; windows?: number } | null;

const isPhone = () => window.matchMedia(ONE_COLUMN).matches;

export const readerStep = (state: unknown = window.history.state) => (state as StepState)?.readerStep;

/** How many windows were open at a step. */
const windowsAt = (state: unknown = window.history.state) => (state as StepState)?.windows ?? 0;

/** Marks this step as the list, and adds the next one above it. */
function addStep(next: NonNullable<StepState>) {
  const { href } = window.location;
  if (readerStep() !== "reader") {
    window.history.replaceState({ readerStep: "list", windows: windowsAt() }, "", href);
  }
  // The browser remembers this for each step: going back never moves the page by itself.
  window.history.scrollRestoration = "manual";
  window.history.pushState(next, "", href);
  window.history.scrollRestoration = "auto";
}

/** Call before opening a surah, juz, page or ayah. Moving on from there stays within the same step. */
export function openReaderStep() {
  if (readerStep() === "reader" || !isPhone()) return;
  // Picked in a window over the list, such as the search: the window's step becomes the reader's.
  if (windowsAt()) window.history.replaceState({ readerStep: "reader" }, "", window.location.href);
  else addStep({ readerStep: "reader" });
}

let latestUrl = "";

/** Changes the address without adding a step. */
export function replaceUrl(url: string | URL) {
  latestUrl = String(url);
  window.history.replaceState({ readerStep: readerStep(), windows: windowsAt() }, "", url);
}

const openWindows: Array<() => void> = [];
let isSteppingBack = false;

/** Brings the history in line with the windows on screen, after one closes or another takes its place. */
function settle() {
  const steps = openWindows.length - windowsAt();
  if (!steps || isSteppingBack) return;
  if (steps < 0) {
    isSteppingBack = true;
    window.history.go(steps);
    return;
  }
  latestUrl = window.location.href;
  for (let step = 0; step < steps; step += 1) {
    addStep({ readerStep: readerStep() === "reader" ? "reader" : undefined, windows: windowsAt() + 1 });
  }
}

function handlePopState(event: PopStateEvent) {
  const wanted = windowsAt(event.state);
  if (!isSteppingBack && openWindows.length <= wanted) return;
  // Only a window closed. The page under it stays as it is, with the address it had.
  event.stopImmediatePropagation();
  if (latestUrl && latestUrl !== window.location.href) replaceUrl(latestUrl);
  if (readerStep() === "reader") window.setTimeout(() => { window.history.scrollRestoration = "auto"; });
  if (isSteppingBack) isSteppingBack = false;
  else openWindows.slice(wanted).reverse().forEach((close) => close());
  window.setTimeout(settle);
}

// Browsers call these in the order they were added. This one is added as the file loads, ahead of the
// page's own, so a page never hears of a step that only closed a window.
if (typeof window !== "undefined") window.addEventListener("popstate", handlePopState);

/** Lets Back close a window. Returns what to call once the window is closed. */
export function openWindowStep(close: () => void) {
  if (!isPhone()) return () => {};
  openWindows.push(close);
  window.setTimeout(settle);
  return () => {
    openWindows.splice(openWindows.indexOf(close), 1);
    window.setTimeout(settle);
  };
}
