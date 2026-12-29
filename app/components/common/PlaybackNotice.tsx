"use client";

import { useAudio } from "../../contexts";

/** Says so when a recitation can't be loaded, instead of leaving it looking as if it plays. */
export default function PlaybackNotice() {
  const { playbackFailed } = useAudio();
  return (
    <div role="status">
      {playbackFailed && (
        <p className="playback-notice">The recitation couldn’t load. Check your connection and try again.</p>
      )}
    </div>
  );
}
