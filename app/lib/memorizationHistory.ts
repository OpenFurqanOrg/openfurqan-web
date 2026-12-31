import type { MemorizationRating } from "./types";

export type SessionHistoryEntry = {
  date: string; // YYYY-MM-DD
  reviewed: number;
  completed: number;
  againCount: number;
};

const MAX_DAYS = 30;

/** Adds one review to a day, or takes it back when it is undone. */
export function countReview(
  history: SessionHistoryEntry[],
  date: string,
  rating: MemorizationRating,
  by: 1 | -1 = 1
): SessionHistoryEntry[] {
  const day = history.find((entry) => entry.date === date) ?? { date, reviewed: 0, completed: 0, againCount: 0 };
  const isForgotten = rating === "again";
  const next = {
    ...day,
    reviewed: Math.max(0, day.reviewed + by),
    completed: Math.max(0, day.completed + (isForgotten ? 0 : by)),
    againCount: Math.max(0, day.againCount + (isForgotten ? by : 0))
  };
  return [...history.filter((entry) => entry.date !== date), next]
    .filter((entry) => entry.reviewed > 0)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-MAX_DAYS);
}
