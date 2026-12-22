import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  UploadCloud,
  FileText,
  ChevronRight,
  ArrowRight,
  Compass,
  Target,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/useAuth";
import { DEGREES, DOMAINS } from "../../lib/data/taxonomy";
import { resumeService } from "../../lib/api/services/resumeService";

export function Onboarding() {
  const { individualProfile, updateIndividualProfile, refreshProfiles, completeIndividualOnboarding } =
    useAuth();
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const nextStep = () => setStep((s) => Math.min(s + 1, 7));

  const saveStep = async (updates: Parameters<typeof updateIndividualProfile>[0]) => {
    setError(null);
    try {
      await updateIndividualProfile(updates);
      nextStep();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save your profile. Please try again.");
    }
  };

  const handleComplete = () => {
    completeIndividualOnboarding();
    navigate("/dashboard");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      <header className="px-6 py-6 flex items-center justify-between border-b border-border/50">
        <div className="font-bold text-xl tracking-tighter flex items-center gap-2">
          <span className="h-6 w-6 rounded-full bg-primary flex items-center justify-center">
            <span className="w-2 h-2 bg-background rounded-full" />
          </span>
          GLIDE
        </div>
        <div className="text-sm font-medium text-muted-foreground">Step {step} of 7</div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-2xl w-full">
          {error && (
            <p className="mb-4 text-sm text-red-600" role="alert">
              {error}
            </p>
          )}
          <AnimatePresence mode="wait">
            {step === 1 && (
              <ProfileStep
                key="step1"
                initialName={individualProfile?.name}
                onNext={(name) => saveStep({ name })}
              />
            )}
            {step === 2 && <JourneyStep key="step2" onNext={(journey) => saveStep({ journey })} />}
            {step === 3 && <AcademicStep key="step3" onNext={(major) => saveStep({ major })} />}
            {step === 4 && (
              <InterestsStep
                key="step4"
                onNext={(interests, careerDomain) => saveStep({ interests, careerDomain })}
              />
            )}
            {step === 5 && (
              <ResumeStep
                key="step5"
                onNext={async (file) => {
                  if (file) {
                    const uploaded = await resumeService.upload(file);
                    await resumeService.analyze(uploaded.resumeId);
                    await refreshProfiles();
                  }
                  nextStep();
                }}
              />
            )}
            {step === 6 && <AnalysisStep key="step6" onNext={nextStep} />}
            {step === 7 && <CompletionStep key="step7" onComplete={handleComplete} />}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

function ProfileStep({
  initialName,
  onNext,
}: {
  initialName?: string;
  onNext: (name: string) => Promise<void>;
}) {
  const [name, setName] = useState(initialName || "");

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
      <h1 className="text-3xl font-bold tracking-tight mb-2">Let's build your intelligence profile</h1>
      <p className="text-muted-foreground mb-8">Basic details to personalize your career insights.</p>

      <div className="space-y-4 mb-8">
        <div>
          <label className="block text-sm font-medium mb-1">Full Name</label>
          <input
            type="text"
            className="w-full px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="e.g. Jane Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
      </div>

      <button
        onClick={() => onNext(name)}
        className="h-10 px-6 rounded-md bg-primary text-primary-foreground font-medium flex items-center gap-2"
      >
        Continue <ChevronRight className="w-4 h-4" />
      </button>
    </motion.div>
  );
}

function JourneyStep({ onNext }: { onNext: (journey: string) => Promise<void> }) {
  const journeys = [
    { id: "target", title: "I know my target career", icon: Target },
    { id: "discover", title: "Help me discover a career", icon: Compass },
    { id: "change", title: "I'm changing careers", icon: RefreshCw },
    { id: "start", title: "I have little/no experience", icon: Sparkles },
  ];

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
      <h1 className="text-3xl font-bold tracking-tight mb-2">Where are you right now?</h1>
      <p className="text-muted-foreground mb-8">This helps us tailor your insights and recommendations.</p>

      <div className="grid sm:grid-cols-2 gap-4 mb-8">
        {journeys.map((journey) => (
          <div
            key={journey.id}
            onClick={() => onNext(journey.title)}
            className="flex items-start gap-4 p-4 border border-border rounded-xl bg-card hover:border-primary cursor-pointer transition-colors group"
          >
            <div className="p-2 bg-primary/10 rounded-lg text-primary group-hover:scale-110 transition-transform">
              <journey.icon className="w-5 h-5" />
            </div>
            <div className="font-medium mt-1.5">{journey.title}</div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

function AcademicStep({ onNext }: { onNext: (major: string) => Promise<void> }) {
  const [major, setMajor] = useState("");

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
      <h1 className="text-3xl font-bold tracking-tight mb-2">Academic Background</h1>
      <p className="text-muted-foreground mb-8">What are you currently studying or have completed?</p>

      <div className="space-y-4 mb-8">
        <div>
          <label className="block text-sm font-medium mb-1">Major / Degree</label>
          <input
            type="text"
            className="w-full px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="e.g. Civil Engineering, MBA, B.Com"
            list="degree-suggestions"
            aria-label="Major / Degree"
            value={major}
            onChange={(e) => setMajor(e.target.value)}
          />
          <datalist id="degree-suggestions">
            {DEGREES.map((degree) => (
              <option key={degree} value={degree} />
            ))}
          </datalist>
        </div>
      </div>

      <button
        onClick={() => onNext(major)}
        className="h-10 px-6 rounded-md bg-primary text-primary-foreground font-medium flex items-center gap-2"
      >
        Continue <ChevronRight className="w-4 h-4" />
      </button>
    </motion.div>
  );
}

function InterestsStep({ onNext }: { onNext: (interests: string[], careerDomain: string) => Promise<void> }) {
  const [selected, setSelected] = useState<string[]>([]);

  const toggle = (interest: string) => {
    setSelected((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest],
    );
  };

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
      <h1 className="text-3xl font-bold tracking-tight mb-2">Career Domains</h1>
      <p className="text-muted-foreground mb-8">Select the broad domains you are targeting.</p>

      <div className="grid grid-cols-2 gap-3 mb-8">
        {DOMAINS.map((domain) => (
          <div
            key={domain}
            onClick={() => toggle(domain)}
            className={`px-4 py-3 border rounded-lg cursor-pointer transition-colors ${selected.includes(domain) ? "border-primary bg-primary/10 text-primary" : "border-border bg-card hover:border-primary/50"}`}
          >
            {domain}
          </div>
        ))}
      </div>

      <button
        onClick={() => onNext(selected, selected[0] || "Other")}
        disabled={selected.length === 0}
        className="h-10 px-6 rounded-md bg-primary text-primary-foreground font-medium flex items-center gap-2 disabled:opacity-50"
      >
        Continue <ChevronRight className="w-4 h-4" />
      </button>
    </motion.div>
  );
}

function ResumeStep({ onNext }: { onNext: (file?: File) => Promise<void> }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chooseFile = (nextFile?: File) => {
    if (!nextFile) return;
    setError(null);
    setFile(nextFile);
  };

  const process = async () => {
    setIsProcessing(true);
    setError(null);
    try {
      await onNext(file || undefined);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Resume processing failed. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
      <h1 className="text-3xl font-bold tracking-tight mb-2">Upload Resume (Optional)</h1>
      <p className="text-muted-foreground mb-8">
        GLIDE will identify your unique strengths, transferrable skills, and potential.
      </p>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="sr-only"
        onChange={(event) => chooseFile(event.target.files?.[0])}
      />
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") inputRef.current?.click();
        }}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          chooseFile(event.dataTransfer.files?.[0]);
        }}
        className="border-2 border-dashed border-border rounded-xl p-12 flex flex-col items-center justify-center text-center bg-card/50 hover:bg-card hover:border-primary/50 transition-colors cursor-pointer mb-8"
      >
        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
          <UploadCloud className="w-6 h-6 text-primary" />
        </div>
        <p className="font-medium text-foreground mb-1">
          {file ? file.name : "Click to upload or drag and drop"}
        </p>
        <p className="text-sm text-muted-foreground">PDF or DOCX (max 10MB)</p>
      </div>

      {error && (
        <p className="mb-4 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
      <button
        onClick={() => void process()}
        disabled={isProcessing}
        className="h-10 px-6 rounded-md bg-primary text-primary-foreground font-medium flex items-center gap-2 disabled:opacity-50"
      >
        {isProcessing ? "Processing..." : "Process Information"} <ChevronRight className="w-4 h-4" />
      </button>
    </motion.div>
  );
}

function AnalysisStep({ onNext }: { onNext: () => void }) {
  // The analysis already finished during upload; this step is a short transition.
  const onNextRef = useRef(onNext);
  useEffect(() => {
    onNextRef.current = onNext;
  });
  useEffect(() => {
    const timer = setTimeout(() => onNextRef.current(), 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      className="flex flex-col items-center text-center py-12"
    >
      <div className="relative w-24 h-24 mb-8">
        <div className="absolute inset-0 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center">
          <FileText className="w-8 h-8 text-primary animate-pulse" />
        </div>
      </div>
      <h2 className="text-2xl font-bold mb-2">Extracting Intelligence</h2>
      <p className="text-muted-foreground">Mapping your capabilities against career requirements...</p>
    </motion.div>
  );
}

function CompletionStep({ onComplete }: { onComplete: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center text-center py-12"
    >
      <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-500 flex items-center justify-center mb-6">
        <Check className="w-8 h-8" />
      </div>
      <h2 className="text-3xl font-bold mb-4">Your Profile is Ready</h2>
      <p className="text-muted-foreground mb-8 max-w-md">
        We've mapped out potential pathways based on your unique background.
      </p>

      <button
        onClick={onComplete}
        className="h-12 px-8 rounded-full bg-primary text-primary-foreground font-medium flex items-center gap-2 hover:bg-primary/90 transition-transform hover:scale-105 active:scale-95"
      >
        Go to Dashboard <ArrowRight className="w-4 h-4" />
      </button>
    </motion.div>
  );
}
