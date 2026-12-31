import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ErrorBoundary from "./ErrorBoundary";

const Broken = ({ message }: { message: string }) => {
  throw new Error(message);
};

describe("ErrorBoundary", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("asks to check the connection when a part of the site couldn't be fetched", () => {
    render(<ErrorBoundary><Broken message="Failed to load chunk /_next/static/chunks/a.js from module 1" /></ErrorBoundary>);
    expect(screen.getByText("This part couldn’t load")).toBeTruthy();
    expect(screen.queryByText("Try again")).toBeNull();
    expect(screen.queryByText(/chunk/)).toBeNull();
  });

  it("never shows a reader the error itself", () => {
    render(<ErrorBoundary><Broken message="x is undefined" /></ErrorBoundary>);
    expect(screen.getByText("Try again")).toBeTruthy();
    expect(screen.queryByText(/undefined/)).toBeNull();
  });
});
