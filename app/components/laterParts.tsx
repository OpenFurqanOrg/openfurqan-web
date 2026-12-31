"use client";

import { useEffect, useState, type ComponentType, type ReactNode } from "react";

// Study mode and the windows aren't needed for the first screen, so they are fetched right after it.
// Once fetched they open at once, with their own motion. The service worker keeps them for later visits.

type LaterPart<Props> = ComponentType<Props & { whileLoading?: ReactNode }> & { fetchPart: () => Promise<unknown> };

function laterPart<Props extends object>(load: () => Promise<{ default: ComponentType<Props> }>): LaterPart<Props> {
  let fetched: ComponentType<Props> | null = null;
  const fetchPart = async () => (fetched ??= (await load()).default);

  function Later({ whileLoading = null, ...props }: Props & { whileLoading?: ReactNode }) {
    const [Part, setPart] = useState(() => fetched);
    const [error, setError] = useState<unknown>(null);
    useEffect(() => {
      if (!Part) fetchPart().then((part) => setPart(() => part), setError);
    }, [Part]);

    // The error message around the page says that this part couldn't load.
    if (error) throw error;
    return Part ? <Part {...(props as unknown as Props)} /> : whileLoading;
  }
  return Object.assign(Later, { fetchPart });
}

export const StudyModeView = laterPart(() => import("./study/StudyModeView"));
export const StudyLexiconModals = laterPart(() => import("./study/StudyLexiconModals"));
export const SettingsModal = laterPart(() => import("./modals/SettingsModal"));
export const CompareModal = laterPart(() => import("./modals/CompareModal"));
export const NoteModal = laterPart(() => import("./modals/NoteModal"));
export const KeyboardShortcutsHelp = laterPart(() => import("./modals/KeyboardShortcutsHelp"));
export const SharePanel = laterPart(() => import("./reader/SharePanel"));

const PARTS = [
  StudyModeView, SettingsModal, CompareModal, NoteModal, SharePanel, StudyLexiconModals, KeyboardShortcutsHelp
];

/** Fetches them all, soon after the page. Returns what to call if the page closes first. */
export function fetchLaterParts() {
  const timer = window.setTimeout(() => {
    // Opening a part asks for it again, so a failure here can pass.
    PARTS.forEach((part) => part.fetchPart().catch(() => {}));
  }, 1000);
  return () => window.clearTimeout(timer);
}
