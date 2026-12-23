import { beforeEach, describe, expect, it, vi } from "vitest";
import { openReaderStep, openWindowStep, readerStep, replaceUrl } from "./readerHistory";

const setOneColumn = (matches: boolean) => vi.stubGlobal("matchMedia", () => ({ matches }));

describe("reader history", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/?surah=1");
    setOneColumn(true);
  });

  it("adds one step when something is opened from the list, and none after that", () => {
    const steps = window.history.length;
    openReaderStep();
    replaceUrl("/?surah=67");
    openReaderStep();
    replaceUrl("/?surah=68");
    expect(window.history.length).toBe(steps + 1);
    expect(readerStep()).toBe("reader");
    expect(window.location.search).toBe("?surah=68");
  });

  it("adds no step where the list stays beside the reader", () => {
    setOneColumn(false);
    const steps = window.history.length;
    openReaderStep();
    expect(window.history.length).toBe(steps);
    expect(readerStep()).toBeUndefined();
  });
});

describe("windows on phones", () => {
  const rest = () => new Promise((resolve) => setTimeout(resolve, 60));
  const pageMoved = vi.fn();

  beforeEach(() => {
    window.history.pushState(null, "", "/?surah=1");
    setOneColumn(true);
    pageMoved.mockClear();
    window.addEventListener("popstate", pageMoved);
    return () => window.removeEventListener("popstate", pageMoved);
  });

  it("closes only the window on top when going back", async () => {
    const closed: string[] = [];
    const doneSettings = openWindowStep(() => { closed.push("settings"); doneSettings(); });
    await rest();
    const donePicker = openWindowStep(() => { closed.push("picker"); donePicker(); });
    await rest();
    window.history.back();
    await rest();
    expect(closed).toEqual(["picker"]);
    window.history.back();
    await rest();
    expect(closed).toEqual(["picker", "settings"]);
    expect(pageMoved).not.toHaveBeenCalled();
  });

  it("takes its step away when the window is closed on screen, and keeps the newer address", async () => {
    openReaderStep();
    const steps = window.history.length;
    const close = vi.fn();
    const done = openWindowStep(close);
    await rest();
    expect(window.history.length).toBe(steps + 1);
    replaceUrl("/?surah=1&ayah=5");
    done();
    await rest();
    expect(close).not.toHaveBeenCalled();
    expect(pageMoved).not.toHaveBeenCalled();
    expect(readerStep()).toBe("reader");
    expect(window.location.search).toBe("?surah=1&ayah=5");
    window.history.back();
    await rest();
    expect(pageMoved).toHaveBeenCalledTimes(1);
    expect(readerStep()).toBe("list");
  });

  it("uses one step when one window takes another's place", async () => {
    const done = openWindowStep(() => {});
    await rest();
    const steps = window.history.length;
    done();
    const doneNext = openWindowStep(() => {});
    await rest();
    expect(window.history.length).toBe(steps);
    doneNext();
    await rest();
  });

  it("goes back to the list, in one step, from a surah picked in the search", async () => {
    const done = openWindowStep(() => {});
    await rest();
    const steps = window.history.length;
    openReaderStep();
    replaceUrl("/?surah=36");
    done();
    await rest();
    expect(window.history.length).toBe(steps);
    expect(readerStep()).toBe("reader");
    window.history.back();
    await rest();
    expect(readerStep()).toBe("list");
    expect(pageMoved).toHaveBeenCalledTimes(1);
  });
});
