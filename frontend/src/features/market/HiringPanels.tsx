import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatChange } from "../../lib/format";
import type { HiringSummary } from "../../types/hiring";

const monthLabel = (month: string) =>
  new Date(`${month}-01T00:00:00`).toLocaleDateString("en-IN", { month: "short", year: "2-digit" });

const forecastNote = (forecast: NonNullable<HiringSummary["city"]>["forecast"]) =>
  `Forecast: the same month last year, adjusted by the recent change of ${formatChange(forecast.recentChangePercent)}. On months already known, this rule missed by ${forecast.typicalErrorPercent}% on average.`;

export function ChangeBadge({ value }: { value: number }) {
  const Icon = value > 0 ? ArrowUpRight : value < 0 ? ArrowDownRight : ArrowRight;
  const color =
    value > 0
      ? "text-emerald-700 bg-emerald-500/10"
      : value < 0
        ? "text-amber-700 bg-amber-500/10"
        : "text-muted-foreground bg-muted";
  return (
    <span
      className={`shrink-0 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-bold font-mono ${color}`}
    >
      <Icon className="w-3 h-3" /> {formatChange(value)}
    </span>
  );
}

export function ChangeRow({ label, note, value }: { label: string; note?: string; value: number }) {
  return (
    <li className="flex items-center justify-between gap-3 py-2.5 border-b border-foreground/10 last:border-0">
      <span className="min-w-0">
        <span className="block text-sm font-medium">{label}</span>
        {note && <span className="block text-xs text-muted-foreground">{note}</span>}
      </span>
      <ChangeBadge value={value} />
    </li>
  );
}

/** Twelve months of hiring activity in the person's or college's own city. */
export function CityHiringTrend({ summary, height = 160 }: { summary: HiringSummary; height?: number }) {
  const { city } = summary;
  if (!city)
    return (
      <p className="text-sm text-muted-foreground">
        The report has no figures for this place. GLIDE does not show another city instead. Across India,
        hiring changed by {formatChange(summary.indiaChangePercent)}.
      </p>
    );
  const latest = city.series[city.series.length - 1];
  const data = [
    ...city.series.map((point) => ({
      month: point.month,
      index: point.index,
      // The dashed line starts where the published one ends.
      forecast: point === latest ? point.index : null,
    })),
    ...city.forecast.points.map((point) => ({ month: point.month, index: null, forecast: point.index })),
  ];
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-4xl font-black font-mono tracking-tighter">
            {formatChange(city.changePercent)}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            hiring in {city.name} against last year; India {formatChange(summary.indiaChangePercent)}
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          Index {latest.index.toLocaleString("en-IN")} in {monthLabel(latest.month)}
        </p>
      </div>
      <div className="mt-4 w-full" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="city-hiring" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="month"
              tickFormatter={monthLabel}
              fontSize={10}
              stroke="#6b7280"
              minTickGap={24}
            />
            <YAxis domain={["dataMin - 200", "dataMax + 100"]} width={40} fontSize={10} stroke="#6b7280" />
            <Tooltip
              labelFormatter={(month) => monthLabel(String(month))}
              formatter={(value, name) => [Number(value).toLocaleString("en-IN"), name]}
              contentStyle={{ borderRadius: "12px", border: "1px solid #e5e7eb", background: "#ffffff" }}
            />
            <Area
              type="monotone"
              name="Hiring index"
              dataKey="index"
              stroke="var(--primary)"
              strokeWidth={2}
              fill="url(#city-hiring)"
            />
            <Area
              type="monotone"
              name="Forecast"
              dataKey="forecast"
              stroke="var(--primary)"
              strokeWidth={2}
              strokeDasharray="5 5"
              fill="none"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{forecastNote(city.forecast)}</p>
    </div>
  );
}

/** Six months ahead as bars, for the dashboard. */
export function CityForecastBars({ city }: { city: NonNullable<HiringSummary["city"]> }) {
  const { points } = city.forecast;
  const values = points.map((point) => point.index);
  const low = Math.min(...values);
  const span = Math.max(1, Math.max(...values) - low);
  return (
    <>
      <ol className="flex h-36 items-end gap-2">
        {points.map((point) => (
          <li key={point.month} className="flex h-full flex-1 flex-col justify-end text-center text-[10px]">
            <span className="font-semibold">{point.index.toLocaleString("en-IN")}</span>
            <span
              className="mt-1 rounded-t-sm border-t border-dashed border-primary bg-primary/50"
              style={{ height: `${15 + (60 * (point.index - low)) / span}%` }}
            />
            <span className="mt-1 text-muted-foreground">{monthLabel(point.month)}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-[11px] text-muted-foreground">{forecastNote(city.forecast)}</p>
    </>
  );
}

export function HiringSourceNote({ source }: { source: HiringSummary["source"] }) {
  return (
    <p className="text-xs text-muted-foreground leading-relaxed">
      Source:{" "}
      <a href={source.url} target="_blank" rel="noreferrer" className="underline">
        {source.name}
      </a>
      . {source.comparison}. {source.note}
    </p>
  );
}
