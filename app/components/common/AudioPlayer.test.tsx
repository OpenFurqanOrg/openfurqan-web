import { fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AudioPlayer from "./AudioPlayer";

const AYAH_AUDIO_URL = "https://everyayah.com/data/Husary_64kbps/001001.mp3";
const CHAPTER_AUDIO_URL = "https://audio.qurancdn.com/chapter-1.mp3";

const baseProps = {
  reciterId: "husary",
  reciterLabel: "Mahmoud Khalil Al-Husary",
  nowPlayingLabel: "Al-Fatiha - Ayah 1",
  audioSrc: AYAH_AUDIO_URL,
  isAutoPlaying: true,
  isAudioPaused: false,
  onPlaySurah: vi.fn(),
  onStopAutoPlay: vi.fn(),
  onAudioEnded: vi.fn(),
  selectedSurah: { number: 1, numberOfAyahs: 7 },
  nowPlaying: { surah: 1, ayah: 1 },
  showPlayerBar: false
};

describe("AudioPlayer Reader repeat", () => {
  beforeEach(() => {
    baseProps.onAudioEnded.mockClear();
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        audioUrl: CHAPTER_AUDIO_URL,
        timings: [{ ayah: 1, fromMs: 0, toMs: 4000, words: [] }]
      })
    }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("switches from the chapter stream to the ayah file when repeat starts", async () => {
    const { container, rerender } = render(<AudioPlayer {...baseProps} />);
    const audio = container.querySelector("audio");
    expect(audio).not.toBeNull();

    await waitFor(() => {
      expect(audio?.src).toBe(CHAPTER_AUDIO_URL);
    });

    rerender(
      <AudioPlayer
        {...baseProps}
        memorizeActive
        memorizeStartAyah={1}
        memorizeEndAyah={1}
        memorizeLoops={3}
        memorizeRemaining={3}
      />
    );

    await waitFor(() => {
      expect(audio?.src).toBe(AYAH_AUDIO_URL);
    });
    expect(container.querySelector("audio")).toBe(audio);
  });

  it("restarts the same audio element at the single-ayah repeat boundary", () => {
    const { container, rerender } = render(<AudioPlayer {...baseProps} memorizeActive memorizeStartAyah={1} memorizeEndAyah={1} memorizeLoops={0} />);
    const audio = container.querySelector("audio")!;
    rerender(<AudioPlayer {...baseProps} memorizeActive memorizeStartAyah={1} memorizeEndAyah={1} memorizeLoops={0} />);
    audio.currentTime = 4;
    fireEvent.ended(audio);
    expect(container.querySelector("audio")).toBe(audio);
    expect(audio.src).toBe(AYAH_AUDIO_URL);
    expect(audio.currentTime).toBe(0);
    expect(baseProps.onAudioEnded).toHaveBeenCalledTimes(1);
  });

  it("stops a completed finite repeat without restarting the audio", () => {
    const { container } = render(<AudioPlayer {...baseProps} memorizeActive memorizeStartAyah={1} memorizeEndAyah={1} memorizeLoops={1} memorizeRemaining={1} />);
    const audio = container.querySelector("audio")!;
    audio.currentTime = 4;
    const calls = vi.mocked(HTMLMediaElement.prototype.play).mock.calls.length;
    fireEvent.ended(audio);
    expect(audio.currentTime).toBe(4);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(calls);
    expect(baseProps.onAudioEnded).toHaveBeenCalledTimes(1);
  });

});

