import { Plus, Trash2 } from "lucide-react";
import {
  ATS_ENTRY_SECTIONS,
  type AtsContact,
  type AtsEntry,
  type AtsEntrySection,
  type AtsResume,
} from "../../lib/api/services/atsResumeService";

const FIELD_CLASS =
  "w-full rounded-xl border border-border bg-white/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50";
const LABEL_CLASS = "block text-xs font-semibold text-muted-foreground mb-1";

const CONTACT_FIELDS: Array<{ key: Exclude<keyof AtsContact, "links">; label: string }> = [
  { key: "name", label: "Full name" },
  { key: "headline", label: "Headline" },
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone" },
  { key: "location", label: "Location" },
];

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  maxLength?: number;
}

function TextField({ label, value, onChange, rows, maxLength = 300 }: TextFieldProps) {
  return (
    <label className="block">
      <span className={LABEL_CLASS}>{label}</span>
      {rows ? (
        <textarea
          className={`${FIELD_CLASS} resize-y`}
          rows={rows}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          className={FIELD_CLASS}
          value={value}
          maxLength={maxLength}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </label>
  );
}

interface EntryEditorProps {
  title: string;
  entry: AtsEntry;
  position: number;
  onChange: (entry: AtsEntry) => void;
  onRemove: () => void;
}

function EntryEditor({ title, entry, position, onChange, onRemove }: EntryEditorProps) {
  return (
    <fieldset className="rounded-xl border border-border p-4 space-y-3">
      <legend className="sr-only">{`${title} ${position}`}</legend>
      <TextField
        label="Title line"
        value={entry.heading}
        onChange={(heading) => onChange({ ...entry, heading })}
      />
      <TextField
        label="Organisation, dates or details"
        value={entry.details}
        onChange={(details) => onChange({ ...entry, details })}
      />
      <TextField
        label="Bullet points (one per line)"
        rows={Math.min(8, Math.max(2, entry.bullets.length + 1))}
        value={entry.bullets.join("\n")}
        onChange={(text) => onChange({ ...entry, bullets: text ? text.split("\n") : [] })}
      />
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${title} ${position}`}
        className="text-xs font-semibold text-red-600 hover:underline inline-flex items-center gap-1.5"
      >
        <Trash2 className="w-3.5 h-3.5" /> Remove
      </button>
    </fieldset>
  );
}

interface AtsResumeEditorProps {
  resume: AtsResume;
  onChange: (resume: AtsResume) => void;
}

export function AtsResumeEditor({ resume, onChange }: AtsResumeEditorProps) {
  const updateContact = (changes: Partial<AtsContact>) =>
    onChange({ ...resume, contact: { ...resume.contact, ...changes } });
  const updateEntries = (section: AtsEntrySection, entries: AtsEntry[]) =>
    onChange({ ...resume, [section]: entries });

  return (
    <div className="space-y-3">
      <details open className="rounded-xl border border-border p-4">
        <summary className="cursor-pointer text-sm font-bold">Contact, summary and skills</summary>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CONTACT_FIELDS.map(({ key, label }) => (
            <TextField
              key={key}
              label={label}
              value={resume.contact[key]}
              onChange={(value) => updateContact({ [key]: value })}
            />
          ))}
          <TextField
            label="Links (separate with spaces)"
            value={resume.contact.links.join(" ")}
            maxLength={1000}
            onChange={(text) => updateContact({ links: text ? text.split(" ") : [] })}
          />
        </div>
        <div className="mt-3 space-y-3">
          <TextField
            label="Professional summary"
            rows={3}
            value={resume.summary}
            onChange={(summary) => onChange({ ...resume, summary })}
          />
          <TextField
            label="Skills (one line per group)"
            rows={3}
            value={resume.skills.join("\n")}
            onChange={(text) => onChange({ ...resume, skills: text ? text.split("\n") : [] })}
          />
        </div>
      </details>

      {ATS_ENTRY_SECTIONS.map(({ key, title }) => {
        const entries = resume[key];
        return (
          <details key={key} className="rounded-xl border border-border p-4">
            <summary className="cursor-pointer text-sm font-bold">
              {title} <span className="font-normal text-muted-foreground">({entries.length})</span>
            </summary>
            <div className="mt-4 space-y-3">
              {entries.map((entry, index) => (
                <EntryEditor
                  key={index}
                  title={title}
                  position={index + 1}
                  entry={entry}
                  onChange={(changed) =>
                    updateEntries(
                      key,
                      entries.map((item, itemIndex) => (itemIndex === index ? changed : item)),
                    )
                  }
                  onRemove={() =>
                    updateEntries(
                      key,
                      entries.filter((_, itemIndex) => itemIndex !== index),
                    )
                  }
                />
              ))}
              <button
                type="button"
                onClick={() => updateEntries(key, [...entries, { heading: "", details: "", bullets: [] }])}
                className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add to {title}
              </button>
            </div>
          </details>
        );
      })}
    </div>
  );
}
