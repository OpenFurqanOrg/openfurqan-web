import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchQuranScope } from "../lib/fetchQuranScope";
import { useSurahDetails } from "./useQuranData";

vi.mock("../lib/fetchQuranScope", () => ({ fetchQuranScope: vi.fn() }));

const TRANSLATIONS = ["en-arberry"];
const answers: Record<string, () => Promise<unknown>> = {};
const ayahs = (text: string) => ({ ayahs: [{ number: 1, arabic: text }] });

describe("useSurahDetails", () => {
  beforeEach(() => {
    vi.mocked(fetchQuranScope).mockImplementation((url) => answers[url.split("?")[0].split("/").pop()!]() as never);
    answers["112"] = async () => ayahs("Al-Ikhlas");
  });

  const open = () => renderHook(({ surah }) => useSurahDetails(surah, TRANSLATIONS), { initialProps: { surah: 112 } });

  it("never shows one surah's ayahs under another's name", async () => {
    const { result, rerender } = open();
    await waitFor(() => expect(result.current.surahData).toEqual(ayahs("Al-Ikhlas")));

    let fail = () => {};
    answers["78"] = () => new Promise((_, reject) => { fail = () => reject(new TypeError("Failed to fetch")); });
    rerender({ surah: 78 });
    expect(result.current).toMatchObject({ surahData: null, loading: true, error: null });

    await act(async () => fail());
    expect(result.current).toMatchObject({
      surahData: null,
      loading: false,
      error: "Check your connection and try again."
    });

    answers["78"] = async () => ayahs("An-Naba");
    act(() => result.current.refetch());
    expect(result.current).toMatchObject({ loading: true, error: null });
    await waitFor(() => expect(result.current.surahData).toEqual(ayahs("An-Naba")));
    expect(result.current.loading).toBe(false);
  });

  it("keeps a surah on screen when loading it again fails", async () => {
    const { result } = open();
    await waitFor(() => expect(result.current.surahData).not.toBeNull());
    answers["112"] = async () => { throw new Error("Unable to load surah."); };
    await act(async () => result.current.refetch());
    expect(result.current).toMatchObject({ surahData: ayahs("Al-Ikhlas"), error: "Unable to load surah." });
  });
});
