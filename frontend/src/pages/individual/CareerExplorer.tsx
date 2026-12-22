import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Briefcase, TrendingUp, AlertTriangle, ChevronRight, CheckCircle2, Target, Info } from "lucide-react";
import { CursorGlow } from "../../components/effects/CursorGlow";
import { useAuth } from "../../lib/useAuth";
import { careerService } from "../../lib/api/services/careerService";
import { ChooseTargetCareer } from "../../components/ChooseTargetCareer";
import type { Career, CareerContext } from "../../types/domain";
import { formatPercent } from "../../lib/format";

export function CareerExplorer() {
  const { profile } = useAuth();
  const userProfile = profile as any;
  const targetCareer = userProfile?.targetCareer;
  const careerDomain = userProfile?.careerDomain;
  const skills = userProfile?.skills;
  const [careers, setCareers] = useState<Career[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [strategy, setStrategy] = useState<{
    careerId: string;
    loading: boolean;
    steps: any[];
    error?: string;
  } | null>(null);

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      setError(null);
      if (!targetCareer) return;
      const context: CareerContext = {
        skills: skills || [],
        targetCareer,
        careerDomain,
      };

      try {
        const results = await careerService.getCareerRecommendations(context);
        setCareers(results);
        setSelectedId(results[0]?.id || null);
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : "Career recommendations unavailable");
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, [targetCareer, careerDomain, skills]);

  const selectedCareer = careers.find((c) => c.id === selectedId) || careers[0];
  const activeStrategy = strategy?.careerId === selectedCareer?.id ? strategy : null;

  const generateStrategy = async () => {
    const careerId = selectedCareer.id;
    setStrategy({ careerId, loading: true, steps: [] });
    try {
      const pathway = await careerService.getCareerPathway({
        targetCareer: selectedCareer.role,
        skills: skills || [],
      });
      const steps = pathway.steps.map((step: any, index: number) => ({
        step: index + 1,
        title: step.title,
        description: step.description,
      }));
      setStrategy((current) =>
        current?.careerId === careerId ? { careerId, loading: false, steps } : current,
      );
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Pathway unavailable";
      setStrategy((current) =>
        current?.careerId === careerId ? { careerId, loading: false, steps: [], error: message } : current,
      );
    }
  };

  if (!targetCareer) return <ChooseTargetCareer />;
  if (isLoading) {
    return <div className="p-8">Loading recommendations...</div>;
  }
  if (error || !selectedCareer) {
    return (
      <div className="p-8 text-sm text-muted-foreground">
        {error || "No career recommendations were returned for this profile yet."}
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto min-h-full relative z-0">
      {/* Background Depth */}
      <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-primary/5 blur-[100px] rounded-full pointer-events-none -z-10" />

      <header className="mb-10">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-2 text-primary font-mono text-xs tracking-widest font-semibold mb-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 w-max"
        >
          <Target className="w-3.5 h-3.5" /> PATHFINDER
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-3xl md:text-4xl font-bold tracking-tight mb-2"
        >
          Career Explorer
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-muted-foreground max-w-xl text-sm"
        >
          Simulate the impact of acquiring new skills. Compare roles to find your optimal path with the
          strongest profile match.
        </motion.p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Left Sidebar: List */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-4 space-y-3"
        >
          {careers.map((career, i) => (
            <CareerListItem
              key={career.id}
              career={career}
              isSelected={selectedId === career.id}
              onClick={() => setSelectedId(career.id)}
              delay={0.4 + i * 0.1}
            />
          ))}
        </motion.div>

        {/* Right Main: Detailed Comparison */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-8"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedCareer.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3, type: "spring" }}
              className="level-3 rounded-2xl p-8 h-full flex flex-col relative overflow-hidden"
            >
              <div className="absolute -top-32 -right-32 w-64 h-64 bg-primary/10 blur-[80px] rounded-full pointer-events-none" />
              <CursorGlow />

              <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-8 relative z-10">
                <div>
                  <h2 className="text-2xl md:text-3xl font-bold mb-3">{selectedCareer.role}</h2>
                  <div className="flex items-center gap-3 text-sm">
                    <span className="flex items-center gap-1.5 text-emerald-500 font-medium bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                      <TrendingUp className="w-4 h-4" />{" "}
                      {selectedCareer.growth ? `${selectedCareer.growth} Growth` : selectedCareer.domain}
                    </span>
                    {selectedCareer.openings && (
                      <span className="flex items-center gap-1.5 text-muted-foreground font-medium">
                        <Briefcase className="w-4 h-4" /> {selectedCareer.openings} Openings
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end">
                  <div className="relative flex items-center justify-center w-24 h-24">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="45" fill="none" stroke="var(--border)" strokeWidth="3" />
                      <motion.circle
                        cx="50"
                        cy="50"
                        r="45"
                        fill="none"
                        stroke="var(--primary)"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeDasharray="283"
                        initial={{ strokeDashoffset: 283 }}
                        animate={{ strokeDashoffset: 283 - 283 * ((selectedCareer.matchScore || 0) / 100) }}
                        transition={{ duration: 1.5, delay: 0.5, ease: "easeOut" }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-bold font-mono">{selectedCareer.matchScore || 0}</span>
                      <span className="text-[9px] uppercase tracking-widest text-muted-foreground mt-0.5 font-semibold">
                        Match
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* WHY THIS MATCH? */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                className="mb-10 bg-primary/5 border border-primary/20 rounded-xl p-5 relative z-10"
              >
                <div className="flex items-start gap-3">
                  <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-semibold mb-1 text-primary">Why This Match?</h4>
                    <p className="text-sm text-foreground/80 leading-relaxed">{selectedCareer.whyMatch}</p>
                  </div>
                </div>
              </motion.div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10 flex-1">
                {/* Matched Skills */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold tracking-widest text-muted-foreground uppercase flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-primary" /> Aligned Proficiencies
                  </h3>
                  <ul className="space-y-3">
                    {selectedCareer.matchedSkills?.map((skill, i) => (
                      <motion.li
                        key={skill}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.7 + i * 0.1 }}
                        className="flex items-center gap-3 p-3 rounded-xl bg-primary/5 border border-primary/10 text-sm font-medium"
                      >
                        <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                        {skill}
                      </motion.li>
                    ))}
                    {!selectedCareer.matchedSkills?.length && (
                      <li className="text-sm text-muted-foreground">
                        No matching skills in your profile yet.
                      </li>
                    )}
                  </ul>
                </div>

                {/* Missing Skills */}
                <div className="space-y-4">
                  <h3 className="text-sm font-bold tracking-widest text-muted-foreground uppercase flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-500" /> Target Gaps
                  </h3>
                  <ul className="space-y-3">
                    {selectedCareer.missingSkills?.map((skill, i) => (
                      <motion.li
                        key={skill}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.8 + i * 0.1 }}
                        className="flex items-center justify-between p-3 rounded-xl bg-amber-500/5 border border-amber-500/10 text-sm font-medium"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          {skill}
                        </div>
                        <span className="text-[10px] uppercase font-bold tracking-widest text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded">
                          Required
                        </span>
                      </motion.li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Career Pathway Visualization */}
              <div className="mt-10 relative z-10">
                <h3 className="text-sm font-bold tracking-widest text-muted-foreground uppercase flex items-center gap-2 mb-6">
                  <Target className="w-4 h-4 text-primary" /> Recommended Pathway
                </h3>
                {!activeStrategy?.steps.length && (
                  <p className="text-sm text-muted-foreground">
                    {activeStrategy?.loading
                      ? "Building pathway…"
                      : activeStrategy?.error ||
                        `Select Generate Strategy to build a step-by-step pathway for ${selectedCareer.role}.`}
                  </p>
                )}
                <div className="relative">
                  {Boolean(activeStrategy?.steps.length) && (
                    <div className="absolute left-[15px] top-4 bottom-4 w-px bg-border z-0" />
                  )}
                  <div className="space-y-6">
                    {activeStrategy?.steps.map((step: any, i: number) => (
                      <motion.div
                        key={step.step}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.9 + i * 0.1 }}
                        className="relative z-10 flex gap-4"
                      >
                        <div className="w-8 h-8 rounded-full bg-background border border-primary flex items-center justify-center text-primary font-bold text-xs shrink-0 z-10">
                          {step.step}
                        </div>
                        <div className="pt-1.5">
                          <h4 className="text-sm font-semibold">{step.title}</h4>
                          <p className="text-sm text-muted-foreground mt-1">{step.description}</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 relative z-10">
                <div className="text-sm text-muted-foreground">
                  Match Level: <strong className="text-foreground">{selectedCareer.confidence}</strong>
                </div>
                <button
                  onClick={() => void generateStrategy()}
                  disabled={activeStrategy?.loading}
                  className="w-full sm:w-auto px-6 py-2.5 bg-foreground text-background hover:bg-foreground/90 rounded-lg font-medium transition-all flex items-center justify-center gap-2 group"
                >
                  Generate Strategy{" "}
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}

function CareerListItem({ career, isSelected, onClick, delay }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      onClick={onClick}
      className={`p-4 rounded-xl border transition-all cursor-pointer relative overflow-hidden group
        ${
          isSelected
            ? "border-primary bg-primary/5"
            : "border-border level-2 hover:border-border/80 hover:bg-muted"
        }`}
    >
      {isSelected && (
        <motion.div layoutId="activeIndicator" className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />
      )}

      <div className="flex justify-between items-start mb-3">
        <div>
          <h3
            className={`font-semibold ${isSelected ? "text-foreground" : "text-foreground/80 group-hover:text-foreground transition-colors"}`}
          >
            {career.role}
          </h3>
          <div className="text-xs text-muted-foreground flex items-center gap-3 mt-1">
            <span>{career.domain}</span>
            <span className="text-emerald-500 font-medium">{career.growth}</span>
          </div>
        </div>
        <div className="flex flex-col items-end">
          <div
            className={`text-lg font-bold font-mono ${isSelected ? "text-primary" : "text-muted-foreground group-hover:text-primary transition-colors"}`}
          >
            {formatPercent(career.matchScore)}
          </div>
        </div>
      </div>

      {career.missingSkills && career.missingSkills.length > 0 && (
        <div>
          <div className="flex flex-wrap gap-2">
            {career.missingSkills.slice(0, 2).map((skill: string) => (
              <span
                key={skill}
                className={`px-2 py-1 border rounded text-[10px] font-semibold tracking-widest uppercase
                 ${isSelected ? "bg-background border-primary/20 text-foreground/80" : "bg-muted border-border text-muted-foreground"}
               `}
              >
                {skill}
              </span>
            ))}
            {career.missingSkills.length > 2 && (
              <span className="px-2 py-1 border border-transparent text-[10px] font-semibold tracking-widest uppercase text-muted-foreground">
                +{career.missingSkills.length - 2}
              </span>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
