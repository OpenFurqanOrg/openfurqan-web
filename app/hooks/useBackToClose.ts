"use client";

import { useEffect, useRef } from "react";
import { closeOnEscape } from "../lib/openWindows";
import { openWindowStep } from "../lib/readerHistory";

const useWhileOpen = (isOpen: boolean, onClose: () => void, open: (close: () => void) => () => void) => {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    return open(() => onCloseRef.current());
  }, [isOpen, open]);
};

/** Escape closes this menu. */
export function useEscapeToClose(isOpen: boolean, onClose: () => void) {
  useWhileOpen(isOpen, onClose, closeOnEscape);
}

/** Escape closes this window. On phones, so does Back, instead of leaving the page. */
export function useBackToClose(isOpen: boolean, onClose: () => void) {
  useWhileOpen(isOpen, onClose, closeOnEscape);
  useWhileOpen(isOpen, onClose, openWindowStep);
}
