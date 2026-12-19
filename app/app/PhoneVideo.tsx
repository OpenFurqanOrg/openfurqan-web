"use client";

import { useEffect, useRef, useState } from "react";

type PhoneVideoProps = {
  name: string;
  label: string;
};

/**
 * A recording of the app in a phone, with a button to pause it. It starts loading a little before it
 * scrolls into view, so it plays smoothly from its first frame, and it plays only while on screen. Once
 * paused it stays paused, and when motion is reduced it waits for the button.
 */
export default function PhoneVideo({ name, label }: PhoneVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const wanted = useRef(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    wanted.current = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || !wanted.current) return;
        video.preload = "auto";
        // load() restarts a video, so only for one that has not begun loading (or playing) yet.
        if (video.networkState === HTMLMediaElement.NETWORK_EMPTY) video.load();
        near.disconnect();
      },
      { rootMargin: "600px 0px" }
    );
    const visible = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) video.pause();
        else if (wanted.current) video.play().catch(() => {});
      },
      { threshold: 0.15 }
    );
    near.observe(video);
    visible.observe(video);
    return () => {
      near.disconnect();
      visible.disconnect();
    };
  }, []);

  const toggle = () => {
    const video = ref.current;
    if (!video) return;
    wanted.current = video.paused;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  };

  return (
    <div className="ap-phone">
      <video
        ref={ref}
        className="ap-screen"
        src={`/app/${name}.mp4`}
        poster={`/app/${name}.webp`}
        aria-label={label}
        width={1080}
        height={1920}
        muted
        loop
        playsInline
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        className="ap-toggle"
        aria-label={`${playing ? "Pause" : "Play"} the clip: ${label}`}
        onClick={toggle}
      >
        <svg width={20} height={20} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d={playing ? "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" : "M8 5v14l11-7z"} />
        </svg>
      </button>
    </div>
  );
}
