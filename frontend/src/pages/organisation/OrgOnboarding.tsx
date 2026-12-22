import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronRight, ArrowRight, Building2, MapPin, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/useAuth";

export function OrgOnboarding() {
  const { organisationProfile, updateOrganisationProfile, completeOrgOnboarding } = useAuth();
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const nextStep = () => setStep((s) => Math.min(s + 1, 4));
  const saveStep = async (data: Parameters<typeof updateOrganisationProfile>[0]) => {
    setError(null);
    try {
      await updateOrganisationProfile(data);
      nextStep();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save organisation profile.");
    }
  };

  const handleComplete = () => {
    completeOrgOnboarding();
    navigate("/organisation-portal");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      <header className="px-6 py-6 flex items-center justify-between border-b border-border/50">
        <div className="font-bold text-xl tracking-tighter flex items-center gap-2">
          <span className="h-6 w-6 rounded-full bg-primary flex items-center justify-center">
            <span className="w-2 h-2 bg-background rounded-full" />
          </span>
          GLIDE for Organisations
        </div>
        <div className="text-sm font-medium text-muted-foreground">Step {step} of 4</div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-2xl w-full">
          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}
          <AnimatePresence mode="wait">
            {step === 1 && (
              <BasicInfoStep
                key="step1"
                initialName={organisationProfile?.name}
                initialType={organisationProfile?.type}
                onNext={saveStep}
              />
            )}
            {step === 2 && (
              <DetailsStep
                key="step2"
                isInstitution={organisationProfile?.type === "Institution"}
                initialIndustry={organisationProfile?.industry}
                initialSize={organisationProfile?.size}
                initialLocation={organisationProfile?.location}
                onNext={saveStep}
              />
            )}
            {step === 3 && <GoalsStep key="step3" onNext={saveStep} />}
            {step === 4 && <CompletionStep key="step4" onComplete={handleComplete} />}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

type OrganisationType = "Business" | "Employer" | "Institution";

function normalizeOrganisationType(value?: string): OrganisationType {
  const normalized = value?.toLowerCase();
  if (normalized === "employer") return "Employer";
  if (normalized === "institution") return "Institution";
  return "Business";
}

function BasicInfoStep({
  initialName,
  initialType,
  onNext,
}: {
  initialName?: string;
  initialType?: string;
  onNext: (data: { name: string; type: OrganisationType }) => Promise<void>;
}) {
  const [name, setName] = useState(initialName || "");
  const [type, setType] = useState<OrganisationType>(normalizeOrganisationType(initialType));

  const types: Array<{ id: OrganisationType; label: string }> = [
    { id: "Business", label: "Business" },
    { id: "Employer", label: "Employer" },
    { id: "Institution", label: "Institution" },
  ];

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
      <h1 className="text-3xl font-bold tracking-tight mb-2">Set up your Organisation</h1>
      <p className="text-muted-foreground mb-8">Basic details to personalize your workspace.</p>

      <div className="space-y-6 mb-8">
        <div>
          <label className="block text-sm font-medium mb-1">Organisation Name</label>
          <input
            type="text"
            className="w-full px-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="e.g. Acme Corp"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Organisation Type</label>
          <div className="grid grid-cols-3 gap-3">
            {types.map((t) => (
              <div
                key={t.id}
                onClick={() => setType(t.id)}
                className={`p-4 border rounded-xl text-center cursor-pointer transition-colors ${type === t.id ? "border-primary bg-primary/5 text-primary font-medium" : "border-border bg-card hover:border-primary/50"}`}
              >
                {t.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      <button
        onClick={() => void onNext({ name, type })}
        disabled={!name.trim()}
        className="h-10 px-6 rounded-md bg-primary text-primary-foreground font-medium flex items-center gap-2 disabled:opacity-50"
      >
        Continue <ChevronRight className="w-4 h-4" />
      </button>
    </motion.div>
  );
}

function DetailsStep({
  isInstitution,
  initialIndustry,
  initialSize,
  initialLocation,
  onNext,
}: {
  isInstitution: boolean;
  initialIndustry?: string;
  initialSize?: string;
  initialLocation?: string;
  onNext: (data: { industry: string; size: string; location: string }) => Promise<void>;
}) {
  const [industry, setIndustry] = useState(initialIndustry || "");
  const [size, setSize] = useState(initialSize || "50-200");
  const [location, setLocation] = useState(initialLocation || "");

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
      <h1 className="text-3xl font-bold tracking-tight mb-2">Organisation Details</h1>
      <p className="text-muted-foreground mb-8">Tell us a bit more about your organisation.</p>

      <div className="space-y-5 mb-8">
        <div>
          <label htmlFor="org-industry" className="block text-sm font-medium mb-1">
            Industry
          </label>
          <div className="relative">
            <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              id="org-industry"
              type="text"
              className="w-full pl-9 pr-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            {isInstitution ? "Number of Students" : "Company Size"}
          </label>
          <div className="relative">
            <Users className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <select
              className="w-full pl-9 pr-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary appearance-none"
              value={size}
              onChange={(e) => setSize(e.target.value)}
            >
              <option>1-10</option>
              <option>11-50</option>
              <option>50-200</option>
              <option>201-1000</option>
              <option>1000+</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Location</label>
          <div className="relative">
            <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              className="w-full pl-9 pr-3 py-2 bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="City, e.g. Bengaluru"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
        </div>
      </div>

      <button
        onClick={() => void onNext({ industry, size, location })}
        disabled={!industry.trim() || !location.trim()}
        className="h-10 px-6 rounded-md bg-primary text-primary-foreground font-medium flex items-center gap-2 disabled:opacity-50"
      >
        Continue <ChevronRight className="w-4 h-4" />
      </button>
    </motion.div>
  );
}

function GoalsStep({ onNext }: { onNext: (data: { goals: string[] }) => Promise<void> }) {
  const [selected, setSelected] = useState<string[]>([]);

  const allGoals = [
    "Hire early talent",
    "Upskill existing workforce",
    "Identify skill gaps",
    "Plan for future role demand",
    "Enhance employer branding",
    "Diversify talent pipeline",
  ];

  const toggle = (goal: string) => {
    setSelected((prev) => (prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]));
  };

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
      <h1 className="text-3xl font-bold tracking-tight mb-2">Primary Objectives</h1>
      <p className="text-muted-foreground mb-8">What are you hoping to achieve with GLIDE?</p>

      <div className="grid grid-cols-2 gap-3 mb-8">
        {allGoals.map((goal) => (
          <div
            key={goal}
            onClick={() => toggle(goal)}
            className={`px-4 py-3 border rounded-lg cursor-pointer transition-colors ${selected.includes(goal) ? "border-primary bg-primary/5 text-primary font-medium" : "border-border bg-card hover:border-primary/50"}`}
          >
            {goal}
          </div>
        ))}
      </div>

      <button
        onClick={() => void onNext({ goals: selected })}
        disabled={selected.length === 0}
        className="h-10 px-6 rounded-md bg-primary text-primary-foreground font-medium flex items-center gap-2 disabled:opacity-50"
      >
        Continue <ChevronRight className="w-4 h-4" />
      </button>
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
      <h2 className="text-3xl font-bold mb-4">Workspace Ready</h2>
      <p className="text-muted-foreground mb-8 max-w-md">Your Organisation Command Center is ready to go.</p>

      <button
        onClick={onComplete}
        className="h-12 px-8 rounded-full bg-primary text-primary-foreground font-medium flex items-center gap-2 hover:bg-primary/90 transition-transform hover:scale-105 active:scale-95"
      >
        Go to Command Center <ArrowRight className="w-4 h-4" />
      </button>
    </motion.div>
  );
}
