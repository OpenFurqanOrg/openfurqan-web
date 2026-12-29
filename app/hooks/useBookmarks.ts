"use client";

import { useCallback, useMemo } from "react";
import { useLocalStorage } from "./common";
import { STORAGE_KEYS } from "../lib/constants";
import { verseKey, parseVerseKey } from "../lib/utils";
import type { Bookmark, Notes, NoteTarget, SetState } from "../lib/types";

/**
 * Hook for managing bookmarks and notes
 * Extracted from page.js to improve code organization
 */
export function useBookmarks() {
  const [bookmarks, setBookmarks] = useLocalStorage(
    STORAGE_KEYS.bookmarks,
    [] as Bookmark[],
    { shared: true }
  ) as [Bookmark[], SetState<Bookmark[]>, boolean];
  const [notes, setNotes] = useLocalStorage(
    STORAGE_KEYS.notes,
    {} as Notes,
    { shared: true }
  ) as [Notes, SetState<Notes>, boolean];

  const toggleBookmark = useCallback(
    (surahNumber: number, ayahNumber: number) => {
      const key = verseKey(surahNumber, ayahNumber);
      setBookmarks((prev) =>
        prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
      );
    },
    [setBookmarks]
  );

  const sortedBookmarks = useMemo(() => {
    return [...bookmarks].sort((a, b) => {
      const aP = parseVerseKey(a);
      const bP = parseVerseKey(b);
      return aP.surah - bP.surah || aP.ayah - bP.ayah;
    });
  }, [bookmarks]);

  const sortedNotes = useMemo(() => {
    return Object.entries(notes)
      .map(([key, value]) => {
        const { surah, ayah } = parseVerseKey(key);
        return { key, surah, ayah, value };
      })
      .sort((a, b) => a.surah - b.surah || a.ayah - b.ayah);
  }, [notes]);

  return {
    bookmarks,
    notes,
    setNotes,
    toggleBookmark,
    sortedBookmarks,
    sortedNotes
  };
}

/**
 * Hook for managing note editing state
 */
export function useNoteEditor(notes: Notes, setNotes: SetState<Notes>) {
  const [noteTarget, setNoteTarget] = useLocalStorage(
    STORAGE_KEYS.noteTarget,
    null as NoteTarget | null
  ) as [NoteTarget | null, SetState<NoteTarget | null>, boolean];
  const [noteDraft, setNoteDraft] = useLocalStorage(
    STORAGE_KEYS.noteDraft,
    ""
  ) as [string, SetState<string>, boolean];
  // Text left behind by closing the window without saving, by ayah.
  const [unsavedNotes, setUnsavedNotes] = useLocalStorage(
    STORAGE_KEYS.unsavedNotes,
    {} as Notes,
    { shared: true }
  ) as [Notes, SetState<Notes>, boolean];

  const keepUnsaved = useCallback(
    (key: string, text: string) => {
      setUnsavedNotes((prev) => {
        if (!text && !(key in prev)) return prev;
        const next = { ...prev };
        if (text) next[key] = text;
        else delete next[key];
        return next;
      });
    },
    [setUnsavedNotes]
  );

  const openNote = useCallback(
    (surahNumber: number, ayahNumber: number) => {
      const key = verseKey(surahNumber, ayahNumber);
      setNoteTarget({ surah: surahNumber, ayah: ayahNumber, key });
      setNoteDraft(unsavedNotes[key] || notes[key] || "");
    },
    [notes, unsavedNotes, setNoteTarget, setNoteDraft]
  );

  const saveNote = useCallback(() => {
    if (!noteTarget) return;
    const trimmed = noteDraft.trim();
    setNotes((prev) => {
      const next = { ...prev };
      if (trimmed) next[noteTarget.key] = trimmed;
      else delete next[noteTarget.key];
      return next;
    });
    keepUnsaved(noteTarget.key, "");
    setNoteTarget(null);
    setNoteDraft("");
  }, [noteTarget, noteDraft, keepUnsaved, setNotes, setNoteTarget, setNoteDraft]);

  /** Closes without saving, as Back does. The text is there again when the note is opened next. */
  const closeNote = useCallback(() => {
    if (noteTarget) {
      const text = noteDraft.trim();
      keepUnsaved(noteTarget.key, text === (notes[noteTarget.key] || "") ? "" : text);
    }
    setNoteTarget(null);
    setNoteDraft("");
  }, [noteTarget, noteDraft, notes, keepUnsaved, setNoteTarget, setNoteDraft]);

  const discardNote = useCallback(() => {
    if (noteTarget) keepUnsaved(noteTarget.key, "");
    setNoteTarget(null);
    setNoteDraft("");
  }, [noteTarget, keepUnsaved, setNoteTarget, setNoteDraft]);

  return {
    noteTarget,
    noteDraft,
    setNoteDraft,
    openNote,
    saveNote,
    closeNote,
    discardNote
  };
}
