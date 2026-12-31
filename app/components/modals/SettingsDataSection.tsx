"use client";

import { useRef, useState } from "react";
import { createBackup, readBackup, restoreBackup } from "../../lib/backup";
import { SettingsSection } from "./SettingsModalParts";

// Long enough to read the message before the page opens again with everything in place.
const RELOAD_DELAY_MS = 1200;

function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Phones offer where to put the file. Computers, and phones that can't, download it. */
async function handOver(file: File): Promise<"done" | "cancelled"> {
  const isTouch = window.matchMedia?.("(pointer: coarse)").matches;
  if (isTouch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return "done";
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return "cancelled";
    }
  }
  download(file);
  return "done";
}

export default function SettingsDataSection() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState("");

  const saveCopy = async () => {
    setIsBusy(true);
    setMessage("");
    try {
      if ((await handOver(await createBackup())) === "done") {
        setMessage("Your copy is ready. Keep the file somewhere safe.");
      }
    } catch {
      setMessage("The copy couldn’t be made. Try again.");
    }
    setIsBusy(false);
  };

  const restore = async (file: File) => {
    setIsBusy(true);
    setMessage("");
    try {
      const backup = await readBackup(file);
      if (!backup) {
        setMessage("This file isn’t a copy saved from this website.");
      } else {
        await restoreBackup(backup);
        setMessage("Your copy is restored.");
        setTimeout(() => window.location.reload(), RELOAD_DELAY_MS);
        return;
      }
    } catch {
      setMessage("The copy couldn’t be restored. Your browser may be out of space. Nothing has changed.");
    }
    setIsBusy(false);
  };

  return (
    <SettingsSection title="Your data">
      <p className="reader-preference-description settings-data-text">
        Your notes, bookmarks, progress and recordings are only in this browser, and it can clear them.
        Save a copy to keep them. Restoring adds the copy to what is here.
      </p>
      <div className="settings-data-actions">
        <button type="button" className="action-btn" disabled={isBusy} onClick={saveCopy}>
          Save a copy
        </button>
        <button type="button" className="action-btn" disabled={isBusy} onClick={() => inputRef.current?.click()}>
          Restore a copy
        </button>
        {/* No "accept": an iPhone greys out files whose type it doesn't know. */}
        <input
          ref={inputRef}
          type="file"
          hidden
          aria-label="Copy to restore"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void restore(file);
          }}
        />
      </div>
      <p className="reader-preference-description settings-data-text" role="status">{message}</p>
    </SettingsSection>
  );
}
