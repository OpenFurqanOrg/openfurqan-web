"use client";

import { useNextPrayer } from "./home/useNextPrayer";

import { useCallback, useEffect, useMemo, useState, type SetStateAction } from "react";
import { SURAH_LIST, SURAH_LIST_BY_NUMBER } from "../data/surahList";
import { QURAN_SCOPE_VERSION, fetchQuranScope } from "../lib/fetchQuranScope";
import { STORAGE_KEYS } from "../lib/constants";
import { loadErrorMessage } from "../lib/loadError";
import { TRANSLATIONS_BY_ID } from "../lib/translations";
import {
	defaultTranslationForLocale,
	LOCALE_COOKIE,
	localeFromPathname,
	localeFromTranslationIds
} from "../lib/locales";
import { openReaderStep } from "../lib/readerHistory";
import { copyToClipboard, verseKey } from "../lib/utils";
import { useLastRead, useLocalStorage, useStudySession } from "./common";
import type {
	Ayah,
	LastRead,
	MemorizeConfig,
	MushafPageLayout,
	Notes,
	NoteTarget,
	ReaderScopeMode,
	ReadingPlan,
	ScopeAyah,
	ScopeMeta,
	SettingsTabId,
	Surah,
	SurahData,
	WordBySurah
} from "./home/types";
import { useHomeEffects } from "./home/useHomeEffects";
import { useHomeFilters } from "./home/useHomeFilters";
import { useHomePlan } from "./home/useHomePlan";
import { useHomePreferences } from "./home/useHomePreferences";
import { useHomeShortcuts } from "./home/useHomeShortcuts";
import { useAudioPlayback } from "./useAudioPlayback";
import { useBookmarks, useNoteEditor } from "./useBookmarks";
import { useMemorization } from "./useMemorization";
import {
	useSurahDetails,
	useWordByWord
} from "./useQuranData";

