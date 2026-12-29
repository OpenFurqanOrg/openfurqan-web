import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, beforeEach } from "vitest";
import { useBookmarks, useNoteEditor } from "./useBookmarks";

describe("useBookmarks", () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it("starts with empty bookmarks and notes", () => {
        const { result } = renderHook(() => useBookmarks());
        expect(result.current.bookmarks).toEqual([]);
        expect(result.current.notes).toEqual({});
    });

    it("toggles a bookmark on and off", () => {
        const { result } = renderHook(() => useBookmarks());

        act(() => {
            result.current.toggleBookmark(2, 255);
        });
        expect(result.current.bookmarks).toContain("2:255");

        act(() => {
            result.current.toggleBookmark(2, 255);
        });
        expect(result.current.bookmarks).not.toContain("2:255");
    });

    it("sorts bookmarks by surah then ayah", () => {
        const { result } = renderHook(() => useBookmarks());

        act(() => {
            result.current.toggleBookmark(3, 10);
            result.current.toggleBookmark(1, 5);
            result.current.toggleBookmark(3, 2);
        });

        expect(result.current.sortedBookmarks).toEqual(["1:5", "3:2", "3:10"]);
    });
});

describe("useNoteEditor", () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it("opens, saves, and closes a note", () => {
        const { result: bookmarksResult } = renderHook(() => useBookmarks());
        const { result: editorResult } = renderHook(() =>
            useNoteEditor(bookmarksResult.current.notes, bookmarksResult.current.setNotes)
        );

        // Open note
        act(() => {
            editorResult.current.openNote(1, 1);
        });
        expect(editorResult.current.noteTarget).toEqual({
            surah: 1,
            ayah: 1,
            key: "1:1"
        });

        // Set draft and save
        act(() => {
            editorResult.current.setNoteDraft("Test note content");
        });
        act(() => {
            editorResult.current.saveNote();
        });
        expect(editorResult.current.noteTarget).toBeNull();
        expect(editorResult.current.noteDraft).toBe("");

        // Close without saving
        act(() => {
            editorResult.current.openNote(2, 3);
        });
        act(() => {
            editorResult.current.closeNote();
        });
        expect(editorResult.current.noteTarget).toBeNull();
    });

    describe("closing without saving", () => {
        const setup = () => renderHook(() => {
            const { notes, setNotes } = useBookmarks();
            return { notes, ...useNoteEditor(notes, setNotes) };
        });
        const write = (result: ReturnType<typeof setup>["result"], text: string) => {
            act(() => result.current.openNote(2, 255));
            act(() => result.current.setNoteDraft(text));
        };

        it("has the text ready when the note is opened again", () => {
            const { result } = setup();
            write(result, "Half a thought");
            act(() => result.current.closeNote());
            expect(result.current.notes).toEqual({});
            act(() => result.current.openNote(2, 286));
            expect(result.current.noteDraft).toBe("");
            act(() => result.current.closeNote());
            act(() => result.current.openNote(2, 255));
            expect(result.current.noteDraft).toBe("Half a thought");
        });

        it("forgets the text once it is saved or cancelled", () => {
            const { result } = setup();
            write(result, "First");
            act(() => result.current.closeNote());
            write(result, "Second");
            act(() => result.current.saveNote());
            act(() => result.current.openNote(2, 255));
            expect(result.current.noteDraft).toBe("Second");
            act(() => result.current.setNoteDraft("Third"));
            act(() => result.current.discardNote());
            act(() => result.current.openNote(2, 255));
            expect(result.current.noteDraft).toBe("Second");
        });

        it("never hides a saved note behind an emptied window", () => {
            const { result } = setup();
            write(result, "Saved");
            act(() => result.current.saveNote());
            write(result, "");
            act(() => result.current.closeNote());
            act(() => result.current.openNote(2, 255));
            expect(result.current.noteDraft).toBe("Saved");
        });
    });
});
