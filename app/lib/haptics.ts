import { STORAGE_KEYS } from "./constants";

// Short pulses, so a tap feels answered. Android browsers support this; iPhones don't let websites do it.
const PULSES = {
  tick: 5,
  tap: 10,
  success: [12, 45, 20]
};

export const supportsHaptics = () =>
  typeof navigator !== "undefined"
  && typeof navigator.vibrate === "function"
  && window.matchMedia("(pointer: coarse)").matches;

export function haptic(kind: keyof typeof PULSES = "tap") {
  try {
    if (!supportsHaptics() || localStorage.getItem(STORAGE_KEYS.haptics) === "false") return;
    navigator.vibrate(PULSES[kind]);
  } catch {
    // Storage or vibration is blocked: the tap still works.
  }
}

/** For a page's root element: answers every button inside it with one light tap. */
export const tapHaptics = {
  onClickCapture: (event: { target: EventTarget }) => {
    if ((event.target as Element).closest?.("button:not(:disabled), a[href], select, input[type='checkbox']")) haptic();
  }
};
