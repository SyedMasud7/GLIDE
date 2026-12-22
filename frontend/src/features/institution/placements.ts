import type { Placement } from "../../lib/api/services/institutionService";

/** Placement row as typed; empty optional fields are saved as "not known". */
export type PlacementDraft = Record<keyof Placement, string>;

export const PLACEMENT_FIELDS: Array<{ name: keyof Placement; label: string; optional?: boolean }> = [
  { name: "academicYear", label: "Year, e.g. 2025-26" },
  { name: "eligible", label: "Eligible" },
  { name: "placed", label: "Placed" },
  { name: "offers", label: "Offers", optional: true },
  { name: "companies", label: "Companies", optional: true },
  { name: "highestLakh", label: "Highest (₹ lakh)", optional: true },
  { name: "medianLakh", label: "Median (₹ lakh)", optional: true },
];

export const emptyPlacement = (): PlacementDraft => ({
  academicYear: "",
  eligible: "",
  placed: "",
  offers: "",
  companies: "",
  highestLakh: "",
  medianLakh: "",
});

export const toPlacementDraft = (placement: Placement): PlacementDraft =>
  Object.fromEntries(
    Object.entries(placement).map(([name, value]) => [name, value === null ? "" : String(value)]),
  ) as PlacementDraft;

/** Returns a message when a row cannot be saved. */
export function placementProblem(rows: PlacementDraft[], programme: string): string | null {
  for (const row of rows) {
    if (!/^20\d{2}-\d{2}$/.test(row.academicYear.trim()))
      return `Write the placement year of ${programme} like 2025-26.`;
    for (const { name, label, optional } of PLACEMENT_FIELDS.slice(1)) {
      const value = row[name].trim();
      if (!value && optional) continue;
      const pattern = name === "highestLakh" || name === "medianLakh" ? /^\d+(\.\d+)?$/ : /^\d+$/;
      if (!pattern.test(value)) return `Enter a number for "${label}" in ${programme}.`;
    }
    if (Number(row.placed) > Number(row.eligible))
      return `Students placed cannot be more than students eligible in ${programme}.`;
  }
  return null;
}

export function fromPlacementDraft(row: PlacementDraft): Placement {
  const number = (value: string) => (value.trim() ? Number(value) : null);
  return {
    academicYear: row.academicYear.trim(),
    eligible: Number(row.eligible),
    placed: Number(row.placed),
    offers: number(row.offers),
    companies: number(row.companies),
    highestLakh: number(row.highestLakh),
    medianLakh: number(row.medianLakh),
  };
}