export function useHomeController() {
  // Data hooks
  const surahs = SURAH_LIST;
  const surahByNumber = SURAH_LIST_BY_NUMBER;
  const [selectedSurah, setSelectedSurah] = useState<Surah | null>(null);


  const [storedTranslations, setStoredTranslations, areTranslationsLoaded] = useLocalStorage(
    STORAGE_KEYS.translations,
    ["en-arberry"]
  );
  const [hasStoredTranslations, setHasStoredTranslations] = useState<boolean | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setHasStoredTranslations(window.localStorage.getItem(STORAGE_KEYS.translations) !== null);
  }, []);

  // First visit on locale-prefixed routes should start with a matching translation.
  useEffect(() => {
    if (!areTranslationsLoaded) return;
    if (hasStoredTranslations !== false) return;
    if (typeof window === "undefined") return;

    const routeLocale = localeFromPathname(window.location.pathname) || "en";
    setStoredTranslations([defaultTranslationForLocale(routeLocale)]);
    setHasStoredTranslations(true);
  }, [areTranslationsLoaded, hasStoredTranslations, setStoredTranslations]);

  const selectedTranslations = useMemo(() => {
    const input = Array.isArray(storedTranslations) ? storedTranslations : ["en-arberry"];
    const unique: string[] = [];
    const seen = new Set<string>();

    for (const id of input) {
      if (typeof id !== "string") continue;
      if (!TRANSLATIONS_BY_ID.has(id)) continue;
      if (seen.has(id)) continue;
      seen.add(id);
      unique.push(id);
    }

    return unique.length ? unique : ["en-arberry"];
  }, [storedTranslations]);

  // Keep localStorage tidy if older/invalid IDs were stored.
  useEffect(() => {
    if (!areTranslationsLoaded) return;
    const stored = Array.isArray(storedTranslations) ? storedTranslations : [];
    if (stored.length === selectedTranslations.length && stored.every((v, i) => v === selectedTranslations[i])) {
      return;
    }
    setStoredTranslations(selectedTranslations);
  }, [areTranslationsLoaded, selectedTranslations, setStoredTranslations, storedTranslations]);

  // Persist preferred locale for root redirects (/, legacy links).
  useEffect(() => {
    if (!areTranslationsLoaded) return;
    if (typeof document === "undefined") return;
    const locale = localeFromTranslationIds(selectedTranslations);
    document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax`;
  }, [areTranslationsLoaded, selectedTranslations]);

  const setSelectedTranslations = setStoredTranslations;
  // Preferences
  const {
    readingPlan,
    setReadingPlan,
    fontScale,
    setFontScale,
    playbackRate,
    setPlaybackRate,
    reciterId,
    setReciterId,
    isReciterReady,
    selectedReciter,
    arabicFontId,
    setArabicFontId,
    showWordByWord,
    setShowWordByWord,
    showRootDetails,
    setShowRootDetails,
    showTransliteration,
    setShowTransliteration,
    showStudyTransliteration,
    setShowStudyTransliteration,
    prayerSettings,
    setPrayerSettings,
    theme,
    isLightTheme,
    setTheme
  } = useHomePreferences();

  const {
    surahData,
    loading: loadingSurahData,
    error: surahDataError,
    refetch: refetchSurahDetails
  } = useSurahDetails(
    selectedSurah?.number,
    selectedTranslations,
    showTransliteration || showStudyTransliteration
  );

  // Bookmarks & Notes
  const { bookmarks, notes, setNotes, toggleBookmark, sortedBookmarks, sortedNotes } = useBookmarks();
  const {
    noteTarget,
    noteDraft,
    setNoteDraft,
    openNote,
    saveNote,
    closeNote,
    discardNote
  } = useNoteEditor(notes as Notes, setNotes);

  // Last read
  const { lastRead, updateLastRead, isLastReadLoaded } = useLastRead();
  const { studySession, updateStudySession } = useStudySession();

  // Memorization state (shared by audio + memorize flows)
  const [memorizeConfig, setMemorizeConfig] = useState<MemorizeConfig>({
    active: false,
    startAyah: 1,
    endAyah: 5,
    loops: 3,
    remaining: 0
  });

  // Focus + audio state (used by audio hook)
  const [focusedAyahKey, setFocusedKey] = useState<string | null>(null);
  // Where reading has got to: the ayah picked or played last, or the one scrolled to since. Undefined
  // until the reader moves on this visit, so that opening the page doesn't lose the last read place.
  const [readingKey, setReadingKey] = useState<string | null | undefined>(undefined);
  const setFocusedAyahKey = useCallback((value: SetStateAction<string | null>) => {
    setFocusedKey(value);
    if (typeof value !== "function") setReadingKey(value);
  }, []);
  const [pendingScroll, setPendingScroll] = useState<number | null>(null);

  // Audio Logic
  const {
    nowPlaying,
    isAutoPlaying,
    isAudioPaused,
    activeWordPosition,
    handlePlaySurah,
    handleStopAutoPlay,
    handleAudioEnded,
    playbackFailed,
    handlePlaybackFailed,
    handlePlayAyah,
    handleToggleAyah,
    readerRepeat,
    handleCycleReaderRepeat,
    handleSetReaderRepeat,
    setNowPlaying,
    setIsAutoPlaying,
    setIsAudioPaused,
    setActiveWordPosition
  } = useAudioPlayback({
    selectedSurah,
    memorizeConfig,
    setMemorizeConfig,
    setFocusedAyahKey,
    setPendingScroll,
    surahByNumber
  });

  // Memorization Logic (depends on audio setters)
  const { startMemorize, stopMemorize } = useMemorization({
    selectedSurah,
    setMemorizeConfig,
    setNowPlaying,
    setIsAutoPlaying,
    setIsAudioPaused,
    setFocusedAyahKey,
    setPendingScroll
  });

  // UI State
  const [selectedAyah, setSelectedAyah] = useState<Ayah | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [readingMode, setReadingMode] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showMobileSettings, setShowMobileSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTabId>("display");
  const { nextPrayerPreview, hasPrayerLocation } = useNextPrayer(prayerSettings);

  // Reader Scope State (juz / page navigation on front reader)
  const [readerScopeMode, setReaderScopeMode, isReaderScopeModeLoaded] = useLocalStorage<ReaderScopeMode>("reader_scope_mode", "surah");
  const [readerJuzNumber, setReaderJuzNumber, isReaderJuzNumberLoaded] = useLocalStorage<number>("reader_juz_number", 1);
  const [readerPageNumber, setReaderPageNumber, isReaderPageNumberLoaded] = useLocalStorage<number>("reader_page_number", 1);
  const isReaderScopeStorageReady = isReaderScopeModeLoaded
    && isReaderJuzNumberLoaded
    && isReaderPageNumberLoaded
    && isLastReadLoaded;
  const [readerScopeAyahs, setReaderScopeAyahs] = useState<ScopeAyah[]>([]);
  const [readerScopeMeta, setReaderScopeMeta] = useState<ScopeMeta | null>(null);
  const [readerScopeLayout, setReaderScopeLayout] = useState<MushafPageLayout | null>(null);
  const [readerScopeLoading, setReaderScopeLoading] = useState(false);
  const [readerScopeError, setReaderScopeError] = useState<string | null>(null);

  // Reader scope data fetching (juz / page)
  const readerScopeValue = readerScopeMode === "page" ? readerPageNumber : readerJuzNumber;
  const translationKey = selectedTranslations.join(",");

  useEffect(() => {
    if (readerScopeMode === "surah") {
      setReaderScopeAyahs([]);
      setReaderScopeMeta(null);
      setReaderScopeLayout(null);
      setReaderScopeLoading(false);
      setReaderScopeError(null);
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams({ v: QURAN_SCOPE_VERSION });
    if (translationKey) {
      params.set("translations", translationKey);
    }

    const url = `/api/${readerScopeMode}/${readerScopeValue}?${params}`;
    const cacheKey = `reader-scope:v${QURAN_SCOPE_VERSION}:${readerScopeMode}:${readerScopeValue}:${translationKey}`;

    setReaderScopeLoading(true);
    setReaderScopeError(null);

    fetchQuranScope<{ scope?: ScopeMeta; ayahs?: ScopeAyah[]; layout?: MushafPageLayout }>(url, {
      ttl: 30 * 60 * 1000,
      retries: 1,
      retryDelay: 300,
      persist: true,
      staleWhileRevalidate: true,
      cacheKey,
      signal: controller.signal,
    })
      .then((payload) => {
        if (controller.signal.aborted) return;
        setReaderScopeAyahs(Array.isArray(payload?.ayahs) ? payload.ayahs : []);
        setReaderScopeMeta(payload?.scope || null);
        setReaderScopeLayout(payload?.layout && payload.layout.lines?.length ? payload.layout : null);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setReaderScopeError(loadErrorMessage(err));
        setReaderScopeAyahs([]);
        setReaderScopeMeta(null);
        setReaderScopeLayout(null);
      })
      .finally(() => {
        if (controller.signal.aborted) return;
        setReaderScopeLoading(false);
      });

    return () => { controller.abort(); };
  }, [readerScopeMode, readerScopeValue, translationKey]);

  // Filters
  const {
    query,
    setQuery,
    surahMatches
  } = useHomeFilters(surahs);

  // Advanced Data Hooks
  const {
    wordByAyah,
    loading: wordLoading,
    error: wordError,
    refetch: refetchWordByWord
  } = useWordByWord(
    selectedSurah?.number,
    showWordByWord || showRootDetails || readingMode || Boolean(nowPlaying && selectedSurah?.number === nowPlaying.surah)
  );
  // Plan Summary
  const { planSummary, formatRangeLabel } = useHomePlan(
    surahs,
    surahByNumber,
    readingPlan as ReadingPlan,
    setReadingPlan
  );

  // Effects
  useHomeEffects({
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
    hasReaderAyahs: readerScopeMode === "surah" ? Boolean(surahData) : readerScopeAyahs.length > 0,
    lastRead,
    updateLastRead,
    updateStudySession,
    reciterId,
    isReciterReady,
    playbackRate,
    fontScale,
    readingMode,
    setReadingMode,
    readerRepeatActive: Boolean(readerRepeat && readerRepeat.mode !== null),
    memorizeConfig,
    setMemorizeConfig,
    setIsAutoPlaying,
    setIsAudioPaused,
    nowPlaying,
    isAutoPlaying
  });

  const nowPlayingLabel = nowPlaying
    ? `${surahByNumber.get(nowPlaying.surah)?.englishName || `Surah ${nowPlaying.surah}`} - Ayah ${nowPlaying.ayah}`
    : "Select an ayah to play.";

  // Actions
  const handleSelectSurah = (surah: Surah) => {
    openReaderStep();
    stopMemorize();
    setSelectedSurah(surah);
    setSelectedAyah(null);
    setIsAutoPlaying(false);
    setNowPlaying(null);
    setIsAudioPaused(false);
    setReaderScopeMode("surah");

    if (typeof window !== "undefined") {
      const isMobileViewport = window.matchMedia("(max-width: 1024px)").matches;
      if (isMobileViewport) {
        // The surah being read opens where it was left. A finished one starts again.
        if (lastRead?.surah === surah.number && lastRead.ayah > 1 && lastRead.ayah < surah.numberOfAyahs) {
          setPendingScroll(lastRead.ayah);
          setFocusedAyahKey(verseKey(surah.number, lastRead.ayah));
          return;
        }
        // Mobile: avoid a second ayah-targeted scroll that conflicts with the panel smooth scroll.
        setPendingScroll(null);
        setFocusedAyahKey(null);
        // No ayah is picked here, so note the surah itself as the place to open at next time.
        updateLastRead(surah.number, 1, surah.englishName);
      } else {
        const firstAyahKey = verseKey(surah.number, 1);
        setPendingScroll(null);
        setFocusedAyahKey(firstAyahKey);
      }
      window.requestAnimationFrame(() => {
        const readerPanel = document.querySelector<HTMLElement>(".reader-panel");
        if (!readerPanel) return;
        readerPanel.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      });
    }
  };

  const scrollReaderIntoView = () => {
    if (typeof window === "undefined") return;
    window.requestAnimationFrame(() => {
      const readerPanel = document.querySelector<HTMLElement>(".reader-panel");
      if (!readerPanel) return;
      readerPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const handleSelectJuz = (juz: number) => {
    openReaderStep();
    stopMemorize();
    setIsAutoPlaying(false);
    setNowPlaying(null);
    setIsAudioPaused(false);
    setPendingScroll(null);
    setFocusedAyahKey(null);
    setReaderJuzNumber(juz);
    setReaderScopeMode("juz");
    scrollReaderIntoView();
  };

  const handleSelectPage = (page: number) => {
    openReaderStep();
    stopMemorize();
    setIsAutoPlaying(false);
    setNowPlaying(null);
    setIsAudioPaused(false);
    setPendingScroll(null);
    setFocusedAyahKey(null);
    setReaderPageNumber(page);
    setReaderScopeMode("page");
    scrollReaderIntoView();
  };

  const jumpToAyah = (surahNumber: number, ayahNumber: number) => {
    const targetSurah = surahByNumber.get(surahNumber);
    if (!targetSurah) return;
    openReaderStep();
    setReaderScopeMode("surah");
    setSelectedSurah(targetSurah as Surah);
    setPendingScroll(ayahNumber);
    setFocusedAyahKey(verseKey(surahNumber, ayahNumber));
  };

  const copyAyahLink = useCallback(async (surahNumber: number, ayahNumber: number) => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.delete("page");
    url.searchParams.delete("juz");
    url.searchParams.set("surah", String(surahNumber));
    url.searchParams.set("ayah", String(ayahNumber));
    url.hash = `ayah-${ayahNumber}`;

    if (await copyToClipboard(url.toString())) {
      const key = verseKey(surahNumber, ayahNumber);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1600);
      return;
    }

    window.prompt("Copy this ayah link:", url.toString());
  }, []);

  const handleCompare = (ayah: Ayah) => {
    const surahNumber = ayah.surahNumber ?? selectedSurah?.number;
    if (!surahNumber) return;
    setSelectedAyah(ayah);
    setFocusedAyahKey(verseKey(surahNumber, ayah.number));
  };

  const retryData = useCallback(() => {
    if (selectedSurah?.number) {
      refetchSurahDetails();
      if (showWordByWord || showRootDetails || readingMode) {
        refetchWordByWord(selectedSurah.number);
      }
    }
  }, [
    refetchSurahDetails,
    refetchWordByWord,
    selectedSurah?.number,
    showWordByWord,
    showRootDetails,
    readingMode
  ]);

  // Keyboard Shortcuts
  useHomeShortcuts({
    setShowShortcuts,
    readingMode,
    setReadingMode,
    setShowWordByWord,
    selectedSurah,
    surahData: surahData as SurahData | null,
    focusedAyahKey,
    readingKey: readingKey ?? focusedAyahKey,
    setPendingScroll,
    setFocusedAyahKey,
    toggleBookmark,
    setNowPlaying
  });

  return {
    data: {
      surahs,
      surahByNumber,
      selectedSurah,
      surahData: surahData as SurahData | null,
      loadingSurahData,
      surahDataError,
      surahMatches,
      wordByAyah: wordByAyah as WordBySurah,
      wordLoading,
      wordError,
      readerScopeAyahs,
      readerScopeLoading,
      readerScopeError,
      readerScopeMeta,
      readerScopeLayout,
    },
    audio: {
      nowPlaying,
      isAutoPlaying,
      isAudioPaused,
      activeWordPosition,
      nowPlayingLabel,
      handlePlaySurah,
      handleStopAutoPlay,
      handleAudioEnded,
      playbackFailed,
      handlePlaybackFailed,
      handlePlayAyah,
      handleToggleAyah,
      readerRepeat,
      handleCycleReaderRepeat,
      handleSetReaderRepeat,
      reciterId,
      setReciterId,
      selectedReciter,
      playbackRate,
      setPlaybackRate,
      setActiveWordPosition
    },
    bookmarks: {
      bookmarks,
      notes,
      toggleBookmark,
      openNote,
      saveNote,
      closeNote,
      discardNote,
      sortedBookmarks,
      sortedNotes,
      noteTarget: noteTarget as NoteTarget,
      noteDraft,
      setNoteDraft
    },
    preferences: {
      readingPlan: readingPlan as ReadingPlan,
      setReadingPlan,
      fontScale,
      setFontScale,
      arabicFontId,
      setArabicFontId,
      selectedTranslations,
      setSelectedTranslations,
      showWordByWord,
      setShowWordByWord,
      showRootDetails,
      setShowRootDetails,
      showTransliteration,
      setShowTransliteration,
      showStudyTransliteration,
      setShowStudyTransliteration,
      prayerSettings,
      setPrayerSettings,
      nextPrayerPreview,
      hasPrayerLocation,
      theme,
      isLightTheme,
      setTheme,
      memorizeConfig,
      setMemorizeConfig,
      startMemorize,
      stopMemorize,
      lastRead: lastRead as LastRead,
      studySession
    },
    ui: {
      query,
      setQuery,
      readingMode,
      setReadingMode,
      showShortcuts,
      setShowShortcuts,
      showMobileSettings,
      setShowMobileSettings,
      settingsTab,
      setSettingsTab,
      selectedAyah,
      setSelectedAyah,
      focusedAyahKey,
      setFocusedAyahKey,
      readingKey,
      copiedKey,
      readerScopeMode,
      setReaderScopeMode,
      readerJuzNumber,
      setReaderJuzNumber,
      readerPageNumber,
      setReaderPageNumber,
    },
    actions: {
      handleSelectSurah,
      handleSelectJuz,
      handleSelectPage,
      jumpToAyah,
      copyAyahLink,
      handleCompare,
      retryData,
      planSummary,
      formatRangeLabel
    }
  };
}
