import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { GraduationCap } from "lucide-react";
import { Link } from "react-router-dom";
import type { InstitutionAnalytics, Severity } from "../../lib/api/services/institutionService";
import { CARD_CLASS, semesters } from "./display";
import { useInstitutionAnalytics } from "./useInstitution";

const FILTER_CLASS =
  "min-w-0 max-w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary";

const SEVERITY_CLASS: Record<Severity, string> = {
  Critical: "text-red-600 bg-red-100 border-red-200",
  High: "text-orange-600 bg-orange-100 border-orange-200",
  Moderate: "text-yellow-700 bg-yellow-100 border-yellow-200",
  Healthy: "text-green-700 bg-green-100 border-green-200",
};

export function SeverityBadge({ severity }: { severity: Severity | null }) {
  if (!severity) return <span className="text-xs text-muted-foreground">No results</span>;
  return (
    <span
      className={`shrink-0 text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-sm border ${SEVERITY_CLASS[severity]}`}
    >
      {severity}
    </span>
  );
}

export function SourceBadge({ analytics }: { analytics: InstitutionAnalytics }) {
  return (
    <span className="bg-primary/5 text-primary text-[10px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider border border-primary/20">
      {analytics.resultSource === "recorded" ? "Institution results" : "Synthetic demonstration"}
    </span>
  );
}

export function StatCard({
  title,
  value,
  note,
  icon,
}: {
  title: string;
  value: string;
  note?: string;
  icon: ReactNode;
}) {
  return (
    <div className={CARD_CLASS}>
      <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
        {icon}
      </div>
      <div className="text-2xl font-bold mb-1">{value}</div>
      <div className="text-sm font-medium">{title}</div>
      {note && <div className="text-xs text-muted-foreground mt-1">{note}</div>}
    </div>
  );
}

/** A level out of 100 with a marker at the level the target roles ask for. */
export function LevelBar({ level, required }: { level: number | null; required?: number | null }) {
  return (
    <div className="w-full h-1.5 bg-muted rounded-full relative overflow-hidden">
      <div className="absolute inset-y-0 left-0 bg-primary opacity-80" style={{ width: `${level ?? 0}%` }} />
      {required != null && (
        <div className="absolute inset-y-0 w-1 bg-orange-400" style={{ left: `calc(${required}% - 4px)` }} />
      )}
    </div>
  );
}

function Message({ children }: { children: ReactNode }) {
  return (
    <div className="p-8 max-w-xl mx-auto min-h-64 flex flex-col items-center justify-center text-center gap-4">
      {children}
    </div>
  );
}

/** Heading, filters and data notice shared by every higher-education page. */
export function InstitutionPage({
  section,
  title,
  description,
  children,
}: {
  section: string;
  title?: string;
  description: string;
  children: (analytics: InstitutionAnalytics) => ReactNode;
}) {
  const { analytics, error, needsSetup, isUpdating, programmeId, year, isFiltered, setFilter, clearFilters } =
    useInstitutionAnalytics();

  if (needsSetup)
    return (
      <Message>
        <GraduationCap className="w-12 h-12 text-primary" />
        <h1 className="text-2xl font-bold">Add your programmes</h1>
        <p className="text-muted-foreground">
          Enter your programmes and approximate number of students once. Every page in this portal then uses
          them.
        </p>
        <Link
          to="/organisation-portal/settings"
          className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
        >
          Open Settings
        </Link>
      </Message>
    );
  if (error)
    return (
      <Message>
        <h1 className="text-2xl font-bold">Analysis unavailable</h1>
        <p className="text-muted-foreground" role="alert">
          {error}
        </p>
        {isFiltered && (
          <button onClick={clearFilters} className="px-5 py-2.5 rounded-xl border border-border font-medium">
            Clear filters
          </button>
        )}
      </Message>
    );
  if (!analytics)
    return (
      <Message>
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-muted-foreground">Loading student analysis…</p>
      </Message>
    );

  const chosen = analytics.programmeOptions.filter((item) => !programmeId || item.id === programmeId);
  const years = Array.from({ length: Math.max(...chosen.map((item) => item.durationYears)) }, (_, index) =>
    String(index + 1),
  );

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full" aria-busy={isUpdating}>
      <header className="mb-6">
        <div className="flex flex-wrap items-center gap-3 mb-2">
          <span className="text-sm font-medium text-primary uppercase tracking-wider">{section}</span>
          <SourceBadge analytics={analytics} />
        </div>
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-3xl md:text-4xl font-bold tracking-tight"
        >
          {title ??
            [analytics.name, analytics.shortName && `(${analytics.shortName})`].filter(Boolean).join(" ")}
        </motion.h1>
        <p className="text-muted-foreground mt-2 max-w-3xl text-lg">{description}</p>
        {!title && (
          <p className="text-sm text-muted-foreground mt-1">
            {analytics.location && `${analytics.location} • `}About{" "}
            {analytics.approximateStudents.toLocaleString()} students in total
          </p>
        )}
      </header>

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <select
          aria-label="Programme"
          value={programmeId}
          onChange={(event) => setFilter("programme", event.target.value)}
          className={FILTER_CLASS}
        >
          <option value="">All programmes</option>
          {analytics.programmeOptions.map((programme) => (
            <option key={programme.id} value={programme.id}>
              {programme.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Year"
          value={year}
          onChange={(event) => setFilter("year", event.target.value)}
          className={FILTER_CLASS}
        >
          <option value="">All years</option>
          {years.map((value) => (
            <option key={value} value={value}>
              Year {value} ({semesters(Number(value)).toLowerCase()})
            </option>
          ))}
        </select>
        {isFiltered && (
          <button onClick={clearFilters} className="px-3 py-2 text-sm font-medium text-primary">
            Clear filters
          </button>
        )}
      </div>
      <p className="mb-8 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-primary">
        {analytics.notice}
      </p>

      <div className={`transition-opacity ${isUpdating ? "opacity-60" : ""}`}>{children(analytics)}</div>
    </div>
  );
}
