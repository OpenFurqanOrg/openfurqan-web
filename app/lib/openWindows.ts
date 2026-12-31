// What is open over the page: windows, sheets and menus, the latest last. Escape closes one at a time,
// from anywhere on the page, before anything under it hears the key.
const openLayers: Array<() => void> = [];

function handleEscape(event: KeyboardEvent) {
  const close = openLayers[openLayers.length - 1];
  // While a word is being composed, Escape belongs to the keyboard.
  if (!close || event.key !== "Escape" || event.isComposing) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  close();
}

if (typeof window !== "undefined") window.addEventListener("keydown", handleEscape, { capture: true });

/** Lets Escape close a window or menu. Returns what to call once it is closed. */
export function closeOnEscape(close: () => void) {
  openLayers.push(close);
  return () => {
    openLayers.splice(openLayers.indexOf(close), 1);
  };
}

const FOCUSABLE = [
  "a[href]", "button:not([disabled])", "input:not([disabled])", "select:not([disabled])",
  "textarea:not([disabled])", "summary", '[tabindex]:not([tabindex="-1"])'
].join();

/** Remembers what has the focus as a window opens. Call the result once it is closed, to give it back. */
export function rememberFocus(dialog: HTMLElement | null) {
  const opener = document.activeElement;
  return () => {
    const active = document.activeElement;
    // Only if nothing else has taken the focus since.
    if (active && active !== document.body && !dialog?.contains(active)) return;
    if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
  };
}

/**
 * Given to a window as its ref. The focus goes into the window as it opens, Tab stays inside, and
 * closing it gives the focus back. The window itself takes the focus, or on a computer the place to
 * write: a phone would open its keyboard over the window.
 */
export function holdFocus(dialog: HTMLElement | null) {
  if (!dialog) return;
  const giveBack = rememberFocus(dialog);
  const hasMouse = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;
  dialog.tabIndex = -1;
  ((hasMouse && dialog.querySelector("textarea")) || dialog).focus({ preventScroll: true });

  const keepInside = (event: KeyboardEvent) => {
    if (event.key !== "Tab" || event.defaultPrevented) return;
    const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE))
      .filter((item) => item.tabIndex >= 0 && item.getClientRects().length > 0);
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) {
      event.preventDefault();
      return;
    }
    const active = document.activeElement;
    if (event.shiftKey ? active === first || active === dialog : active === last) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  };
  dialog.addEventListener("keydown", keepInside);

  return () => {
    dialog.removeEventListener("keydown", keepInside);
    giveBack();
  };
}

/** Whether a window covers the page, so that the page's own keys should wait. */
export const isWindowOpen = () => Boolean(document.querySelector('[role="dialog"][aria-modal="true"]'));

/** Whether a key press belongs to the browser, such as Ctrl+P, and not to the page. */
export const isBrowserShortcut = (event: KeyboardEvent) => event.ctrlKey || event.metaKey || event.altKey;
