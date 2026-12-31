"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { readerStep, replaceUrl } from "../../lib/readerHistory";
import { getAyahBeingRead, getAyahElement, isAyahInView, scrollToAyah, STUDY_AREA } from "../../lib/scrollToAyah";
import { parseVerseKey, verseKey } from "../../lib/utils";
import type { StudySession } from "../common";
import type {
  MemorizeConfig,
  NowPlaying,
  ReaderScopeMode,
  Surah
} from "./types";

const MAX_JUZ_NUMBER = 30;
const MAX_MUSHAF_PAGE = 604;

type ReaderUrlState =
  | { mode: "surah"; surah: number; ayah: number | null }
  | { mode: "juz"; value: number; verse: string | null }
  | { mode: "page"; value: number };

const parseIntegerInRange = (value: string | null, min: number, max: number) => {
  if (!value || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= min && parsed <= max ? parsed : null;
};

export function resolveReaderUrlState(
  search: string,
  hash: string,
  surahs: Pick<Surah, "number" | "numberOfAyahs">[]
): ReaderUrlState | null {
  const params = new URLSearchParams(search);
  const requestedSurah = parseIntegerInRange(params.get("surah"), 1, 114);
  const targetSurah = requestedSurah
    ? surahs.find((surah) => surah.number === requestedSurah)
    : null;

  // A valid Surah link is the most specific reader intent and must always
  // override a previously persisted Page or Juz selection.
  if (targetSurah) {
    const queryAyah = parseIntegerInRange(
      params.get("ayah"),
      1,
      targetSurah.numberOfAyahs
    );
    const hashMatch = hash.match(/^#?ayah-(\d+)$/);
    const hashAyah = parseIntegerInRange(
      hashMatch?.[1] || null,
      1,
      targetSurah.numberOfAyahs
    );

    return {
      mode: "surah",
      surah: targetSurah.number,
      ayah: queryAyah ?? hashAyah
    };
  }

  const page = parseIntegerInRange(params.get("page"), 1, MAX_MUSHAF_PAGE);
  if (page) return { mode: "page", value: page };

  const juz = parseIntegerInRange(params.get("juz"), 1, MAX_JUZ_NUMBER);
  if (juz) {
    // A juz spans surahs, so its ayah names both, such as 2:142.
    const [, verseSurah = null, verseAyah = null] = params.get("ayah")?.match(/^(\d+):(\d+)$/) ?? [];
    const surah = surahs.find(({ number }) => number === parseIntegerInRange(verseSurah, 1, 114));
    const ayah = surah && parseIntegerInRange(verseAyah, 1, surah.numberOfAyahs);
    return { mode: "juz", value: juz, verse: surah && ayah ? verseKey(surah.number, ayah) : null };
  }

  return null;
}

export function buildReaderUrl({
  currentUrl,
  readerScopeMode,
  readerJuzNumber,
  readerPageNumber,
  selectedSurahNumber,
  readingKey
}: {
  currentUrl: string;
  readerScopeMode: ReaderScopeMode;
  readerJuzNumber: number;
  readerPageNumber: number;
  selectedSurahNumber: number | null;
  readingKey: string | null;
}) {
  const url = new URL(currentUrl);

  if (readerScopeMode === "page") {
    url.searchParams.set("page", String(readerPageNumber));
    url.searchParams.delete("juz");
    url.searchParams.delete("surah");
    url.searchParams.delete("ayah");
    if (/^#ayah-\d+$/.test(url.hash)) url.hash = "";
    return url;
  }

  if (readerScopeMode === "juz") {
    url.searchParams.set("juz", String(readerJuzNumber));
    url.searchParams.delete("page");
    url.searchParams.delete("surah");
    if (readingKey) url.searchParams.set("ayah", readingKey);
    else url.searchParams.delete("ayah");
    if (/^#ayah-\d+$/.test(url.hash)) url.hash = "";
    return url;
  }

  url.searchParams.delete("page");
  url.searchParams.delete("juz");
  if (selectedSurahNumber) {
    url.searchParams.set("surah", String(selectedSurahNumber));
  }
  // An ayah picked in a juz can be from another surah than the selected one.
  const reading = readingKey ? parseVerseKey(readingKey) : null;
  if (reading && reading.surah === selectedSurahNumber) {
    url.searchParams.set("ayah", String(reading.ayah));
  } else {
    url.searchParams.delete("ayah");
  }
  return url;
}

type UseHomeEffectsParams = {
  surahs: Surah[];
  selectedSurah: Surah | null;
  setSelectedSurah: (surah: Surah | null) => void;
  focusedAyahKey: string | null;
  setFocusedAyahKey: (value: string | null) => void;
  readingKey: string | null | undefined;
  setReadingKey: (value: string | null) => void;
  readerScopeMode: ReaderScopeMode;
  setReaderScopeMode: (value: ReaderScopeMode) => void;
  readerJuzNumber: number;
  setReaderJuzNumber: (value: number) => void;
  readerPageNumber: number;
  setReaderPageNumber: (value: number) => void;
  isReaderScopeStorageReady: boolean;
  pendingScroll: number | null;
  setPendingScroll: (value: number | null) => void;
  hasReaderAyahs: boolean;
  lastRead: { surah: number; ayah: number } | null;
  updateLastRead: (surah: number, ayah: number, surahName: string) => void;
  updateStudySession: (payload: Omit<StudySession, "updatedAt">) => void;
  reciterId: string;
  isReciterReady: boolean;
  playbackRate: number;
  fontScale: { arabic: number; translation: number };
  readingMode: boolean;
  setReadingMode: (value: boolean) => void;
  readerRepeatActive: boolean;
  memorizeConfig: MemorizeConfig;
  setMemorizeConfig: (value: MemorizeConfig | ((prev: MemorizeConfig) => MemorizeConfig)) => void;
  setIsAutoPlaying: (value: boolean) => void;
  setIsAudioPaused: (value: boolean) => void;
  nowPlaying: NowPlaying | null;
  isAutoPlaying: boolean;
};

export const shouldStopStudyMemorization = ({
  readingMode,
  readerRepeatActive,
  memorizeActive
}: {
  readingMode: boolean;
  readerRepeatActive: boolean;
  memorizeActive: boolean;
}) => !readingMode && !readerRepeatActive && memorizeActive;

export function useHomeEffects({
  surahs,
  selectedSurah,
  setSelectedSurah,
  focusedAyahKey,
  setFocusedAyahKey,
  readingKey,
  setReadingKey,
  readerScopeMode,
  setReaderScopeMode,
  readerJuzNumber,
  setReaderJuzNumber,
  readerPageNumber,
  setReaderPageNumber,
  isReaderScopeStorageReady,
  pendingScroll,
  setPendingScroll,
  hasReaderAyahs,
  lastRead,
  updateLastRead,
  updateStudySession,
  reciterId,
  isReciterReady,
  playbackRate,
  fontScale,
  readingMode,
  setReadingMode,
  readerRepeatActive,
  memorizeConfig,
  setMemorizeConfig,
  setIsAutoPlaying,
  setIsAudioPaused,
  nowPlaying,
  isAutoPlaying
}: UseHomeEffectsParams) {
  const studySessionWriteTimerRef = useRef<number | null>(null);
  const lastStudySessionSignatureRef = useRef<string>("");
  const [isReaderUrlInitialized, setIsReaderUrlInitialized] = useState(false);
  const lastReadSurah = lastRead?.surah ?? null;

  // Initial Surah Selection & URL handling
  useEffect(() => {
    if (!isReaderScopeStorageReady || !surahs.length || isReaderUrlInitialized) return;

    if (typeof window !== "undefined") {
      const readerUrlState = resolveReaderUrlState(
        window.location.search,
        window.location.hash,
        surahs
      );

      if (readerUrlState?.mode === "surah") {
        const targetSurah = surahs.find((surah) => surah.number === readerUrlState.surah);
        if (!targetSurah) return;
        setReaderScopeMode("surah");
        setSelectedSurah(targetSurah);
        if (readerUrlState.ayah) {
          setPendingScroll(readerUrlState.ayah);
          setFocusedAyahKey(verseKey(targetSurah.number, readerUrlState.ayah));
        }
        setIsReaderUrlInitialized(true);
        return;
      }

      if (readerUrlState?.mode === "page") {
        setReaderPageNumber(readerUrlState.value);
        setReaderScopeMode("page");
      } else if (readerUrlState?.mode === "juz") {
        setReaderJuzNumber(readerUrlState.value);
        setReaderScopeMode("juz");
        if (readerUrlState.verse) {
          setPendingScroll(parseVerseKey(readerUrlState.verse).ayah);
          setFocusedAyahKey(readerUrlState.verse);
        }
      }
    }
    setSelectedSurah(surahs.find((surah) => surah.number === lastReadSurah) ?? surahs[0] ?? null);
    setIsReaderUrlInitialized(true);
  }, [
    isReaderScopeStorageReady,
    isReaderUrlInitialized,
    surahs,
    lastReadSurah,
    setSelectedSurah,
    setPendingScroll,
    setFocusedAyahKey,
    setReaderScopeMode,
    setReaderJuzNumber,
    setReaderPageNumber
  ]);

  // Keep one unambiguous reader scope in the URL. Replacing the address keeps the
  // current history entry while making refreshes and copied URLs deterministic.
  const syncReaderUrl = useCallback(() => {
    if (typeof window === "undefined" || !isReaderUrlInitialized || !selectedSurah) return;
    const url = buildReaderUrl({
      currentUrl: window.location.href,
      readerScopeMode,
      readerJuzNumber,
      readerPageNumber,
      selectedSurahNumber: selectedSurah.number,
      // A phone's surah list is a place of its own: reloading it shouldn't open the reader.
      readingKey: (readerStep() !== "list" && readingKey) || null
    });
    if (url.toString() !== window.location.href) {
      replaceUrl(url);
    }
  }, [
    selectedSurah,
    readingKey,
    readerScopeMode,
    readerJuzNumber,
    readerPageNumber,
    isReaderUrlInitialized
  ]);

  useEffect(syncReaderUrl, [syncReaderUrl]);

  // Handle browser back/forward navigation
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handlePopState = (event: PopStateEvent) => {
      // Back from the reader to the list. What was open stays open, so the list still shows it.
      if (readerStep(event.state) === "list") {
        setReadingMode(false);
        setPendingScroll(null);
        syncReaderUrl();
        window.scrollTo({ top: 0, behavior: "instant" });
        return;
      }

      const readerUrlState = resolveReaderUrlState(
        window.location.search,
        window.location.hash,
        surahs
      );
      if (!readerUrlState) return;

      if (readerUrlState.mode === "page") {
        setReaderPageNumber(readerUrlState.value);
        setReaderScopeMode("page");
        setPendingScroll(null);
        setFocusedAyahKey(null);
        return;
      }

      if (readerUrlState.mode === "juz") {
        setReaderJuzNumber(readerUrlState.value);
        setReaderScopeMode("juz");
        setPendingScroll(readerUrlState.verse ? parseVerseKey(readerUrlState.verse).ayah : null);
        setFocusedAyahKey(readerUrlState.verse);
        return;
      }

      const targetSurah = surahs.find((s) => s.number === readerUrlState.surah);
      if (!targetSurah) return;
      setReaderScopeMode("surah");
      if (!selectedSurah || selectedSurah.number !== readerUrlState.surah) {
        setSelectedSurah(targetSurah);
      }
      if (readerUrlState.ayah) {
        setPendingScroll(readerUrlState.ayah);
        setFocusedAyahKey(verseKey(readerUrlState.surah, readerUrlState.ayah));
      } else {
        setPendingScroll(null);
        setFocusedAyahKey(null);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [
    surahs,
    selectedSurah,
    setSelectedSurah,
    setPendingScroll,
    setFocusedAyahKey,
    setReaderScopeMode,
    setReaderJuzNumber,
    setReaderPageNumber,
    setReadingMode,
    syncReaderUrl
  ]);

  // Update Last Read. In a juz or on a page, the ayah may be from another surah than the selected one.
  useEffect(() => {
    if (!readingKey) return;
    const { surah, ayah } = parseVerseKey(readingKey);
    const name = surahs.find((item) => item.number === surah)?.englishName;
    if (name) updateLastRead(surah, ayah, name);
  }, [readingKey, surahs, updateLastRead]);

  // Scrolling moves the place too, in the reader and in Study mode.
  const notePlaceRef = useRef(() => {});
  useEffect(() => {
    notePlaceRef.current = () => {
      const key = getAyahBeingRead(focusedAyahKey);
      if (!key || key === readingKey) return;
      if (readingKey === undefined && lastRead) {
        // The page has just opened at the top of the surah: the place moves once reading passes it.
        const { surah, ayah } = parseVerseKey(key);
        if (surah === lastRead.surah && ayah < lastRead.ayah) return;
      }
      setReadingKey(key);
    };
  }, [focusedAyahKey, readingKey, setReadingKey, lastRead]);

  useEffect(() => {
    let timer: number | null = null;
    const notePlace = () => {
      if (timer === null) return;
      window.clearTimeout(timer);
      timer = null;
      notePlaceRef.current();
    };
    const handleScroll = ({ target }: Event) => {
      if (target !== document && !(target instanceof Element && target.matches(STUDY_AREA))) return;
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(notePlace, 400);
    };
    window.addEventListener("scroll", handleScroll, { capture: true, passive: true });
    document.addEventListener("visibilitychange", notePlace);
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      window.removeEventListener("scroll", handleScroll, { capture: true });
      document.removeEventListener("visibilitychange", notePlace);
    };
  }, []);

  // Leaving Study mode, the reader goes to the same ayah. Going back to a phone's list stays there.
  const wasReadingModeRef = useRef(readingMode);
  useEffect(() => {
    const hasLeft = wasReadingModeRef.current && !readingMode;
    wasReadingModeRef.current = readingMode;
    if (!hasLeft || !readingKey || readerStep() === "list") return;
    const { ayah } = parseVerseKey(readingKey);
    if (ayah === 1) return;
    setFocusedAyahKey(readingKey);
    setPendingScroll(ayah);
  }, [readingMode, readingKey, setFocusedAyahKey, setPendingScroll]);

  // Persist richer "continue where left off" session state
  useEffect(() => {
    if (!isReciterReady) return;
    const place = readingKey ? parseVerseKey(readingKey) : nowPlaying;
    const surahName = surahs.find((item) => item.number === place?.surah)?.englishName;
    if (!place || !surahName) return;

    const payload: Omit<StudySession, "updatedAt"> = {
      surah: place.surah,
      ayah: place.ayah,
      surahName,
      reciterId,
      playbackRate,
      fontScale: {
        arabic: Number(fontScale?.arabic) || 1,
        translation: Number(fontScale?.translation) || 1
      }
    };

    const signature = [
      payload.surah,
      payload.ayah,
      payload.surahName,
      payload.reciterId,
      payload.playbackRate.toFixed(2),
      payload.fontScale.arabic.toFixed(2),
      payload.fontScale.translation.toFixed(2)
    ].join("|");

    if (signature === lastStudySessionSignatureRef.current) return;

    if (typeof window === "undefined") {
      updateStudySession(payload);
      lastStudySessionSignatureRef.current = signature;
      return;
    }

    if (studySessionWriteTimerRef.current !== null) {
      window.clearTimeout(studySessionWriteTimerRef.current);
    }

    studySessionWriteTimerRef.current = window.setTimeout(() => {
      updateStudySession(payload);
      lastStudySessionSignatureRef.current = signature;
      studySessionWriteTimerRef.current = null;
    }, 220);

    return () => {
      if (studySessionWriteTimerRef.current !== null) {
        window.clearTimeout(studySessionWriteTimerRef.current);
        studySessionWriteTimerRef.current = null;
      }
    };
  }, [
    surahs,
    readingKey,
    nowPlaying,
    reciterId,
    isReciterReady,
    playbackRate,
    fontScale?.arabic,
    fontScale?.translation,
    updateStudySession
  ]);

  // Stop Study Mode memorization when leaving Study Mode. Reader repeat shares
  // the same loop state, so it must remain active in the normal reader.
  useEffect(() => {
    if (!shouldStopStudyMemorization({
      readingMode,
      readerRepeatActive,
      memorizeActive: memorizeConfig.active
    })) return;
    setMemorizeConfig((prev) => ({ ...prev, active: false, remaining: 0 }));
    setIsAutoPlaying(false);
    setIsAudioPaused(false);
  }, [
    readingMode,
    readerRepeatActive,
    memorizeConfig.active,
    setMemorizeConfig,
    setIsAutoPlaying,
    setIsAudioPaused
  ]);

  // Pending Scroll Logic
  useEffect(() => {
    if (!pendingScroll || !selectedSurah || !hasReaderAyahs) return;

    let isCancelled = false;
    let frameId: number | null = null;
    let attempts = 0;
    const targetAyah = pendingScroll;
    const targetKey = focusedAyahKey && parseVerseKey(focusedAyahKey).ayah === targetAyah
      ? focusedAyahKey
      : verseKey(selectedSurah.number, targetAyah);
    const maxAttempts = 240;

    const scrollWhenReady = () => {
      if (isCancelled) return;
      const target = getAyahElement(targetKey);
      if (target) {
        scrollToAyah(target);
        setFocusedAyahKey(targetKey);
        setPendingScroll(null);
        return;
      }
      attempts += 1;
      if (attempts >= maxAttempts) {
        setPendingScroll(null);
        return;
      }
      frameId = window.requestAnimationFrame(scrollWhenReady);
    };

    const timer = window.setTimeout(scrollWhenReady, 60);

    return () => {
      isCancelled = true;
      window.clearTimeout(timer);
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, [pendingScroll, focusedAyahKey, selectedSurah, hasReaderAyahs, setFocusedAyahKey, setPendingScroll]);

  // Auto-scroll to currently playing ayah during auto-play, until the reader scrolls away from it
  const lastPlayedRef = useRef<NowPlaying | null>(null);
  useEffect(() => {
    const lastPlayed = lastPlayedRef.current;
    lastPlayedRef.current = nowPlaying;
    if (!isAutoPlaying || !nowPlaying) return;
    if (lastPlayed && !isAyahInView(verseKey(lastPlayed.surah, lastPlayed.ayah))) return;

    const timer = setTimeout(() => {
      const target = getAyahElement(verseKey(nowPlaying.surah, nowPlaying.ayah));
      if (target) {
        scrollToAyah(target);
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [nowPlaying, isAutoPlaying]);
}
