import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TAFSIR_EDITIONS } from "../../lib/tafsirEditions";
import ReaderTafsirEditionPicker from "./ReaderTafsirEditionPicker";

describe("ReaderTafsirEditionPicker", () => {
  afterEach(cleanup);

  it("chooses the edition that was tapped and closes", () => {
    const onChange = vi.fn();
    const current = TAFSIR_EDITIONS[0];
    const chosen = TAFSIR_EDITIONS.find((edition) => edition.id === "fr-mukhtasar")!;
    render(<ReaderTafsirEditionPicker editions={TAFSIR_EDITIONS} value={current.id} onChange={onChange} />);

    fireEvent.click(screen.getByRole("button", { name: /Choose Tafsir edition/ }));
    // Many languages have a tafsir of this name.
    const french = screen.getByRole("radiogroup", { name: "French Tafsir editions" });
    fireEvent.click(within(french).getByRole("radio", { name: chosen.label }));

    expect(onChange).toHaveBeenCalledWith(chosen.id);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("finds a tafsir by its name and language together", () => {
    render(<ReaderTafsirEditionPicker editions={TAFSIR_EDITIONS} value="en-ibn-kathir" onChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Choose Tafsir edition/ }));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "kathir urdu" } });

    expect(screen.getAllByRole("radiogroup").map((group) => group.getAttribute("aria-label"))).toEqual(["Urdu Tafsir editions"]);
  });
});
