"use client";

import { useEffect, useRef } from "react";
import { openWindowStep } from "../lib/readerHistory";

/** On phones, Back closes this window instead of leaving the page. */
export function useBackToClose(isOpen: boolean, onClose: () => void) {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    return openWindowStep(() => onCloseRef.current());
  }, [isOpen]);
}
