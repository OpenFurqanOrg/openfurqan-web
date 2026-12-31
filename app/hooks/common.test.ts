import { renderHook, act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { onSaveFailed } from "../lib/browserStorage";
import { useLocalStorage } from "./common";

describe("useLocalStorage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("returns initial value and persists updates", () => {
    const { result } = renderHook(() => useLocalStorage("test_key", "init"));
    expect(result.current[0]).toBe("init");

    act(() => {
      result.current[1]("next");
    });

    expect(JSON.parse(localStorage.getItem("test_key") ?? "null")).toBe("next");
  });

  it("hydrates from localStorage", () => {
    localStorage.setItem("test_key", JSON.stringify("stored"));
    const { result } = renderHook(() => useLocalStorage("test_key", "init"));
    expect(result.current[0]).toBe("stored");
  });

  describe("shared between tabs", () => {
    const useSaved = () => useLocalStorage<string[]>("saved", [], { shared: true });
    // What another tab does: it writes, and this one hears of it a moment later, or not at all.
    const saveElsewhere = (value: unknown) => localStorage.setItem("saved", JSON.stringify(value));

    it("adds to what another tab saved instead of replacing it", () => {
      const { result } = renderHook(useSaved);
      act(() => result.current[1]((prev) => [...prev, "2:255"]));
      saveElsewhere(["2:255", "18:10"]);
      act(() => result.current[1]((prev) => [...prev, "36:1"]));
      expect(result.current[0]).toEqual(["2:255", "18:10", "36:1"]);
      expect(JSON.parse(localStorage.getItem("saved")!)).toEqual(["2:255", "18:10", "36:1"]);
    });

    it("shows what another tab saved, at once or when the reader comes back to this one", () => {
      const { result } = renderHook(useSaved);
      saveElsewhere(["2:255"]);
      act(() => { window.dispatchEvent(new StorageEvent("storage", { key: "saved" })); });
      expect(result.current[0]).toEqual(["2:255"]);
      saveElsewhere(["2:255", "18:10"]);
      act(() => { document.dispatchEvent(new Event("visibilitychange")); });
      expect(result.current[0]).toEqual(["2:255", "18:10"]);
    });

    it.each([
      ["can't be read", () => localStorage.setItem("saved", "{broken")],
      ["was cleared", () => localStorage.clear()]
    ])("keeps its own copy when what is stored %s", (_, spoil) => {
      const { result } = renderHook(useSaved);
      act(() => result.current[1](["2:255"]));
      spoil();
      act(() => { document.dispatchEvent(new Event("visibilitychange")); });
      act(() => result.current[1]((prev) => [...prev, "18:10"]));
      expect(result.current[0]).toEqual(["2:255", "18:10"]);
      expect(JSON.parse(localStorage.getItem("saved")!)).toEqual(["2:255", "18:10"]);
    });
  });

  it("leaves a tab's own settings alone when another tab changes them", () => {
    const { result } = renderHook(() => useLocalStorage("wide", false));
    localStorage.setItem("wide", "true");
    act(() => { window.dispatchEvent(new StorageEvent("storage", { key: "wide" })); });
    expect(result.current[0]).toBe(false);
    act(() => result.current[1]((prev) => !prev));
    expect(result.current[0]).toBe(true);
  });

  describe("when the browser has no room left", () => {
    const LIMIT = 1000;
    const listener = vi.fn();
    let stopListening: () => void;

    beforeEach(() => {
      const stored = new Map<string, string>();
      vi.stubGlobal("localStorage", {
        get length() { return stored.size; },
        key: (index: number) => [...stored.keys()][index] ?? null,
        getItem: (key: string) => stored.get(key) ?? null,
        removeItem: (key: string) => { stored.delete(key); },
        setItem: (key: string, value: string) => {
          const others = [...stored].reduce((sum, [name, text]) => sum + (name === key ? 0 : text.length), 0);
          if (others + value.length > LIMIT) {
            throw Object.assign(new Error("full"), { name: "QuotaExceededError" });
          }
          stored.set(key, value);
        }
      });
      listener.mockClear();
      stopListening = onSaveFailed(listener);
    });
    afterEach(() => {
      stopListening();
      vi.unstubAllGlobals();
    });

    it("clears old copies of surahs to save a note", () => {
      localStorage.setItem("quran_api_cache:/api/surah/2", "ا".repeat(LIMIT - 10));
      const { result } = renderHook(() => useLocalStorage("quran_note_draft", ""));
      act(() => result.current[1]("A note longer than the room that was left"));
      expect(JSON.parse(localStorage.getItem("quran_note_draft")!)).toBe("A note longer than the room that was left");
      expect(listener).not.toHaveBeenCalled();
    });

    it("still takes the text, says it isn't saved, and saves it once there is room", () => {
      localStorage.setItem("quran_notes", "x".repeat(LIMIT - 10));
      const { result } = renderHook(() => useLocalStorage("quran_note_draft", "", { shared: true }));
      act(() => result.current[1]("A note longer than the room"));
      expect(result.current[0]).toBe("A note longer than the room");
      expect(listener).toHaveBeenCalledWith("full");
      localStorage.removeItem("quran_notes");
      act(() => result.current[1]((prev) => `${prev} that was left`));
      expect(JSON.parse(localStorage.getItem("quran_note_draft")!)).toBe("A note longer than the room that was left");
    });
  });
});
