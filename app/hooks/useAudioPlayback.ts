"use client";

import { useState, useCallback, useEffect } from "react";
import type { Dispatch, SetStateAction } from "react";
import { isAyahInView } from "../lib/scrollToAyah";
import { verseKey } from "../lib/utils";
import type { Surah, MemorizeConfig, NowPlaying, ReaderRepeatMode, ReaderRepeatState } from "../lib/types";

const NOTICE_MS = 6000;

type SurahSummary = Pick<Surah, "number" | "numberOfAyahs">;

const isSameAyah = (target: NowPlaying | null | undefined, surah: number, ayah: number) => (
  Boolean(target && target.surah === surah && target.ayah === ayah)
);

type UseAudioPlaybackOptions = {
  selectedSurah: SurahSummary | null;
  memorizeConfig: MemorizeConfig;
  setMemorizeConfig: Dispatch<SetStateAction<MemorizeConfig>>;
  setFocusedAyahKey: Dispatch<SetStateAction<string | null>>;
  setPendingScroll: Dispatch<SetStateAction<number | null>>;
  surahByNumber?: Map<number, SurahSummary>;
};

/**
 * Hook for managing audio playback state and controls
 * Extracted from page.js to improve code organization
 */
export function useAudioPlayback({
  selectedSurah,
  memorizeConfig,
  setMemorizeConfig,
  setFocusedAyahKey,
  setPendingScroll,
  surahByNumber
}: UseAudioPlaybackOptions) {
  const [nowPlaying, setNowPlaying] = useState<NowPlaying | null>(null);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [isAudioPaused, setIsAudioPaused] = useState(false);
  const [activeWordPosition, setActiveWordPosition] = useState<number | null>(null);
  const [singleAyahStopAt, setSingleAyahStopAt] = useState<NowPlaying | null>(null);
  const [readerRepeat, setReaderRepeat] = useState<ReaderRepeatState | null>(null);
  const [playbackFailed, setPlaybackFailed] = useState(false);

  useEffect(() => {
    if (!nowPlaying || !isAutoPlaying) {
      setActiveWordPosition(null);
    }
  }, [nowPlaying, isAutoPlaying]);

  const stopMemorize = useCallback(() => {
    setMemorizeConfig((prev) => ({ ...prev, active: false, remaining: 0 }));
  }, [setMemorizeConfig]);

  const clearReaderRepeat = useCallback(() => {
    setReaderRepeat(null);
  }, []);

  const startReaderRepeat = useCallback(
    (surah: number, ayah: number, mode: ReaderRepeatMode | null) => {
      if (!selectedSurah || selectedSurah.number !== surah) return;

      setReaderRepeat({ surah, ayah, mode });
      setFocusedAyahKey(verseKey(surah, ayah));
      setPendingScroll(ayah);

      if (mode === null) {
        setMemorizeConfig((prev) => ({ ...prev, active: false, remaining: 0 }));
        setSingleAyahStopAt({ surah, ayah });
        return;
      }

      const loops = mode === 0 ? 0 : mode + 1;
      setSingleAyahStopAt(null);
      setMemorizeConfig({
        active: true,
        startAyah: ayah,
        endAyah: ayah,
        loops,
        remaining: loops
      });
      setIsAutoPlaying(true);
      setIsAudioPaused(false);
      setNowPlaying({ surah, ayah });
    },
    [selectedSurah, setMemorizeConfig, setFocusedAyahKey, setPendingScroll]
  );

  const handleCycleReaderRepeat = useCallback(
    (surah: number, ayah: number) => {
      const currentMode = isSameAyah(readerRepeat, surah, ayah) ? readerRepeat?.mode ?? null : null;
      const nextMode: ReaderRepeatMode | null =
        currentMode === null ? 1 : currentMode === 1 ? 2 : currentMode === 2 ? 3 : currentMode === 3 ? 0 : null;
      startReaderRepeat(surah, ayah, nextMode);
    },
    [readerRepeat, startReaderRepeat]
  );

  const handleSetReaderRepeat = useCallback(
    (surah: number, ayah: number, mode: ReaderRepeatMode | null) => {
      startReaderRepeat(surah, ayah, mode);
    },
    [startReaderRepeat]
  );

  const handlePlaySurah = useCallback(
    (startFromAyah = 1) => {
      if (!selectedSurah) return;
      stopMemorize();
      clearReaderRepeat();
      setSingleAyahStopAt(null);
      const start =
        Number.isFinite(Number(startFromAyah)) && Number(startFromAyah) >= 1
          ? Number(startFromAyah)
          : 1;
      setIsAutoPlaying(true);
      setNowPlaying({ surah: selectedSurah.number, ayah: start });
      setIsAudioPaused(false);
      setFocusedAyahKey(verseKey(selectedSurah.number, start));
      setPendingScroll(start);
    },
    [selectedSurah, stopMemorize, clearReaderRepeat, setFocusedAyahKey, setPendingScroll]
  );

  const handleStopAutoPlay = useCallback(() => {
    stopMemorize();
    clearReaderRepeat();
    setSingleAyahStopAt(null);
    setIsAutoPlaying(false);
    setNowPlaying(null);
    setIsAudioPaused(false);
  }, [stopMemorize, clearReaderRepeat]);

  const handlePlaybackFailed = useCallback(() => {
    handleStopAutoPlay();
    setPlaybackFailed(true);
  }, [handleStopAutoPlay]);

  // The message goes away by itself, or as soon as something plays. In the background it waits to be seen.
  useEffect(() => {
    if (!playbackFailed) return;
    if (nowPlaying) {
      setPlaybackFailed(false);
      return;
    }
    let timer: number | undefined;
    const startTimer = () => {
      if (document.visibilityState !== "visible" || timer) return;
      timer = window.setTimeout(() => setPlaybackFailed(false), NOTICE_MS);
    };
    startTimer();
    document.addEventListener("visibilitychange", startTimer);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", startTimer);
    };
  }, [nowPlaying, playbackFailed]);

  const handleAudioEnded = useCallback(() => {
    // The page moves on with the recitation until the reader scrolls away from it.
    const followTo = (surah: number, ayah: number) => {
      if (document.visibilityState !== "visible") return;
      setFocusedAyahKey(verseKey(surah, ayah));
      if (nowPlaying && isAyahInView(verseKey(nowPlaying.surah, nowPlaying.ayah))) setPendingScroll(ayah);
    };

    // Handle memorization mode
    if (memorizeConfig.active && selectedSurah && nowPlaying) {
      const nextAyah = nowPlaying.ayah + 1;
      if (nextAyah <= memorizeConfig.endAyah) {
        setNowPlaying({ surah: selectedSurah.number, ayah: nextAyah });
        followTo(selectedSurah.number, nextAyah);
        return;
      }

      // Reached end of memorize range
      if (memorizeConfig.loops === 0) {
        // Infinite loop
        setNowPlaying({ surah: selectedSurah.number, ayah: memorizeConfig.startAyah });
        followTo(selectedSurah.number, memorizeConfig.startAyah);
        return;
      }

      if (memorizeConfig.remaining > 1) {
        setMemorizeConfig((prev) => ({ ...prev, remaining: prev.remaining - 1 }));
        setNowPlaying({ surah: selectedSurah.number, ayah: memorizeConfig.startAyah });
        followTo(selectedSurah.number, memorizeConfig.startAyah);
        return;
      }

      // Done looping
      setMemorizeConfig((prev) => ({ ...prev, active: false, remaining: 0 }));
      if (readerRepeat && nowPlaying && isSameAyah(readerRepeat, nowPlaying.surah, nowPlaying.ayah)) {
        clearReaderRepeat();
      }
      setIsAutoPlaying(false);
      setNowPlaying(null);
      setIsAudioPaused(false);
      return;
    }

    if (
      singleAyahStopAt
      && nowPlaying
      && singleAyahStopAt.surah === nowPlaying.surah
      && singleAyahStopAt.ayah === nowPlaying.ayah
    ) {
      setSingleAyahStopAt(null);
      clearReaderRepeat();
      setIsAutoPlaying(false);
      setNowPlaying(null);
      setIsAudioPaused(false);
      return;
    }

    // Handle regular auto-play
    if (!isAutoPlaying || !nowPlaying || !selectedSurah) {
      if (nowPlaying && isSameAyah(readerRepeat, nowPlaying.surah, nowPlaying.ayah)) {
        clearReaderRepeat();
      }
      setIsAudioPaused(false);
      setNowPlaying(null);
      return;
    }

    // In a juz, the surah playing isn't always the one selected in the list.
    const playingSurah = surahByNumber?.get(nowPlaying.surah) ?? selectedSurah;
    const nextAyah = nowPlaying.ayah + 1;
    if (isSameAyah(readerRepeat, nowPlaying.surah, nowPlaying.ayah)) {
      clearReaderRepeat();
    }
    if (nextAyah <= playingSurah.numberOfAyahs) {
      setNowPlaying({ surah: playingSurah.number, ayah: nextAyah });
      followTo(playingSurah.number, nextAyah);
    } else {
      // Surah finished
      setIsAutoPlaying(false);
      setNowPlaying(null);
      setIsAudioPaused(false);
    }
  }, [
    memorizeConfig,
    selectedSurah,
    nowPlaying,
    singleAyahStopAt,
    readerRepeat,
    isAutoPlaying,
    setMemorizeConfig,
    clearReaderRepeat,
    setFocusedAyahKey,
    setPendingScroll,
    surahByNumber
  ]);

  const handlePlayAyah = useCallback(
    (surah: number, ayah: number) => {
      stopMemorize();
      clearReaderRepeat();
      setSingleAyahStopAt({ surah, ayah });
      setIsAutoPlaying(true);
      setIsAudioPaused(false);
      setNowPlaying({ surah, ayah });
      setFocusedAyahKey(verseKey(surah, ayah));
      setPendingScroll(ayah);
    },
    [stopMemorize, clearReaderRepeat, setFocusedAyahKey, setPendingScroll]
  );

  const handleToggleAyah = useCallback(
    (surah: number, ayah: number) => {
      if (memorizeConfig.active) {
        stopMemorize();
      }
      setSingleAyahStopAt(null);
      // If same ayah is playing, stop playback
      if (nowPlaying && nowPlaying.surah === surah && nowPlaying.ayah === ayah) {
        clearReaderRepeat();
        setIsAutoPlaying(false);
        setNowPlaying(null);
        setIsAudioPaused(false);
        return;
      }
      // Play new ayah with continuous auto-play from this point
      setReaderRepeat({ surah, ayah, mode: null });
      setIsAutoPlaying(true);
      setIsAudioPaused(false);
      setNowPlaying({ surah, ayah });
      setFocusedAyahKey(verseKey(surah, ayah));
      setPendingScroll(ayah);
    },
    [memorizeConfig.active, nowPlaying, stopMemorize, clearReaderRepeat, setFocusedAyahKey, setPendingScroll]
  );

  return {
    // State
    nowPlaying,
    isAutoPlaying,
    isAudioPaused,
    activeWordPosition,
    readerRepeat,
    playbackFailed,
    // Actions
    handlePlaySurah,
    handleStopAutoPlay,
    handleAudioEnded,
    handlePlaybackFailed,
    handlePlayAyah,
    handleToggleAyah,
    handleCycleReaderRepeat,
    handleSetReaderRepeat,
    setNowPlaying,
    setIsAutoPlaying,
    setIsAudioPaused,
    setActiveWordPosition
  };
}
