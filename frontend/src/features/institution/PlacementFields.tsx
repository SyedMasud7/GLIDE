import { Plus, X } from "lucide-react";
import { emptyPlacement, PLACEMENT_FIELDS, type PlacementDraft } from "./placements";

const INPUT =
  "w-full min-w-0 px-2.5 py-1.5 bg-background border border-border rounded-lg text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary";

export function PlacementFields({
  label,
  seats,
  rows,
  onSeats,
  onRows,
}: {
  label: string;
  seats: string;
  rows: PlacementDraft[];
  onSeats: (value: string) => void;
  onRows: (rows: PlacementDraft[]) => void;
}) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-medium text-primary">
        Approved seats and placement results{rows.length > 0 && ` (${rows.length})`}
      </summary>
      <div className="mt-3 space-y-3">
        <label className="block max-w-52 text-xs text-muted-foreground">
          AICTE-approved seats a year
          <input
            aria-label={`${label} approved seats`}
            inputMode="numeric"
            className={`${INPUT} mt-1`}
            value={seats}
            onChange={(event) => onSeats(event.target.value)}
          />
        </label>
        {rows.map((row, index) => (
          <div key={index} className="flex items-end gap-2">
            <div className="grid flex-1 grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {PLACEMENT_FIELDS.map((field) => (
                <label key={field.name} className="text-xs text-muted-foreground">
                  {field.label}
                  <input
                    aria-label={`${label} placement ${index + 1} ${field.label}`}
                    className={`${INPUT} mt-1`}
                    value={row[field.name]}
                    onChange={(event) =>
                      onRows(
                        rows.map((item, position) =>
                          position === index ? { ...item, [field.name]: event.target.value } : item,
                        ),
                      )
                    }
                  />
                </label>
              ))}
            </div>
            <button
              type="button"
              aria-label={`Remove placement ${index + 1} of ${label}`}
              onClick={() => onRows(rows.filter((_, position) => position !== index))}
              className="p-2 rounded-lg text-muted-foreground hover:text-red-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => onRows([...rows, emptyPlacement()])}
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary"
        >
          <Plus className="w-3.5 h-3.5" /> Add placement year
        </button>
      </div>
    </details>
  );
}
