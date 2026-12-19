import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PhoneVideo from "./PhoneVideo";

type Callback = (entries: { isIntersecting: boolean }[]) => void;

let observers: Callback[];

const scroll = (onScreen: boolean) =>
  act(() => observers.forEach((callback) => callback([{ isIntersecting: onScreen }])));

const stubBrowser = (reducedMotion: boolean) => {
  vi.stubGlobal("matchMedia", () => ({ matches: reducedMotion }));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: Callback) {
        observers.push(callback);
      }
      observe() {}
      disconnect() {}
    }
  );
};

describe("PhoneVideo", () => {
  beforeEach(() => {
    observers = [];
    let paused = true;
    vi.spyOn(HTMLMediaElement.prototype, "paused", "get").mockImplementation(() => paused);
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (this: HTMLMediaElement) {
      paused = false;
      fireEvent.play(this);
      return Promise.resolve();
    });
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function (this: HTMLMediaElement) {
      paused = true;
      fireEvent.pause(this);
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("plays on screen and pauses off it", () => {
    stubBrowser(false);
    render(<PhoneVideo name="reader" label="Reading" />);
    scroll(true);
    expect(screen.getByRole("button", { name: "Pause the clip: Reading" })).toBeTruthy();
    scroll(false);
    expect(screen.getByRole("button", { name: "Play the clip: Reading" })).toBeTruthy();
    scroll(true);
    expect(screen.getByRole("button", { name: "Pause the clip: Reading" })).toBeTruthy();
  });

  it("stays paused after the reader pauses it, until they play it again", () => {
    stubBrowser(false);
    render(<PhoneVideo name="reader" label="Reading" />);
    scroll(true);
    fireEvent.click(screen.getByRole("button"));
    scroll(false);
    scroll(true);
    expect(screen.getByRole("button", { name: "Play the clip: Reading" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button", { name: "Pause the clip: Reading" })).toBeTruthy();
  });

  it("waits for the button when motion is reduced", () => {
    stubBrowser(true);
    render(<PhoneVideo name="reader" label="Reading" />);
    scroll(true);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button", { name: "Pause the clip: Reading" })).toBeTruthy();
  });
});
