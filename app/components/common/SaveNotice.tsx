"use client";

import { useEffect, useState } from "react";
import { onSaveFailed, type SaveProblem } from "../../lib/browserStorage";

const SHOWN_FOR_MS = 8000;

const MESSAGES: Record<SaveProblem, string> = {
  full: "Your browser is out of space, so this isn’t saved. Copy anything you need before you leave.",
  blocked: "Your browser doesn’t let this site save. Notes and bookmarks will be gone when you leave."
};

/** Says so when a note, a bookmark or a setting can't be stored. */
export default function SaveNotice() {
  const [problem, setProblem] = useState<SaveProblem | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let hasToldBlocked = false;
    const stopListening = onSaveFailed((next) => {
      // Where saving is turned off, every tap fails: once is enough.
      if (next === "blocked" && hasToldBlocked) return;
      hasToldBlocked ||= next === "blocked";
      setProblem(next);
      clearTimeout(timer);
      timer = setTimeout(() => setProblem(null), SHOWN_FOR_MS);
    });
    return () => {
      stopListening();
      clearTimeout(timer);
    };
  }, []);

  return (
    <div role="alert">
      {problem && <p className="playback-notice save-notice">{MESSAGES[problem]}</p>}
    </div>
  );
}
