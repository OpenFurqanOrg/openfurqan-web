import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAudioNotes } from "../../hooks";
import { STORAGE_KEYS } from "../../lib/constants";
import StudyQuickNotesSection from "./StudyQuickNotesSection";
import type { SimpleQuickNote } from "./studyNoteFormatting";

vi.mock("../../hooks", async (importOriginal) => {
  const hooks = await importOriginal<typeof import("../../hooks")>();
  return { ...hooks, useAudioNotes: vi.fn(hooks.useAudioNotes) };
});

const patience: SimpleQuickNote = {
  id: "patience",
  title: "Patience",
  body: "First thought",
  createdAt: 1,
  updatedAt: 1
};

const openPanel = () =>
  render(
    <StudyQuickNotesSection
      sortedNotes={[]}
      surahByNumber={new Map()}
      onJumpToAyah={() => {}}
      onClosePanel={() => {}}
      onOpenNote={() => {}}
    />
  );

const storedNotes = () =>
  JSON.parse(localStorage.getItem(STORAGE_KEYS.quickNotes) || "[]") as SimpleQuickNote[];
const storeNotes = (notes: SimpleQuickNote[]) =>
  localStorage.setItem(STORAGE_KEYS.quickNotes, JSON.stringify(notes));
const bodyField = () => screen.queryByPlaceholderText<HTMLTextAreaElement>("Write your note...");
const write = (text: string) => fireEvent.change(bodyField()!, { target: { value: text } });
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

describe("Recitation notes", () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it("opens the recorder again, with its title, for a recording left unsaved", () => {
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const getAudioNotes = vi.mocked(useAudioNotes).getMockImplementation()!;
    const savePendingRecording = vi.fn(async () => true);
    vi.mocked(useAudioNotes).mockImplementation(() => ({
      ...getAudioNotes(),
      isLoaded: true,
      savePendingRecording,
      pendingRecording: {
        blob: new Blob(["audio"]),
        audioUrl: "blob:left",
        durationMs: 5000,
        mimeType: "audio/wav",
        size: 5
      }
    }));
    localStorage.setItem(STORAGE_KEYS.recitationTitleDraft, JSON.stringify("Morning practice"));

    openPanel();
    expect(screen.getByDisplayValue("Morning practice")).toBeTruthy();
    expect(screen.queryByText("No recitation notes yet")).toBeNull();
    press("Save");
    expect(savePendingRecording).toHaveBeenCalledWith("Morning practice");

    vi.mocked(useAudioNotes).mockImplementation(getAudioNotes);
  });
});

describe("Quick notes", () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it("keeps a half-written note when the panel is left, until it is saved", () => {
    const { unmount } = openPanel();
    press("Create first note");
    write("Half a thought");
    unmount();

    const second = openPanel();
    expect(bodyField()?.value).toBe("Half a thought");
    expect(storedNotes()).toEqual([]);
    press("Save");
    expect(storedNotes().map((note) => note.body)).toEqual(["Half a thought"]);
    second.unmount();

    openPanel();
    expect(bodyField()).toBeNull();
  });

  it("keeps a half-written change with the note it belongs to", () => {
    storeNotes([patience]);
    const { unmount } = openPanel();
    press(/Patience/);
    write("First thought, and a second");
    unmount();

    openPanel();
    expect(bodyField()?.value).toBe("First thought, and a second");
    press("Save");
    expect(storedNotes()).toHaveLength(1);
    expect(storedNotes()[0]).toMatchObject({ id: "patience", body: "First thought, and a second" });
  });

  it("drops the text on Cancel", () => {
    const { unmount } = openPanel();
    press("Create first note");
    write("Not this");
    press("Cancel");
    unmount();

    openPanel();
    expect(bodyField()).toBeNull();
  });

  it("goes back to the list when nothing was typed", () => {
    storeNotes([patience]);
    const { unmount } = openPanel();
    press(/Patience/);
    unmount();

    openPanel();
    expect(bodyField()).toBeNull();
    expect(screen.getByRole("button", { name: /Patience/ })).toBeTruthy();
  });

  it("keeps the text when another tab saves or deletes a note", () => {
    storeNotes([patience]);
    openPanel();
    press(/Patience/);
    write("Still writing");

    const saveInAnotherTab = (notes: SimpleQuickNote[]) =>
      act(() => {
        storeNotes(notes);
        window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEYS.quickNotes }));
      });

    const gratitude = { ...patience, id: "gratitude", title: "Gratitude", body: "Another" };
    saveInAnotherTab([gratitude, patience]);
    expect(bodyField()?.value).toBe("Still writing");

    saveInAnotherTab([gratitude]);
    expect(bodyField()?.value).toBe("Still writing");
    press("Save");
    expect(storedNotes().map((note) => note.body).sort()).toEqual(["Another", "Still writing"]);
  });
});
