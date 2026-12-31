import { describe, expect, it } from "vitest";
import { countReview, type SessionHistoryEntry } from "./memorizationHistory";

const day = (date: string, reviewed: number, completed: number, againCount: number): SessionHistoryEntry =>
  ({ date, reviewed, completed, againCount });

describe("countReview", () => {
  it("counts each review as it happens", () => {
    let history = countReview([], "2026-12-31", "good");
    history = countReview(history, "2026-12-31", "again");
    expect(history).toEqual([day("2026-12-31", 2, 1, 1)]);
    expect(countReview(history, "2027-01-01", "easy")).toEqual([day("2026-12-31", 2, 1, 1), day("2027-01-01", 1, 1, 0)]);
  });

  it("takes an undone review back, so rating the card again doesn't count it twice", () => {
    const history = [day("2026-12-31", 20, 18, 2)];
    const undone = countReview(history, "2026-12-31", "good", -1);
    expect(undone).toEqual([day("2026-12-31", 19, 17, 2)]);
    expect(countReview(undone, "2026-12-31", "again")).toEqual([day("2026-12-31", 20, 17, 3)]);
    expect(countReview(countReview([], "2026-12-31", "easy"), "2026-12-31", "easy", -1)).toEqual([]);
  });

  it("keeps the last 30 days", () => {
    let history: SessionHistoryEntry[] = [];
    for (let date = 1; date <= 31; date += 1) history = countReview(history, `2026-12-${String(date).padStart(2, "0")}`, "good");
    expect(history).toHaveLength(30);
    expect(history[0]?.date).toBe("2026-12-02");
  });
});
