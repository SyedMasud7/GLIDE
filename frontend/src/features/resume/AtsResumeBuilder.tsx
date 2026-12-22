import { useEffect, useRef, useState } from "react";
import { AlertCircle, Download, FileText, X } from "lucide-react";
import {
  atsResumeService,
  type AtsDraft,
  type AtsExportFormat,
  type AtsResume,
} from "../../lib/api/services/atsResumeService";
import { downloadFile } from "../../lib/downloadFile";
import { AtsResumeEditor } from "./AtsResumeEditor";
import { AtsResumePreview } from "./AtsResumePreview";

const FORMATS: Array<{ format: AtsExportFormat; label: string }> = [
  { format: "docx", label: "Download DOCX" },
  { format: "pdf", label: "Download PDF" },
];

/** Remove the blank lines and links that appear while someone is typing. */
function withoutBlanks(resume: AtsResume): AtsResume {
  const cleaned = structuredClone(resume);
  cleaned.contact.links = cleaned.contact.links.filter((link) => link.trim());
  cleaned.skills = cleaned.skills.filter((line) => line.trim());
  for (const section of [
    cleaned.experience,
    cleaned.internships,
    cleaned.projects,
    cleaned.education,
    cleaned.certifications,
    cleaned.achievements,
  ]) {
    for (const entry of section) entry.bullets = entry.bullets.filter((bullet) => bullet.trim());
  }
  return cleaned;
}

function exportFileName(resume: AtsResume, format: AtsExportFormat): string {
  const name = resume.contact.name.trim().replace(/[^\p{L}\p{N}]+/gu, "_") || "GLIDE";
  return `${name}_Resume.${format}`;
}

interface AtsResumeBuilderProps {
  draft: AtsDraft;
  onClose: () => void;
}

/** Review, edit and download an ATS version. The uploaded resume is never changed. */
export function AtsResumeBuilder({ draft, onClose }: AtsResumeBuilderProps) {
  const containerRef = useRef<HTMLElement>(null);
  const [resume, setResume] = useState<AtsResume>(draft.resume);
  const [exporting, setExporting] = useState<AtsExportFormat | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    containerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const download = async (format: AtsExportFormat) => {
    setError(null);
    setExporting(format);
    try {
      const cleaned = withoutBlanks(resume);
      downloadFile(await atsResumeService.exportFile(cleaned, format), exportFileName(cleaned, format));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The resume could not be exported.");
    } finally {
      setExporting(null);
    }
  };

  const fromProfile = Object.entries(draft.sources)
    .filter(([, source]) => source !== "resume")
    .map(([section]) => section);

  return (
    <section
      ref={containerRef}
      aria-label="ATS resume builder"
      className="mt-8 scroll-mt-6 level-3 rounded-2xl p-6 md:p-8 border border-border shadow-sm"
    >
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 mb-6">
        <div>
          <h2 className="text-sm font-semibold tracking-wide uppercase flex items-center gap-2 mb-2">
            <FileText className="w-4 h-4 text-primary" /> ATS Optimized Version
          </h2>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Built only from {draft.fileName} and your GLIDE profile. Nothing has been invented or rewritten.
            Review and edit it, then download. Your original file is unchanged and this version is not saved.
          </p>
          {fromProfile.length > 0 && (
            <p className="text-xs text-muted-foreground mt-2">
              Completed from your profile: {fromProfile.join(", ")}.
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          {FORMATS.map(({ format, label }) => (
            <button
              key={format}
              type="button"
              disabled={exporting !== null}
              onClick={() => void download(format)}
              className="px-4 py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-bold inline-flex items-center gap-2 disabled:opacity-60"
            >
              <Download className="w-4 h-4" /> {exporting === format ? "Preparing…" : label}
            </button>
          ))}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ATS resume builder"
            className="p-2.5 rounded-full border border-border"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {draft.missing.length > 0 && (
        <div className="mb-6 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <h3 className="text-sm font-bold flex items-center gap-2 mb-2">
            <AlertCircle className="w-4 h-4 text-amber-500" /> Missing from your resume and profile
          </h3>
          <ul className="list-disc pl-5 text-sm space-y-1">
            {draft.missing.map((item) => (
              <li key={`${item.section}-${item.message}`}>{item.message}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <AtsResumeEditor resume={resume} onChange={setResume} />
        <div className="space-y-4">
          <AtsResumePreview resume={resume} />
          {draft.unplaced.length > 0 && (
            <details className="rounded-xl border border-border p-4 text-sm">
              <summary className="cursor-pointer font-bold">Resume text left out of this version</summary>
              <p className="text-muted-foreground mt-2 mb-2">
                GLIDE could not match these lines to a standard section. Copy in anything you want to keep.
              </p>
              {draft.unplaced.map((line, index) => (
                <p key={index}>{line}</p>
              ))}
            </details>
          )}
        </div>
      </div>
    </section>
  );
}
