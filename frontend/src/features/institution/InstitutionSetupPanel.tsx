import { useRef, useState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Download, Loader2, Plus, Save, Trash2, Upload, X } from "lucide-react";
import type { InstitutionProgramme, InstitutionSetup } from "../../lib/api/services/institutionService";
import { institutionService } from "../../lib/api/services/institutionService";
import { downloadFile } from "../../lib/downloadFile";
import { PlacementFields } from "./PlacementFields";
import { fromPlacementDraft, placementProblem, toPlacementDraft, type PlacementDraft } from "./placements";
import { useInstitutionSetup } from "./useInstitution";

const INPUT_CLASS =
  "w-full min-w-0 px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition-colors";
const SECONDARY_BUTTON =
  "px-4 py-2.5 rounded-xl border border-border bg-background text-sm font-medium flex items-center gap-2 hover:bg-muted transition-colors disabled:opacity-60";
const DURATIONS = [1, 2, 3, 4, 5];

interface ProgrammeDraft {
  key: string;
  id?: string;
  name: string;
  code: string;
  careerIds: string[];
  /** Text of one input for each year of the programme; all empty means an estimate. */
  students: string[];
  demonstration: number[] | null;
  seats: string;
  placements: PlacementDraft[];
}

function toDraft(programme: InstitutionProgramme): ProgrammeDraft {
  const provided = programme.countSource === "provided";
  return {
    key: programme.id,
    id: programme.id,
    name: programme.name,
    code: programme.code,
    careerIds: programme.careers.map((career) => career.id),
    students: programme.students.map((count) => (provided ? String(count) : "")),
    demonstration: provided ? null : programme.students,
    seats: programme.approvedSeats?.toString() ?? "",
    placements: programme.placements.map(toPlacementDraft),
  };
}

function Alert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg text-sm"
    >
      <AlertCircle className="w-5 h-5 shrink-0" />
      <p>{children}</p>
    </div>
  );
}

function Success({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="text-sm text-emerald-700 font-medium flex items-center gap-1.5">
      <CheckCircle2 className="w-4 h-4" /> {children}
    </p>
  );
}

