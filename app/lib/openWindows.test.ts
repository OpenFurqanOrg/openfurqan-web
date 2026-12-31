import { afterEach, describe, expect, it, vi } from "vitest";
import { closeOnEscape, holdFocus, isBrowserShortcut, isWindowOpen, rememberFocus } from "./openWindows";

const press = (key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  (document.activeElement ?? document.body).dispatchEvent(event);
  return event;
};
const byId = (id: string) => document.getElementById(id) as HTMLElement;

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("Escape", () => {
  it("closes the latest window only, and the page doesn't hear it", () => {
    const page = vi.fn();
    window.addEventListener("keydown", page);
    const closed: string[] = [];
    const first = closeOnEscape(() => closed.push("window"));
    const second = closeOnEscape(() => closed.push("menu"));

    press("Escape");
    second();
    press("Escape");
    first();
    expect(closed).toEqual(["menu", "window"]);
    expect(page).not.toHaveBeenCalled();

    press("Escape");
    expect(page).toHaveBeenCalledOnce();
    window.removeEventListener("keydown", page);
  });

  it("is left to the keyboard while a word is being composed", () => {
    const close = vi.fn();
    const done = closeOnEscape(close);
    press("Escape", { isComposing: true });
    done();
    expect(close).not.toHaveBeenCalled();
  });
});

describe("focus in a window", () => {
  const open = () => {
    // jsdom draws nothing, so every element would count as hidden.
    vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
    document.body.innerHTML = `<button id="opener"></button><button id="behind"></button>
      <div id="window" role="dialog" aria-modal="true"><button id="a"></button><input id="b" disabled><button id="c"></button></div>`;
    byId("opener").focus();
    return holdFocus(byId("window")) as () => void;
  };

  it("goes in, stays in and comes back", () => {
    const close = open();
    expect(document.activeElement).toBe(byId("window"));
    expect(isWindowOpen()).toBe(true);

    press("Tab", { shiftKey: true });
    expect(document.activeElement).toBe(byId("c"));
    press("Tab");
    expect(document.activeElement).toBe(byId("a"));
    press("Tab", { shiftKey: true });
    expect(document.activeElement).toBe(byId("c"));

    byId("window").remove();
    close();
    expect(document.activeElement).toBe(byId("opener"));
    expect(isWindowOpen()).toBe(false);
  });

  it("isn't taken back from something else", () => {
    const close = open();
    byId("behind").focus();
    close();
    expect(document.activeElement).toBe(byId("behind"));
  });

  it("isn't given to something that is gone", () => {
    document.body.innerHTML = `<button id="opener"></button>`;
    byId("opener").focus();
    const giveBack = rememberFocus(null);
    byId("opener").remove();
    giveBack();
    expect(document.activeElement).toBe(document.body);
  });
});

it("leaves the browser its own keys", () => {
  expect(isBrowserShortcut(new KeyboardEvent("keydown", { key: "p", metaKey: true }))).toBe(true);
  expect(isBrowserShortcut(new KeyboardEvent("keydown", { key: "p", ctrlKey: true }))).toBe(true);
  expect(isBrowserShortcut(new KeyboardEvent("keydown", { key: "?", shiftKey: true }))).toBe(false);
});