describe("AudioPlayer when a recitation can't load", () => {
  const onPlaybackFailed = vi.fn();
  const define = (audio: HTMLMediaElement, props: Record<string, unknown>) =>
    Object.entries(props).forEach(([name, value]) => Object.defineProperty(audio, name, { configurable: true, value }));
  // Repeating plays the ayah's own file, with no timings to load first.
  const play = (props = {}) => {
    const { container } = render(
      <AudioPlayer {...baseProps} memorizeActive onPlaybackFailed={onPlaybackFailed} {...props} />
    );
    return container.querySelector("audio")!;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    onPlaybackFailed.mockClear();
    baseProps.onAudioEnded.mockClear();
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("gives up after waiting without receiving anything", () => {
    const audio = play();
    vi.advanceTimersByTime(9000);
    fireEvent.progress(audio);
    vi.advanceTimersByTime(9000);
    expect(onPlaybackFailed).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(onPlaybackFailed).toHaveBeenCalledTimes(1);
  });

  it("says so sooner when the device is offline", () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    play();
    vi.advanceTimersByTime(3000);
    expect(onPlaybackFailed).toHaveBeenCalledTimes(1);
  });

  it("plays the single ayahs when the surah's own file doesn't start", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        audioUrl: CHAPTER_AUDIO_URL,
        timings: [{ ayah: 1, fromMs: 0, toMs: 4000, words: [] }, { ayah: 2, fromMs: 4000, toMs: 8000, words: [] }]
      })
    }));
    vi.mocked(HTMLMediaElement.prototype.play).mockImplementation(function (this: HTMLMediaElement) {
      return this.src === CHAPTER_AUDIO_URL ? new Promise(() => {}) : Promise.resolve();
    });
    const props = { ...baseProps, onPlaybackFailed };
    const { container, rerender } = render(<AudioPlayer {...props} />);
    const audio = container.querySelector("audio")!;
    await vi.advanceTimersByTimeAsync(5000);
    expect(audio.src).toBe(CHAPTER_AUDIO_URL);
    await vi.advanceTimersByTimeAsync(1500);
    expect(audio.src).toBe(AYAH_AUDIO_URL);

    // The next ayah doesn't wait for the surah's file again.
    const nextAyahUrl = AYAH_AUDIO_URL.replace("001001", "001002");
    rerender(<AudioPlayer {...props} audioSrc={nextAyahUrl} nowPlaying={{ surah: 1, ayah: 2 }} />);
    await vi.advanceTimersByTimeAsync(100);
    expect(audio.src).toBe(nextAyahUrl);
    expect(onPlaybackFailed).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("recites the ayah chosen while the surah's file was still loading", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        audioUrl: CHAPTER_AUDIO_URL,
        timings: [{ ayah: 1, fromMs: 0, toMs: 4000, words: [] }, { ayah: 2, fromMs: 4000, toMs: 8000, words: [] }]
      })
    }));
    let start = () => {};
    vi.mocked(HTMLMediaElement.prototype.play).mockReturnValue(new Promise((resolve) => { start = resolve; }));
    const { container, rerender } = render(<AudioPlayer {...baseProps} />);
    const audio = container.querySelector("audio")!;
    await vi.advanceTimersByTimeAsync(500);
    const nextAyahUrl = AYAH_AUDIO_URL.replace("001001", "001002");
    rerender(<AudioPlayer {...baseProps} audioSrc={nextAyahUrl} nowPlaying={{ surah: 1, ayah: 2 }} />);
    start();
    await vi.advanceTimersByTimeAsync(100);
    expect(audio.src).toBe(CHAPTER_AUDIO_URL);
    expect(audio.currentTime).toBeCloseTo(4.1);
    vi.unstubAllGlobals();
  });

  it("leaves a recitation alone once its audio is there", () => {
    const audio = play();
    define(audio, { readyState: 4 });
    vi.advanceTimersByTime(60_000);
    expect(onPlaybackFailed).not.toHaveBeenCalled();
  });

  it("tries once more after an error, then says so without skipping the ayah", async () => {
    const audio = play();
    define(audio, { error: { code: 2 }, paused: true });
    vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValue(new DOMException("", "NotSupportedError"));
    fireEvent.error(audio);
    await vi.advanceTimersByTimeAsync(500);
    expect(HTMLMediaElement.prototype.load).toHaveBeenCalled();
    expect(onPlaybackFailed).toHaveBeenCalledTimes(1);
    expect(baseProps.onAudioEnded).not.toHaveBeenCalled();
    expect(audio.src).toBe(AYAH_AUDIO_URL);
  });
});
