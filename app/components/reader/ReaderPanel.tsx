"use client";

import ReaderTextScaleControls from "./ReaderTextScaleControls";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useActions, useAudio, useBookmarkContext, usePreferences, useQuranData, useUIState } from "../../contexts";
import { ARABIC_FONTS, AUDIO_RECITERS, NO_BISMILLAH_SURAHS } from "../../lib/constants";
import type { Ayah } from "../../lib/types";
import { clamp, normalizeQuranDisplayArabic, verseKey } from "../../lib/utils";
import { AudioPlayer, BackToTop, InlineError, ProgressBar } from "../common";
import { SettingsModal, SharePanel, StudyLexiconModals } from "../laterParts";
import { AyahListSkeleton } from "../skeletons";
import StudyMushafPage from "../study/StudyMushafPage";
import useWordLexicon from "../study/useWordLexicon";
import AyahCard from "./AyahCard";
import BismillahBanner from "./BismillahBanner";
import ReaderPager from "./ReaderPager";

/** Leaves a window out until it is first opened. After that it stays, so that it can close gently. */
function OnceOpened({ isOpen, children }: { isOpen: boolean; children: ReactNode }) {
  const [wasOpened, setWasOpened] = useState(isOpen);
  if (isOpen && !wasOpened) setWasOpened(true);
  return isOpen || wasOpened ? children : null;
}

