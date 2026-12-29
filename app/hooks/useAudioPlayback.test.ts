import { act, renderHook } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MemorizeConfig } from "../lib/types";
import { useAudioPlayback } from "./useAudioPlayback";

const INITIAL_MEMORIZE_CONFIG: MemorizeConfig = {
  active: false,
  startAyah: 1,
  endAyah: 1,
  loops: 0,
  remaining: 0
};

const useRepeatHarness = () => {
  const [memorizeConfig, setMemorizeConfig] = useState(INITIAL_MEMORIZE_CONFIG);
  const playback = useAudioPlayback({
    selectedSurah: { number: 1, numberOfAyahs: 7 },
    memorizeConfig,
    setMemorizeConfig,
    setFocusedAyahKey: vi.fn(),
    setPendingScroll: vi.fn()
  });

  return { memorizeConfig, playback };
};

describe("useAudioPlayback Reader repeat", () => {
  it("plays the current ayah and two additional repeats in 2x mode", () => {
    const { result } = renderHook(useRepeatHarness);

    act(() => {
      result.current.playback.handleSetReaderRepeat(1, 2, 2);
    });

    expect(result.current.memorizeConfig).toMatchObject({
      active: true,
      startAyah: 2,
      endAyah: 2,
      loops: 3,
      remaining: 3
    });
    expect(result.current.playback.nowPlaying).toEqual({ surah: 1, ayah: 2 });

    act(() => result.current.playback.handleAudioEnded());
    expect(result.current.memorizeConfig.remaining).toBe(2);
    expect(result.current.playback.nowPlaying).toEqual({ surah: 1, ayah: 2 });

    act(() => result.current.playback.handleAudioEnded());
    expect(result.current.memorizeConfig.remaining).toBe(1);
    expect(result.current.playback.nowPlaying).toEqual({ surah: 1, ayah: 2 });

    act(() => result.current.playback.handleAudioEnded());
    expect(result.current.memorizeConfig).toMatchObject({ active: false, remaining: 0 });
    expect(result.current.playback.nowPlaying).toBeNull();
    expect(result.current.playback.readerRepeat).toBeNull();
  });
});

describe("useAudioPlayback when a recitation can't load", () => {
  afterEach(() => vi.useRealTimers());

  it("stops, says so for a moment, and is quiet again once something plays", () => {
    vi.useFakeTimers();
    const { result } = renderHook(useRepeatHarness);
    act(() => result.current.playback.handlePlaySurah(1));
    act(() => result.current.playback.handlePlaybackFailed());
    expect(result.current.playback).toMatchObject({ nowPlaying: null, isAutoPlaying: false, playbackFailed: true });
    act(() => { vi.advanceTimersByTime(6000); });
    expect(result.current.playback.playbackFailed).toBe(false);

    act(() => result.current.playback.handlePlaybackFailed());
    act(() => result.current.playback.handlePlaySurah(1));
    expect(result.current.playback).toMatchObject({ playbackFailed: false, isAutoPlaying: true });
  });
});

describe("useAudioPlayback on the page", () => {
  const setPendingScroll = vi.fn();
  const surahs = new Map([
    [1, { number: 1, numberOfAyahs: 7 }],
    [79, { number: 79, numberOfAyahs: 46 }]
  ]);
  const usePlayback = () => {
    const [memorizeConfig, setMemorizeConfig] = useState(INITIAL_MEMORIZE_CONFIG);
    return useAudioPlayback({
      selectedSurah: surahs.get(1)!,
      memorizeConfig,
      setMemorizeConfig,
      setFocusedAyahKey: vi.fn(),
      setPendingScroll,
      surahByNumber: surahs
    });
  };
  const showAyah = (key: string, top: number) => {
    document.body.innerHTML = `<div class="reader-panel"><div data-verse-key="${key}"></div></div>`;
    document.querySelector("[data-verse-key]")!.getBoundingClientRect = () => ({ top, bottom: top + 200 }) as DOMRect;
  };

  afterEach(() => {
    document.body.innerHTML = "";
    setPendingScroll.mockClear();
  });

  it("plays on in the surah being recited, not the one selected in the list", () => {
    const { result } = renderHook(usePlayback);
    act(() => result.current.handleToggleAyah(79, 45));
    act(() => result.current.handleAudioEnded());
    expect(result.current.nowPlaying).toEqual({ surah: 79, ayah: 46 });
    act(() => result.current.handleAudioEnded());
    expect(result.current.nowPlaying).toBeNull();
  });

  it("moves the page only while the ayah that was playing is in view", () => {
    const { result } = renderHook(usePlayback);
    act(() => result.current.handleToggleAyah(79, 3));
    setPendingScroll.mockClear();

    showAyah("79:3", 300);
    act(() => result.current.handleAudioEnded());
    expect(setPendingScroll).toHaveBeenCalledWith(4);
    setPendingScroll.mockClear();

    showAyah("79:4", -4000);
    act(() => result.current.handleAudioEnded());
    expect(result.current.nowPlaying).toEqual({ surah: 79, ayah: 5 });
    expect(setPendingScroll).not.toHaveBeenCalled();
  });
});
