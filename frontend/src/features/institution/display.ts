import { formatPercent } from "../../lib/format";

export const CARD_CLASS = "level-3 rounded-2xl p-6";

export const semesters = (year: number) => `Semesters ${year * 2 - 1}–${year * 2}`;

export function percentOrNone(value: number | null) {
  return value === null ? "No results" : formatPercent(value, 1);
}