function ProgrammeFields({
  programme,
  position,
  setup,
  onChange,
  onRemove,
}: {
  programme: ProgrammeDraft;
  position: number;
  setup: InstitutionSetup;
  onChange: (changes: Partial<ProgrammeDraft>) => void;
  onRemove: () => void;
}) {
  const label = `Programme ${position}`;
  const chosen = setup.careerOptions.filter((career) => programme.careerIds.includes(career.id));
  return (
    <fieldset className="rounded-xl border border-border bg-background/50 p-4 space-y-3">
      <legend className="sr-only">{label}</legend>
      <div className="flex items-start gap-3">
        <div className="grid flex-1 grid-cols-1 sm:grid-cols-[1fr_9rem] gap-3">
          <input
            aria-label={`${label} name`}
            placeholder="Programme name"
            maxLength={150}
            className={INPUT_CLASS}
            value={programme.name}
            onChange={(event) => onChange({ name: event.target.value })}
          />
          <input
            aria-label={`${label} short code`}
            placeholder="Short code"
            maxLength={20}
            className={INPUT_CLASS}
            value={programme.code}
            onChange={(event) => onChange({ code: event.target.value })}
          />
        </div>
        <button
          type="button"
          aria-label={`Remove ${programme.name || label}`}
          onClick={onRemove}
          className="p-2.5 rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-50 transition-colors"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {chosen.map((career) => (
          <span
            key={career.id}
            className="inline-flex items-center gap-1 rounded-full bg-primary/5 text-primary border border-primary/20 pl-3 pr-1.5 py-1 text-xs font-medium"
          >
            {career.name}
            <button
              type="button"
              aria-label={`Remove ${career.name} from ${programme.name || label}`}
              onClick={() => onChange({ careerIds: programme.careerIds.filter((id) => id !== career.id) })}
              className="p-0.5 rounded-full hover:bg-primary/10"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        <select
          aria-label={`${label} target roles`}
          value=""
          onChange={(event) => onChange({ careerIds: [...programme.careerIds, event.target.value] })}
          className="min-w-0 max-w-full text-xs px-2 py-1.5 border border-border bg-background rounded-lg"
        >
          <option value="">
            {chosen.length ? "Add target role" : "Target roles: suggest from the name"}
          </option>
          {setup.careerOptions
            .filter((career) => !programme.careerIds.includes(career.id))
            .map((career) => (
              <option key={career.id} value={career.id}>
                {career.name}
              </option>
            ))}
        </select>
      </div>

      <label className="flex items-center gap-2 text-xs text-muted-foreground">
        Length
        <select
          aria-label={`${label} length`}
          value={programme.students.length}
          onChange={(event) =>
            onChange({
              students: Array.from(
                { length: Number(event.target.value) },
                (_, index) => programme.students[index] ?? "",
              ),
            })
          }
          className="px-2 py-1.5 border border-border bg-background rounded-lg text-foreground"
        >
          {DURATIONS.map((years) => (
            <option key={years} value={years}>
              {years} year{years === 1 ? "" : "s"}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {programme.students.map((count, index) => (
          <label key={index} className="text-xs text-muted-foreground">
            Year {index + 1} students
            <input
              aria-label={`${label} year ${index + 1} students`}
              inputMode="numeric"
              placeholder={
                programme.demonstration?.[index] !== undefined
                  ? `Estimate: ${programme.demonstration[index]}`
                  : "Actual number"
              }
              className={`${INPUT_CLASS} mt-1 text-sm text-foreground`}
              value={count}
              onChange={(event) =>
                onChange({
                  students: programme.students.map((value, item) =>
                    item === index ? event.target.value : value,
                  ),
                })
              }
            />
          </label>
        ))}
      </div>
      <PlacementFields
        label={programme.name || label}
        seats={programme.seats}
        rows={programme.placements}
        onSeats={(seats) => onChange({ seats })}
        onRows={(placements) => onChange({ placements })}
      />
    </fieldset>
  );
}

function SetupForm({ setup }: { setup: InstitutionSetup }) {
  const { saveSetup } = useInstitutionSetup();
  const [shortName, setShortName] = useState(setup.shortName ?? "");
  const [total, setTotal] = useState(setup.approximateStudents?.toString() ?? "");
  const [programmes, setProgrammes] = useState<ProgrammeDraft[]>(() => setup.programmes.map(toDraft));
  const [sourceUrl, setSourceUrl] = useState(setup.placementSourceUrl ?? "");
  const [invalid, setInvalid] = useState<string | null>(null);

  const change = (key: string, changes: Partial<ProgrammeDraft>) =>
    setProgrammes((current) => current.map((item) => (item.key === key ? { ...item, ...changes } : item)));
  const add = () =>
    setProgrammes((current) => [
      ...current,
      {
        key: crypto.randomUUID(),
        name: "",
        code: "",
        careerIds: [],
        students: ["", "", "", ""],
        demonstration: null,
        seats: "",
        placements: [],
      },
    ]);
  const remove = (programme: ProgrammeDraft) => {
    if (
      programme.id &&
      !window.confirm(`Remove ${programme.name}? Its uploaded results are deleted when you save.`)
    )
      return;
    setProgrammes((current) => current.filter((item) => item.key !== programme.key));
  };

  const findProblem = () => {
    if (!/^\d+$/.test(total.trim()) || Number(total) < 1) return "Enter the approximate number of students.";
    if (programmes.length === 0) return "Add at least one programme.";
    for (const programme of programmes) {
      if (!programme.name.trim() || !programme.code.trim())
        return "Give every programme a name and short code.";
      const counts = programme.students.map((value) => value.trim());
      if (counts.some(Boolean) && !counts.every((value) => /^\d+$/.test(value)))
        return `Enter whole numbers for every year of ${programme.name}, or leave them all empty.`;
      if (programme.seats.trim() && !/^\d+$/.test(programme.seats.trim()))
        return `Enter a whole number for the approved seats of ${programme.name}.`;
      const problem = placementProblem(programme.placements, programme.name);
      if (problem) return problem;
    }
    return null;
  };

  const save = () => {
    const problem = findProblem();
    setInvalid(problem);
    if (problem) return;
    saveSetup.mutate(
      {
        shortName: shortName.trim() || null,
        approximateStudents: Number(total),
        placementSourceUrl: sourceUrl.trim() || null,
        programmes: programmes.map((programme) => ({
          id: programme.id,
          name: programme.name.trim(),
          code: programme.code.trim(),
          careerIds: programme.careerIds,
          students: programme.students.some((value) => value.trim()) ? programme.students.map(Number) : null,
          durationYears: programme.students.length,
          approvedSeats: programme.seats.trim() ? Number(programme.seats) : null,
          placements: programme.placements.map(fromPlacementDraft),
        })),
      },
      { onSuccess: (saved) => setProgrammes(saved.programmes.map(toDraft)) },
    );
  };
  const error = invalid ?? saveSetup.error?.message;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="text-sm font-semibold">
          Short name
          <input
            className={`${INPUT_CLASS} mt-1.5 font-normal`}
            maxLength={30}
            value={shortName}
            onChange={(event) => setShortName(event.target.value)}
          />
        </label>
        <label className="text-sm font-semibold">
          Approximate number of students
          <input
            className={`${INPUT_CLASS} mt-1.5 font-normal`}
            inputMode="numeric"
            value={total}
            onChange={(event) => setTotal(event.target.value)}
          />
        </label>
      </div>
      <p className="text-sm text-muted-foreground">
        Each year has two semesters. Leave the student numbers empty and GLIDE splits the approximate total:
        by approved seats when every programme has them, otherwise as a demonstration. Every page says which
        one is used.
      </p>
      <label className="block text-sm font-semibold">
        Link to your published placement results
        <input
          type="url"
          className={`${INPUT_CLASS} mt-1.5 font-normal`}
          placeholder="https://"
          value={sourceUrl}
          onChange={(event) => setSourceUrl(event.target.value)}
        />
      </label>
      <div className="space-y-4">
        {programmes.map((programme, index) => (
          <ProgrammeFields
            key={programme.key}
            programme={programme}
            position={index + 1}
            setup={setup}
            onChange={(changes) => change(programme.key, changes)}
            onRemove={() => remove(programme)}
          />
        ))}
      </div>
      <button type="button" onClick={add} className={SECONDARY_BUTTON}>
        <Plus className="w-4 h-4" /> Add programme
      </button>
      {error && <Alert>{error}</Alert>}
      <div className="pt-5 border-t border-border flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={save}
          disabled={saveSetup.isPending}
          className="h-11 px-6 rounded-xl bg-primary text-primary-foreground font-medium flex items-center gap-2 hover:bg-primary/90 disabled:opacity-70 transition-all shadow-sm"
        >
          {saveSetup.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Programmes
        </button>
        {saveSetup.isSuccess && !error && <Success>Programmes saved</Success>}
      </div>
    </div>
  );
}

function ResultsImport({ setup }: { setup: InstitutionSetup }) {
  const { uploadResults, deleteResults } = useInstitutionSetup();
  const fileInput = useRef<HTMLInputElement>(null);
  const [templateError, setTemplateError] = useState<string | null>(null);
  const busy = uploadResults.isPending || deleteResults.isPending;
  const error = templateError ?? uploadResults.error?.message ?? deleteResults.error?.message;

  const downloadTemplate = async () => {
    setTemplateError(null);
    try {
      const csv = await institutionService.getResultsTemplate();
      downloadFile(new Blob([csv], { type: "text/csv" }), "glide_cohort_results.csv");
    } catch (reason) {
      setTemplateError(reason instanceof Error ? reason.message : "The template could not be downloaded.");
    }
  };
  const upload = (file: File | undefined) => {
    if (!file) return;
    deleteResults.reset();
    uploadResults.mutate(file);
  };
  const remove = () => {
    if (!window.confirm("Remove all uploaded results and show the synthetic demonstration again?")) return;
    uploadResults.reset();
    deleteResults.mutate();
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {setup.recordedResults > 0
          ? `${setup.recordedResults} group results are stored. A new file replaces all of them.`
          : "No results uploaded. Pages show a synthetic demonstration."}{" "}
        Upload group totals only. Files with names, email addresses or registration numbers are refused, and
        each group needs at least 10 students.
      </p>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => void downloadTemplate()} className={SECONDARY_BUTTON}>
          <Download className="w-4 h-4" /> Download template
        </button>
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={busy}
          className={SECONDARY_BUTTON}
        >
          {uploadResults.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Upload className="w-4 h-4" />
          )}
          Upload results
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".csv,text/csv"
          aria-label="Results file"
          className="hidden"
          onChange={(event) => {
            upload(event.target.files?.[0]);
            // Allow the same corrected file to be chosen again.
            event.target.value = "";
          }}
        />
        {setup.recordedResults > 0 && (
          <button type="button" onClick={remove} disabled={busy} className={SECONDARY_BUTTON}>
            <Trash2 className="w-4 h-4" /> Remove results
          </button>
        )}
      </div>
      {error && <Alert>{error}</Alert>}
      {uploadResults.isSuccess && <Success>{uploadResults.data.recordedResults} results saved</Success>}
      {deleteResults.isSuccess && <Success>Results removed</Success>}
    </div>
  );
}

/** Programmes, student numbers and group results, shown in Settings for institutions. */
export function InstitutionSetupPanel() {
  const { setup, error } = useInstitutionSetup();
  if (error) return <Alert>{error}</Alert>;
  if (!setup) return <p className="text-sm text-muted-foreground">Loading programmes…</p>;
  return (
    <>
      <section className="p-6 md:p-8 rounded-2xl level-3">
        <h2 className="text-xl font-semibold mb-4">Programmes and students</h2>
        <SetupForm setup={setup} />
      </section>
      {setup.configured && (
        <section className="p-6 md:p-8 rounded-2xl level-3">
          <h2 className="text-xl font-semibold mb-4">Group results</h2>
          <ResultsImport setup={setup} />
        </section>
      )}
    </>
  );
}
