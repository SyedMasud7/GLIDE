import { motion } from "framer-motion";
import { CheckCircle2, AlertCircle, FileText, UploadCloud, RefreshCw, Layers } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AtsResumeBuilder } from "../../features/resume/AtsResumeBuilder";
import { atsResumeService, type AtsDraft } from "../../lib/api/services/atsResumeService";
import { resumeService, type ResumeRecord } from "../../lib/api/services/resumeService";
import { useAuth } from "../../lib/useAuth";

export function ResumeIntelligence() {
  const { refreshProfiles } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [resume, setResume] = useState<any>(null);
  const [loadedDraft, setLoadedDraft] = useState<AtsDraft | null>(null);
  const [draftFailure, setDraftFailure] = useState<{ resumeId: string; message: string } | null>(null);
  const [builderResumeId, setBuilderResumeId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    resumeService
      .list()
      .then((items) => {
        setResumes(items);
        // Keep a resume that was chosen or uploaded while the list was loading.
        setResume((current: ResumeRecord | null) => current ?? items[0] ?? null);
      })
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Resume data unavailable"))
      .finally(() => setIsLoading(false));
  }, []);
  const resumeId: string | undefined = resume?.resumeId;
  useEffect(() => {
    if (!resumeId) return;
    const controller = new AbortController();
    atsResumeService
      .getDraft(resumeId, controller.signal)
      .then(setLoadedDraft)
      .catch((reason) => {
        if (controller.signal.aborted) return;
        const message = reason instanceof Error ? reason.message : "The ATS version is unavailable";
        setDraftFailure({ resumeId, message });
      });
    return () => controller.abort();
  }, [resumeId]);
  // Only use a draft that belongs to the resume currently shown.
  const draft = loadedDraft?.resumeId === resumeId ? loadedDraft : null;
  const draftError = draftFailure?.resumeId === resumeId ? draftFailure?.message : null;
  const upload = async (file?: File) => {
    if (!file) return;
    setError(null);
    setIsLoading(true);
    try {
      const uploaded = await resumeService.upload(file);
      setResumes((current) => [uploaded, ...current.filter((item) => item.resumeId !== uploaded.resumeId)]);
      setResume(uploaded);
      const analyzed = await resumeService.analyze(uploaded.resumeId);
      setResume({ ...uploaded, ...analyzed, parsedData: analyzed });
      await refreshProfiles();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Resume upload failed");
    } finally {
      setIsLoading(false);
    }
  };
  const parsed = resume?.parsedData || resume;
  const skills = parsed?.skills || [];
  const strengths = draft?.strengths ?? [];
  const keywordGaps = draft?.keywords.notFound ?? [];
  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto min-h-full relative z-0">
      <header className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 text-primary font-mono text-xs tracking-widest font-semibold mb-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 w-max"
          >
            <FileText className="w-3.5 h-3.5" /> NLP PARSING ENGINE
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-4xl font-bold tracking-tight mb-2"
          >
            Resume Intelligence
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-muted-foreground max-w-xl text-sm"
          >
            Structured analysis of your uploaded resume. GLIDE extracts skills, experience and education, and
            compares them with your target career.
          </motion.p>
        </div>
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="flex flex-wrap items-center gap-3"
        >
          {resumes.length > 1 && (
            <select
              aria-label="Select a resume"
              value={resumeId}
              onChange={(event) =>
                setResume(resumes.find((item) => item.resumeId === event.target.value) ?? null)
              }
              className="max-w-[240px] px-4 py-2.5 bg-background text-foreground border border-border rounded-full text-sm"
            >
              {resumes.map((item) => (
                <option key={item.resumeId} value={item.resumeId}>
                  {item.fileName}
                </option>
              ))}
            </select>
          )}
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.docx"
            className="hidden"
            onChange={(event) => {
              void upload(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          <button
            onClick={() => inputRef.current?.click()}
            className="px-6 py-2.5 bg-background hover:bg-muted text-foreground border border-border rounded-full font-bold transition-all shadow-sm flex items-center gap-2"
          >
            <UploadCloud className="w-4 h-4" /> Re-Scan Document
          </button>
        </motion.div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8">
        {/* Left: Document Parsing Vis */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="md:col-span-8 space-y-6"
        >
          <div className="level-3 rounded-2xl overflow-hidden relative shadow-sm h-full p-8 border border-border">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-sm font-semibold tracking-wide uppercase flex items-center gap-2">
                <Layers className="w-4 h-4 text-primary" /> Extracted Entities
              </h2>
              <div className="flex items-center gap-2 text-xs font-mono text-emerald-500 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                <RefreshCw className={`w-3 h-3 ${isLoading ? "animate-spin" : ""}`} />{" "}
                {isLoading ? "Loading analysis" : resume ? resume.analysisStatus : "No document uploaded"}
              </div>
            </div>

            {error && (
              <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}
            {!resume && !isLoading && (
              <div className="mb-8 rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                Upload a PDF or DOCX resume to run the backend parser.
              </div>
            )}

            <div className="space-y-10 relative">
              {/* Connecting Line for Timeline */}
              <div className="absolute left-6 top-8 bottom-0 w-px bg-border -z-10" />

              <div className="relative">
                <div className="absolute -left-[5px] top-1.5 w-3 h-3 rounded-full bg-primary" />
                <div className="pl-12">
                  <h3 className="text-xs font-bold text-muted-foreground tracking-widest uppercase mb-4">
                    Inferred Roles
                  </h3>
                  <div className="flex flex-wrap gap-3">
                    {(parsed?.experience || []).slice(0, 3).map((item: any, index: number) => (
                      <span
                        key={`${item.title}-${index}`}
                        className="px-4 py-2 rounded-xl bg-primary/10 border border-primary/20 text-primary text-sm font-bold"
                      >
                        {item.title || item.organisation || "Experience"}
                      </span>
                    ))}
                    {!parsed?.experience?.length && (
                      <span className="text-sm text-muted-foreground">No inferred roles yet.</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="relative">
                <div className="absolute -left-[5px] top-1.5 w-3 h-3 rounded-full bg-muted border-2 border-primary" />
                <div className="pl-12">
                  <h3 className="text-xs font-bold text-muted-foreground tracking-widest uppercase mb-4">
                    Identified Technical Skills
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {skills.map((skill: any, i: number) => (
                      <motion.span
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.5 + i * 0.1 }}
                        key={`${skill.canonicalSkill || skill.name || skill}-${i}`}
                        className="px-3 py-1.5 rounded-lg border border-border bg-card text-sm text-foreground hover:bg-muted transition-colors cursor-default"
                      >
                        {skill.canonicalSkill || skill.name || skill}
                      </motion.span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="relative">
                <div className="absolute -left-[5px] top-1.5 w-3 h-3 rounded-full bg-muted border-2 border-primary" />
                <div className="pl-12">
                  <h3 className="text-xs font-bold text-muted-foreground tracking-widest uppercase mb-4">
                    Experience Timeline
                  </h3>
                  <div className="space-y-4">
                    {(parsed?.experience || []).map((item: any, index: number) => (
                      <div
                        key={`${item.title}-${index}`}
                        className="p-4 rounded-xl border border-border bg-card"
                      >
                        <div className="font-bold mb-1">{item.title || "Experience"}</div>
                        <div className="text-xs text-muted-foreground font-mono">
                          {item.organisation || "Organisation"} • {item.dateRange || "Date range unavailable"}
                        </div>
                      </div>
                    ))}
                    {(parsed?.education || []).map((item: any, index: number) => (
                      <div
                        key={`${item.degree}-${index}`}
                        className="p-4 rounded-xl border border-border bg-card"
                      >
                        <div className="font-bold mb-1">{item.degree || item.field || "Education"}</div>
                        <div className="text-xs text-muted-foreground font-mono">
                          {item.institution || "Institution"} • {item.graduationYear || "Year unavailable"}
                        </div>
                      </div>
                    ))}
                    {!parsed?.experience?.length && !parsed?.education?.length && (
                      <p className="text-sm text-muted-foreground">
                        No experience or education entities extracted.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right: Insights */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="md:col-span-4 space-y-6 flex flex-col"
        >
          <div className="level-3 rounded-2xl p-6 border border-emerald-500/20 bg-emerald-500/5 shadow-sm relative overflow-hidden">
            <h3 className="text-sm font-bold tracking-widest text-emerald-500 uppercase mb-5 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> Structural Strengths
            </h3>
            <ul className="text-sm space-y-3">
              {strengths.map((strength, index) => (
                <li key={index} className="flex items-start gap-2 text-foreground/90">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                  {strength}
                </li>
              ))}
              {!strengths.length && (
                <li className="text-muted-foreground">Strength signals will appear after analysis.</li>
              )}
            </ul>
          </div>

          <div className="level-3 rounded-2xl p-6 border border-amber-500/20 bg-amber-500/5 shadow-sm relative overflow-hidden flex-1 flex flex-col">
            <h3 className="text-sm font-bold tracking-widest text-amber-500 uppercase mb-5 flex items-center gap-2">
              <AlertCircle className="w-4 h-4" /> Keyword Gaps
            </h3>
            <ul className="text-sm space-y-3 flex-1">
              {keywordGaps.map((gap, index) => (
                <li key={index} className="flex items-start gap-2 text-foreground/90">
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                  {gap}
                </li>
              ))}
              {!keywordGaps.length && (
                <li className="text-muted-foreground">
                  {!draft
                    ? "Keyword gaps will appear after analysis."
                    : draft.keywords.targetCareer
                      ? `Every ${draft.keywords.targetCareer} skill was found in this resume.`
                      : "Set a target career to compare its skills with this resume."}
                </li>
              )}
            </ul>
            {keywordGaps.length > 0 && (
              <p className="mt-4 text-xs text-muted-foreground">
                {draft?.keywords.targetCareer} skills not found in this resume. Add one only if you have it.
              </p>
            )}
            {draftError && resume && <p className="mt-4 text-xs text-red-600">{draftError}</p>}
            <button
              type="button"
              disabled={!draft}
              onClick={() => setBuilderResumeId(resumeId ?? null)}
              className="disabled:opacity-60 disabled:cursor-not-allowed mt-8 text-xs font-bold uppercase tracking-widest bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-500 px-4 py-3 rounded-xl hover:bg-amber-500/20 transition-colors w-full"
            >
              Generate ATS Optimized Version
            </button>
          </div>
        </motion.div>
      </div>
      {draft && builderResumeId === draft.resumeId && (
        <AtsResumeBuilder key={draft.resumeId} draft={draft} onClose={() => setBuilderResumeId(null)} />
      )}
    </div>
  );
}
