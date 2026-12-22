import { beforeEach, describe, expect, it, vi } from "vitest";
import { openReaderStep, readerStep, replaceUrl } from "./readerHistory";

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
