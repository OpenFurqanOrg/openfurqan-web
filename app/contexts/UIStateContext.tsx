"use client";

import { createContext, useContext, useMemo } from "react";
import type { ReactNode } from "react";
import type { Ayah, SetState, SettingsTabId, ReaderScopeMode } from "../lib/types";

type UIStateContextValue = {
  query: string;
  setQuery: SetState<string>;
  readingMode: boolean;
  setReadingMode: SetState<boolean>;
  showShortcuts: boolean;
  setShowShortcuts: SetState<boolean>;
  showMobileSettings: boolean;
  setShowMobileSettings: SetState<boolean>;
  settingsTab: SettingsTabId;
  setSettingsTab: SetState<SettingsTabId>;
  selectedAyah: Ayah | null;
  setSelectedAyah: SetState<Ayah | null>;
  focusedAyahKey: string | null;
  setFocusedAyahKey: SetState<string | null>;
  readingKey: string | null | undefined;
  copiedKey: string | null;
  readerScopeMode: ReaderScopeMode;
  setReaderScopeMode: SetState<ReaderScopeMode>;
  readerJuzNumber: number;
  setReaderJuzNumber: SetState<number>;
  readerPageNumber: number;
  setReaderPageNumber: SetState<number>;
};

const UIStateContext = createContext<UIStateContextValue | null>(null);

type UIStateProviderProps = UIStateContextValue & { children: ReactNode };

export function UIStateProvider({ children, ...props }: UIStateProviderProps) {
  const value = useMemo(() => ({
    query: props.query,
    setQuery: props.setQuery,
    readingMode: props.readingMode,
    setReadingMode: props.setReadingMode,
    showShortcuts: props.showShortcuts,
    setShowShortcuts: props.setShowShortcuts,
    showMobileSettings: props.showMobileSettings,
    setShowMobileSettings: props.setShowMobileSettings,
    settingsTab: props.settingsTab,
    setSettingsTab: props.setSettingsTab,
    selectedAyah: props.selectedAyah,
    setSelectedAyah: props.setSelectedAyah,
    focusedAyahKey: props.focusedAyahKey,
    setFocusedAyahKey: props.setFocusedAyahKey,
    readingKey: props.readingKey,
    copiedKey: props.copiedKey,
    readerScopeMode: props.readerScopeMode,
    setReaderScopeMode: props.setReaderScopeMode,
    readerJuzNumber: props.readerJuzNumber,
    setReaderJuzNumber: props.setReaderJuzNumber,
    readerPageNumber: props.readerPageNumber,
    setReaderPageNumber: props.setReaderPageNumber,
  }), [
    props.query, props.setQuery, props.readingMode,
    props.setReadingMode, props.showShortcuts, props.setShowShortcuts,
    props.showMobileSettings, props.setShowMobileSettings,
    props.settingsTab, props.setSettingsTab, props.selectedAyah,
    props.setSelectedAyah, props.focusedAyahKey, props.setFocusedAyahKey, props.readingKey,
    props.copiedKey, props.readerScopeMode, props.setReaderScopeMode,
    props.readerJuzNumber, props.setReaderJuzNumber,
    props.readerPageNumber, props.setReaderPageNumber,
  ]);
  return (
    <UIStateContext.Provider value={value}>
      {children}
    </UIStateContext.Provider>
  );
}

export function useUIState(): UIStateContextValue {
  const ctx = useContext(UIStateContext);
  if (!ctx) {
    throw new Error("useUIState must be used within a <UIStateProvider>");
  }
  return ctx;
}

export type { UIStateContextValue };
