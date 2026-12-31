"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { saveItem } from "../lib/browserStorage";
import { STORAGE_KEYS } from "../lib/constants";
import { isBrowserShortcut, isWindowOpen } from "../lib/openWindows";
import type { SetState, ShortcutConfig, StudySession } from "../lib/types";

export type { StudySession };

// Validate that parsed localStorage data structurally matches the expected type
// by comparing against the initialValue's shape. Prevents corrupted/tampered data
// from crashing downstream code.
function isStructurallyCompatible(parsed: unknown, reference: unknown): boolean {
  if (reference === null || reference === undefined) {
    // When initialValue is null/undefined, accept any valid JSON value
    return true;
  }
  const refType = typeof reference;
  const parsedType = typeof parsed;

  // Primitive types must match
  if (refType !== "object") {
    return parsedType === refType;
  }
  // If reference is an object, parsed must also be a non-null object
  if (parsed === null || parsedType !== "object") {
    return false;
  }
  // Array check: both must be arrays or both must be plain objects
  if (Array.isArray(reference) !== Array.isArray(parsed)) {
    return false;
  }
  // For plain objects, verify top-level keys exist with compatible types
  if (!Array.isArray(reference)) {
    const refObj = reference as Record<string, unknown>;
    const parsedObj = parsed as Record<string, unknown>;
    for (const key of Object.keys(refObj)) {
      if (!(key in parsedObj)) return false;
      // Only check type for non-null reference values
      if (refObj[key] !== null && refObj[key] !== undefined) {
        if (typeof parsedObj[key] !== typeof refObj[key]) return false;
      }
    }
  }
  return true;
}

type LocalStorageOptions = {
  /** For what the reader saves, such as bookmarks and notes: every open tab adds to the same copy. */
  shared?: boolean;
};

/** State kept in localStorage. A saved value whose shape is wrong is ignored. */
export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  { shared = false }: LocalStorageOptions = {}
): [T, SetState<T>, boolean] {
  const [storedValue, setStoredValue] = useState<T>(initialValue);
  const [isLoaded, setIsLoaded] = useState(false);
  const initialRef = useRef(initialValue);
  const valueRef = useRef(initialValue);
  const rawRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const item = localStorage.getItem(key);
      if (item) {
        const parsed: unknown = JSON.parse(item);
        if (parsed !== null && parsed !== undefined) {
          if (isStructurallyCompatible(parsed, initialValue)) {
            rawRef.current = item;
            valueRef.current = parsed as T;
            setStoredValue(parsed as T);
          } else {
            // Data shape doesn't match expected type — discard it
            localStorage.removeItem(key);
          }
        }
      }
    } catch {
      // Malformed or tampered data — fall back to initialValue
      try {
        localStorage.removeItem(key);
      } catch {
        // ignore storage errors
      }
    }
    setIsLoaded(true);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps -- initialValue is stable

  // Takes in what another tab has saved since.
  const readLatest = useCallback(() => {
    try {
      const raw = localStorage.getItem(key);
      // Nothing there: the browser cleared it, so what this tab still has is the only copy.
      if (raw === null || raw === rawRef.current) return;
      const latest: unknown = JSON.parse(raw);
      if (!isStructurallyCompatible(latest, initialRef.current)) return;
      rawRef.current = raw;
      valueRef.current = latest as T;
      setStoredValue(latest as T);
    } catch {
      // Unreadable: keep what this tab has.
    }
  }, [key]);

  useEffect(() => {
    if (!shared) return;
    const handleStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) readLatest();
    };
    // Phones freeze tabs in the background, so a tab also looks when it comes back.
    window.addEventListener("storage", handleStorage);
    document.addEventListener("visibilitychange", readLatest);
    return () => {
      window.removeEventListener("storage", handleStorage);
      document.removeEventListener("visibilitychange", readLatest);
    };
  }, [key, readLatest, shared]);

  const setValue = useCallback<SetState<T>>(
    (value) => {
      if (shared) readLatest();
      const nextValue = value instanceof Function ? value(valueRef.current) : value;
      const raw = JSON.stringify(nextValue);
      // Where it can't be stored the page still works with it, and saveItem tells the reader.
      if (saveItem(key, raw)) rawRef.current = raw;
      valueRef.current = nextValue;
      setStoredValue(nextValue);
    },
    [key, readLatest, shared]
  );

  return [storedValue, setValue, isLoaded];
}

export function useLastRead() {
  const [lastRead, setLastRead, isLastReadLoaded] = useLocalStorage(STORAGE_KEYS.lastRead, null as null | {
    surah: number;
    ayah: number;
    surahName: string;
    timestamp: number;
  });

  const updateLastRead = useCallback(
    (surahNumber: number, ayahNumber: number, surahName: string) => {
      setLastRead({
        surah: surahNumber,
        ayah: ayahNumber,
        surahName,
        timestamp: Date.now()
      });
    },
    [setLastRead]
  );

  return { lastRead, updateLastRead, isLastReadLoaded };
}

export function useStudySession() {
  const [studySession, setStudySession] = useLocalStorage(
    STORAGE_KEYS.studySession,
    null as StudySession | null
  );

  const updateStudySession = useCallback(
    (payload: Omit<StudySession, "updatedAt">) => {
      setStudySession({
        ...payload,
        updatedAt: Date.now()
      });
    },
    [setStudySession]
  );

  return { studySession, updateStudySession };
}

export function useKeyboardShortcuts(
  shortcuts: ShortcutConfig,
  enabled = true
) {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Ctrl+P, Cmd+F and the like are the browser's. Under an open window the page keeps still.
      if (isBrowserShortcut(event) || isWindowOpen()) return;
      const target = event.target as HTMLElement | null;
      // Don't trigger shortcuts when typing in inputs
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }

      for (const [, config] of Object.entries(shortcuts)) {
        const keys = Array.isArray(config) ? config : config?.keys;
        if (!Array.isArray(keys)) continue;
        if (keys.includes(event.key)) {
          event.preventDefault();
          const handler = Array.isArray(config) ? null : config?.handler;
          if (typeof handler === "function") {
            handler(event);
          }
          break;
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [shortcuts, enabled]);
}