export default function ReaderPanel() {
  // Consume from contexts
  const {
    selectedSurah,
    surahData,
    wordByAyah,
    wordLoading,
    loadingSurahData,
    surahDataError: error,
    readerScopeAyahs,
    readerScopeLoading,
    readerScopeError,
    readerScopeMeta,
    readerScopeLayout,
    surahByNumber
  } = useQuranData();
  const {
    showMobileSettings,
    setShowMobileSettings,
    settingsTab,
    setSettingsTab,
    focusedAyahKey,
    setFocusedAyahKey,
    readerScopeMode
  } = useUIState();
  const {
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
    memorizeConfig,
    fontScale,
    setFontScale,
    prayerSettings,
    setPrayerSettings,
    nextPrayerPreview,
    hasPrayerLocation
  } = usePreferences();
  const {
    nowPlaying,
    isAutoPlaying,
    isAudioPaused,
    activeWordPosition,
    readerRepeat,
    audioSrc,
    nextAudioSrc,
    reciterLabel,
    reciterBaseUrl,
    nowPlayingLabel,
    nowPlayingPage,
    reciterId,
    surahPageStart,
    surahPageEnd,
    setReciterId,
    setActiveWordPosition,
    handlePlaySurah: onPlaySurah,
    handleStopAutoPlay: onStopAutoPlay,
    handleAudioEnded: onAudioEnded,
    handlePlaybackFailed: onPlaybackFailed,
    handlePlayAyah: onPlay,
    handleToggleAyah: onTogglePlay,
    handleCycleReaderRepeat: onCycleReaderRepeat,
    handleSetReaderRepeat: onSetReaderRepeat
  } = useAudio();
  const { bookmarks, notes, toggleBookmark: onToggleBookmark, openNote: onOpenNote } = useBookmarkContext();
  const {
    jumpToAyah,
    handleSelectPage,
    retryData: onRetry,
    handleCompare: onCompare,
    copyAyahLink: onCopyLink
  } = useActions();
  const {
    wordAudioRef,
    selectedWordDetails,
    isLaneModalOpen,
    isRootDetailsModalOpen,
    rootLexicon,
    rootLexiconLoading,
    rootLexiconError,
    handleWordAudio,
    handleWordSelect,
    closeWordDetails,
    openLaneLexicon,
    closeLaneModal,
    openRootDetails,
    closeRootDetailsModal,
    selectedRoot,
    selectedRootArabic,
    rootMeaningSummary,
    laneActionLabel
  } = useWordLexicon({
    selectedSurahNumber: selectedSurah?.number || 0,
    wordByAyah,
    wordLoading
  });
  const formatArabic = (text?: string) => normalizeQuranDisplayArabic(text ?? "");
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);

  const isScopeMode = readerScopeMode !== "surah";
  const hasMushafLayout = readerScopeMode === "page" && Boolean(readerScopeLayout?.lines?.length);
  const shouldUseReaderWords =
    showWordByWord ||
    showRootDetails ||
    Boolean(nowPlaying && selectedSurah?.number === nowPlaying.surah);

  // -- Share Panel State --
  const [shareAyah, setShareAyah] = useState<{ ayah: Ayah; surahNumber: number } | null>(null);

  const handleShare = (ayah: Ayah, surahNum: number) => {
    setShareAyah({ ayah, surahNumber: surahNum });
  };

  // -- Deferred Rendering State --
  const [visibleCount, setVisibleCount] = useState(15);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mediaQuery = window.matchMedia("(max-width: 767px)");
    const handleChange = () => setIsMobileViewport(mediaQuery.matches);
    handleChange();
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  const activeLoading = isScopeMode ? readerScopeLoading : loadingSurahData;
  const activeError = isScopeMode ? readerScopeError : error;
  const surahAyahs = surahData?.ayahs ?? [];
  const activeAyahCount = isScopeMode ? readerScopeAyahs.length : surahAyahs.length;

  // Reset visible count when surah/scope changes or filter updates.
  // Mobile starts with a chunk; desktop renders all.
  useEffect(() => {
    let targetCount = isMobileViewport ? 24 : activeAyahCount;

    // Deep link support: Ensure focused ayah is visible immediately
    if (focusedAyahKey) {
      const parts = focusedAyahKey.split(":");
      if (parts.length === 2) {
        const ayahNum = parseInt(parts[1] ?? "", 10);
        if (!isNaN(ayahNum)) {
          targetCount = Math.max(targetCount, ayahNum + 8);
        }
      }
    }

    setVisibleCount(Math.min(activeAyahCount, targetCount));
  }, [selectedSurah?.number, activeAyahCount, focusedAyahKey, isMobileViewport, readerScopeMode, readerScopeMeta?.id]);

  const isMobileSettingsOpen = showMobileSettings;
  const openMobileSettings = setShowMobileSettings;
  const currentAyahNumber = useMemo(() => {
    if (isScopeMode) {
      if (!readerScopeAyahs.length) return 0;
      if (focusedAyahKey) {
        const idx = readerScopeAyahs.findIndex((a) => a.verseKey === focusedAyahKey);
        if (idx >= 0) return idx + 1;
      }
      return 1;
    }

    if (!selectedSurah || !surahAyahs.length) return 0;

    if (focusedAyahKey) {
      const parts = String(focusedAyahKey).split(":");
      const ayah = Number(parts[1]);
      if (Number.isFinite(ayah) && ayah > 0) {
        return ayah;
      }
    }

    if (nowPlaying?.surah === selectedSurah.number && Number.isFinite(nowPlaying?.ayah)) {
      return nowPlaying.ayah;
    }

    return 1;
  }, [readerScopeAyahs, surahAyahs.length, focusedAyahKey, isScopeMode, nowPlaying, selectedSurah]);

  useEffect(() => {
    if (!isMobileViewport) return;
    if (!activeAyahCount) return;
    const minimumVisible = Math.min(activeAyahCount, Math.max(visibleCount, currentAyahNumber + 10));
    if (minimumVisible !== visibleCount) {
      setVisibleCount(minimumVisible);
    }
  }, [currentAyahNumber, activeAyahCount, isMobileViewport, visibleCount]);

  useEffect(() => {
    if (!isMobileViewport) return;
    if (visibleCount >= activeAyahCount) return;
    const sentinel = loadMoreSentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting) return;
        setVisibleCount((prev) => Math.min(activeAyahCount, prev + 28));
      },
      {
        root: null,
        rootMargin: "240px 0px",
        threshold: 0.01
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [activeAyahCount, isMobileViewport, visibleCount]);

  // The page arrives with the first surah's heading, which is where a first visit opens.
  // theme-init.js hides it where something else will take its place.
  const headingSurah = selectedSurah ?? surahByNumber.get(1);

  // Header content based on scope mode
  const headerContent = isScopeMode ? (
    <div>
      <h2>{readerScopeMeta?.label || (readerScopeMode === "juz" ? "Juz" : "Page")}</h2>
      {readerScopeMeta && (
        <p className="meta">
          {readerScopeMeta.versesCount} ayahs · {readerScopeMeta.firstVerseKey}
          {readerScopeMeta.lastVerseKey ? ` - ${readerScopeMeta.lastVerseKey}` : ""}
        </p>
      )}
    </div>
  ) : (
    <div className={selectedSurah ? undefined : "reader-heading-first"}>
      <h2>
        {headingSurah ? (
          <>
            <span className="surah-title-english">{headingSurah.englishName}</span>
            <span className="surah-title-arabic" lang="ar" dir="rtl">
              ({headingSurah.name})
            </span>
          </>
        ) : (
          "Choose a Surah"
        )}
      </h2>
      {headingSurah && (
        <p className="meta">
          {headingSurah.englishNameTranslation} -{" " + headingSurah.numberOfAyahs} ayahs -{" " +
            headingSurah.revelationType}
        </p>
      )}
    </div>
  );

  return (
    <section className="panel reader-panel">
      <div className="panel-header">
        {headerContent}
      </div>

      {/* Quick Controls Row - surah mode only */}
      {!isScopeMode && selectedSurah && (
        <div className="quick-controls-row">
          <ReaderTextScaleControls />
          {isAutoPlaying ? (
            <button className="action-btn stop-btn" onClick={onStopAutoPlay}>
              ◼ Stop
            </button>
          ) : (
            <button className="action-btn play-btn" onClick={() => onPlaySurah(1)}>
              ▶ Play Surah
            </button>
          )}
        </div>
      )}
      {isScopeMode && readerScopeAyahs.length > 0 && (
        <div className={`quick-controls-row${hasMushafLayout ? " is-mushaf" : ""}`}>
          <ReaderTextScaleControls arabicOnly={hasMushafLayout} />
        </div>
      )}
      <OnceOpened isOpen={isMobileSettingsOpen}>
        <SettingsModal
          isOpen={isMobileSettingsOpen}
          onClose={() => openMobileSettings(false)}
          initialTab={settingsTab}
          onTabChange={setSettingsTab}
          selectedTranslations={selectedTranslations}
          setSelectedTranslations={setSelectedTranslations}
          showWordByWord={showWordByWord}
          setShowWordByWord={setShowWordByWord}
          showRootDetails={showRootDetails}
          setShowRootDetails={setShowRootDetails}
          showTransliteration={showTransliteration}
          setShowTransliteration={setShowTransliteration}
          fontScale={fontScale}
          setFontScale={setFontScale}
          reciters={AUDIO_RECITERS}
          reciterId={reciterId}
          setReciterId={setReciterId}
          arabicFonts={ARABIC_FONTS}
          arabicFontId={arabicFontId}
          setArabicFontId={setArabicFontId}
          prayerSettings={prayerSettings}
          setPrayerSettings={setPrayerSettings}
          nextPrayerPreview={nextPrayerPreview}
          hasPrayerLocation={hasPrayerLocation}
          clamp={clamp}
        />
      </OnceOpened>

      <OnceOpened isOpen={Boolean(selectedWordDetails) || isLaneModalOpen || isRootDetailsModalOpen}>
        <StudyLexiconModals
          selectedWordDetails={selectedWordDetails}
          isLaneModalOpen={isLaneModalOpen}
          isRootDetailsModalOpen={isRootDetailsModalOpen}
          selectedRoot={selectedRoot}
          selectedRootArabic={selectedRootArabic}
          rootMeaningSummary={rootMeaningSummary}
          laneActionLabel={laneActionLabel}
          rootLexiconError={rootLexiconError}
          rootLexiconLoading={rootLexiconLoading}
          rootLexicon={rootLexicon}
          onCloseWordDetails={closeWordDetails}
          onCloseLaneModal={closeLaneModal}
          onCloseRootDetailsModal={closeRootDetailsModal}
          onOpenLaneLexicon={openLaneLexicon}
          onOpenRootDetails={openRootDetails}
          onPlayWordAudio={handleWordAudio}
          onJumpToAyah={(surah, ayah) => {
            closeWordDetails();
            jumpToAyah(surah, ayah);
          }}
        />
      </OnceOpened>
      <audio ref={wordAudioRef} hidden />

      <AudioPlayer
        reciterId={reciterId}
        reciterLabel={reciterLabel}
        reciterBaseUrl={reciterBaseUrl}
        nowPlayingLabel={nowPlayingLabel}
        audioSrc={audioSrc}
        nextAudioSrc={nextAudioSrc}
        isAutoPlaying={isAutoPlaying}
        isAudioPaused={isAudioPaused}
        onPlaySurah={onPlaySurah}
        onStopAutoPlay={onStopAutoPlay}
        onAudioEnded={onAudioEnded}
        onPlaybackFailed={onPlaybackFailed}
        selectedSurah={selectedSurah}
        nowPlaying={nowPlaying}
        nowPlayingPage={nowPlayingPage}
        surahPageStart={surahPageStart}
        surahPageEnd={surahPageEnd}
        showPlayerBar={false}
        onWordTimingChange={setActiveWordPosition}
        memorizeActive={Boolean(memorizeConfig?.active)}
        memorizeStartAyah={memorizeConfig?.startAyah}
        memorizeEndAyah={memorizeConfig?.endAyah}
        memorizeLoops={memorizeConfig?.loops}
        memorizeRemaining={memorizeConfig?.remaining}
      />

      {activeError && <InlineError title="Reader unavailable" message={activeError} onRetry={onRetry} />}

      {/* Scope mode content (juz / page) */}
      {isScopeMode ? (
        activeLoading ? (
          <AyahListSkeleton count={7} />
        ) : hasMushafLayout && readerScopeLayout ? (
          <>
            <StudyMushafPage
              layout={readerScopeLayout}
              ayahs={readerScopeAyahs}
              focusedAyahKey={focusedAyahKey}
              dimNonFocused={false}
              nowPlaying={nowPlaying}
              isAudioPaused={isAudioPaused}
              hideToolbar
              onFocusAyahKey={setFocusedAyahKey}
              onTogglePlay={onTogglePlay}
              onSelectPage={handleSelectPage}
            />
            <ReaderPager />
            <BackToTop />
          </>
        ) : readerScopeAyahs.length ? (
          <>
            <ProgressBar current={currentAyahNumber} total={readerScopeAyahs.length} />
            <ol className="ayah-list">
              {readerScopeAyahs.slice(0, visibleCount).map((ayah) => {
                const key = ayah.verseKey || verseKey(ayah.surahNumber, ayah.number);
                const isSaved = bookmarks.includes(key);
                const hasNote = Boolean(notes[key]);
                const isFocused = focusedAyahKey === key;
                return (
                  <AyahCard
                    key={key}
                    ayah={ayah}
                    surahNumber={ayah.surahNumber}
                    selectedTranslations={selectedTranslations}
                    isSaved={isSaved}
                    hasNote={hasNote}
                    isFocused={isFocused}
                    nowPlaying={nowPlaying}
                    activeWordPosition={activeWordPosition}
                    isAudioPaused={isAudioPaused}
                    readerRepeat={readerRepeat}
                    showTransliteration={showTransliteration}
                    verseKey={key}
                    onFocus={setFocusedAyahKey}
                    onPlay={onPlay}
                    onTogglePlay={onTogglePlay}
                    onToggleBookmark={onToggleBookmark}
                    onOpenNote={onOpenNote}
                    onCompare={onCompare}
                    onCopyLink={onCopyLink}
                    onShare={handleShare}
                    onCycleRepeat={onCycleReaderRepeat}
                    onSetRepeat={onSetReaderRepeat}
                    formatArabic={formatArabic}
                  />
                );
              })}
            </ol>
            {isMobileViewport && visibleCount < readerScopeAyahs.length ? (
              <div ref={loadMoreSentinelRef} className="ayah-load-sentinel" aria-hidden="true" />
            ) : <ReaderPager />}
            <BackToTop />
          </>
        ) : (
          <p className="status">
            {readerScopeMode === "juz" ? "Select a Juz to begin." : "Select a Page to begin."}
          </p>
        )
      ) : (
        /* Surah mode content (original) */
        <>
          {loadingSurahData ? (
            <AyahListSkeleton count={7} />
          ) : surahData && selectedSurah ? (
            surahAyahs.length ? (
              <>
                {/* Show Bismillah banner before surahs (except Al-Fatihah and At-Tawbah) */}
                {!NO_BISMILLAH_SURAHS.includes(selectedSurah.number) && (
                  <BismillahBanner surahNumber={selectedSurah.number} />
                )}
                <ProgressBar current={currentAyahNumber} total={selectedSurah.numberOfAyahs || 0} />

                <ol className="ayah-list">
                  {surahAyahs.slice(0, visibleCount).map((ayah) => {
                    const key = verseKey(selectedSurah.number, ayah.number);
                    const isSaved = bookmarks.includes(key);
                    const hasNote = Boolean(notes[key]);
                    const isFocused = focusedAyahKey === key;
                    const words = shouldUseReaderWords
                      ? wordByAyah[selectedSurah.number]?.[ayah.number] || []
                      : [];
                    return (
                      <AyahCard
                        key={ayah.number}
                        ayah={ayah}
                        surahNumber={selectedSurah.number}
                        selectedTranslations={selectedTranslations}
                        isSaved={isSaved}
                        hasNote={hasNote}
                        isFocused={isFocused}
                        nowPlaying={nowPlaying}
                        activeWordPosition={activeWordPosition}
                        isAudioPaused={isAudioPaused}
                        readerRepeat={readerRepeat}
                        words={words}
                        showWordByWord={showWordByWord}
                        showTransliteration={showTransliteration}
                        verseKey={key}
                        onFocus={setFocusedAyahKey}
                        onPlay={onPlay}
                        onTogglePlay={onTogglePlay}
                        onToggleBookmark={onToggleBookmark}
                        onOpenNote={onOpenNote}
                        onCompare={onCompare}
                        onCopyLink={onCopyLink}
                        onShare={handleShare}
                        onWordSelect={showRootDetails ? handleWordSelect : undefined}
                        onCycleRepeat={onCycleReaderRepeat}
                        onSetRepeat={onSetReaderRepeat}
                        formatArabic={formatArabic}
                      />
                    );
                  })}
                </ol>
                {isMobileViewport && visibleCount < surahAyahs.length ? (
                  <div ref={loadMoreSentinelRef} className="ayah-load-sentinel" aria-hidden="true" />
                ) : <ReaderPager />}
                <BackToTop />
              </>
            ) : (
              <p className="status">No ayahs found.</p>
            )
          ) : (
            <p className="status">Select a surah to begin.</p>
          )}
        </>
      )}
      <OnceOpened isOpen={Boolean(shareAyah)}>
        <SharePanel
          isOpen={Boolean(shareAyah)}
          onClose={() => setShareAyah(null)}
          ayah={shareAyah?.ayah ?? null}
          surahNumber={shareAyah?.surahNumber ?? 0}
          surahName={
            shareAyah
              ? surahByNumber.get(shareAyah.surahNumber)?.englishName || `Surah ${shareAyah.surahNumber}`
              : ""
          }
          surahNameArabic={
            shareAyah
              ? surahByNumber.get(shareAyah.surahNumber)?.name || ""
              : ""
          }
          selectedTranslation={
            Array.isArray(selectedTranslations) ? selectedTranslations[0] || "en-arberry" : selectedTranslations
          }
        />
      </OnceOpened>
    </section>
  );
}
