"use client";

import type { ReactNode } from "react";
import { useHomeController } from "../hooks/useHomeController";
import { getAudioUrl } from "../lib/utils";
import {
  ThemeProvider,
  AudioProvider,
  BookmarkProvider,
  QuranDataProvider,
  UIStateProvider,
  PreferencesProvider,
  ActionsProvider
} from "../contexts";
import ErrorBoundary from "./ErrorBoundary";

type HomeProvidersProps = {
  children: ReactNode;
};

export default function HomeProviders({ children }: HomeProvidersProps) {
  const { data, audio, bookmarks, preferences, ui, actions } = useHomeController();

  const audioSrc = audio.nowPlaying
    ? getAudioUrl(audio.selectedReciter.baseUrl, audio.nowPlaying.surah, audio.nowPlaying.ayah)
    : null;

  // Fetch the next ayah while this one plays, so there is no gap between them.
  const nextAudioSrc = audio.nowPlaying && audio.isAutoPlaying && audio.readerRepeat?.mode == null
    ? getAudioUrl(audio.selectedReciter.baseUrl, audio.nowPlaying.surah, audio.nowPlaying.ayah + 1)
    : null;

  const pageNumbers = (data.surahData?.ayahs || [])
    .map((ayah) => Number(ayah?.pageNumber))
    .filter((page) => Number.isFinite(page) && page > 0);
  const surahPageStart = pageNumbers.length ? Math.min(...pageNumbers) : null;
  const surahPageEnd = pageNumbers.length ? Math.max(...pageNumbers) : null;
  const nowPlayingPage = (() => {
    if (!audio.nowPlaying) return null;
    const ayah = (data.surahData?.ayahs || []).find((item) => item.number === audio.nowPlaying?.ayah);
    const page = Number(ayah?.pageNumber);
    return Number.isFinite(page) && page > 0 ? page : null;
  })();

  return (
    <ErrorBoundary>
      <ThemeProvider theme={preferences.theme} isLightTheme={preferences.isLightTheme} setTheme={preferences.setTheme}>
        <QuranDataProvider {...data}>
          <PreferencesProvider {...preferences}>
            <UIStateProvider {...ui}>
              <ActionsProvider {...actions}>
                <BookmarkProvider
                  bookmarks={bookmarks.bookmarks}
                  notes={bookmarks.notes}
                  toggleBookmark={bookmarks.toggleBookmark}
                  sortedBookmarks={bookmarks.sortedBookmarks}
                  sortedNotes={bookmarks.sortedNotes}
                  noteTarget={bookmarks.noteTarget}
                  noteDraft={bookmarks.noteDraft}
                  setNoteDraft={bookmarks.setNoteDraft}
                  openNote={bookmarks.openNote}
                  saveNote={bookmarks.saveNote}
                  closeNote={bookmarks.closeNote}
                  discardNote={bookmarks.discardNote}
                >
                  <AudioProvider
                    nowPlaying={audio.nowPlaying}
                    isAutoPlaying={audio.isAutoPlaying}
                    isAudioPaused={audio.isAudioPaused}
                    activeWordPosition={audio.activeWordPosition}
                    readerRepeat={audio.readerRepeat}
                    audioSrc={audioSrc}
                    nextAudioSrc={nextAudioSrc}
                    playbackFailed={audio.playbackFailed}
                    reciterLabel={audio.selectedReciter.label}
                    reciterBaseUrl={audio.selectedReciter.baseUrl}
                    nowPlayingLabel={audio.nowPlayingLabel}
                    nowPlayingPage={nowPlayingPage}
                    surahPageStart={surahPageStart}
                    surahPageEnd={surahPageEnd}
                    reciterId={audio.reciterId}
                    setReciterId={audio.setReciterId}
                    selectedReciter={audio.selectedReciter}
                    playbackRate={audio.playbackRate}
                    setPlaybackRate={audio.setPlaybackRate}
                    setActiveWordPosition={audio.setActiveWordPosition}
                    handlePlaySurah={audio.handlePlaySurah}
                    handleStopAutoPlay={audio.handleStopAutoPlay}
                    handleAudioEnded={audio.handleAudioEnded}
                    handlePlaybackFailed={audio.handlePlaybackFailed}
                    handlePlayAyah={audio.handlePlayAyah}
                    handleToggleAyah={audio.handleToggleAyah}
                    handleCycleReaderRepeat={audio.handleCycleReaderRepeat}
                    handleSetReaderRepeat={audio.handleSetReaderRepeat}
                  >
                    {children}
                  </AudioProvider>
                </BookmarkProvider>
              </ActionsProvider>
            </UIStateProvider>
          </PreferencesProvider>
        </QuranDataProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
