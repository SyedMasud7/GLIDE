import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../lib/useAuth";
import { ArrowRight, Route, ChevronDown, ChevronUp, BookOpen, Clock, Activity, Target } from "lucide-react";
import { careerService } from "../../lib/api/services/careerService";
import { ChooseTargetCareer } from "../../components/ChooseTargetCareer";
import type { CareerContext } from "../../types/domain";
import { formatPercent } from "../../lib/format";

export function CareerPathways() {
  const { profile, individualSession } = useAuth();
  const userProfile = profile as any;
  const accountId = individualSession?.accountId || "default";
  const targetCareer = userProfile?.targetCareer;
  const careerDomain = userProfile?.careerDomain;
  const skills = userProfile?.skills;

  const [pathwayData, setPathwayData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // Persist expanded step for UX convenience
  const [expandedStep, setExpandedStep] = useState<number | null>(() => {
    const saved = localStorage.getItem(`glide_pathway_expanded_${accountId}`);
    return saved !== null ? parseInt(saved, 10) : 1; // Default to Near-Term Target (index 1)
  });

  useEffect(() => {
    if (expandedStep !== null) {
      localStorage.setItem(`glide_pathway_expanded_${accountId}`, expandedStep.toString());
    } else {
      localStorage.removeItem(`glide_pathway_expanded_${accountId}`);
    }
  }, [expandedStep, accountId]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!targetCareer) return;
      setError(null);
      const context: CareerContext = {
        skills: skills || [],
        targetCareer,
        careerDomain,
      };
      const data = await careerService.getCareerPathway(context);
      if (cancelled) return;

      const uiSteps = data.steps.map((step: any, index: number) => ({
        title: step.title,
        role: data.title,
        desc: step.description,
        status: index === 0 ? "current" : index === 1 ? "next" : "future",
        // Only today's readiness is known; later stages have no calculated score.
        readiness: index === 0 ? data.currentReadiness : null,
        details: step.description,
        missingSkills: step.requirements,
        actions: step.milestones.map((milestone: any) => milestone.label),
        time: step.duration,
      }));
      setPathwayData({ domain: data.domain || careerDomain || "", steps: uiSteps });
    }
    load().catch((reason) => {
      if (!cancelled) setError(reason instanceof Error ? reason.message : "Career pathway unavailable");
    });
    return () => {
      cancelled = true;
    };
  }, [targetCareer, careerDomain, skills]);

  const toggleStep = (index: number) => {
    setExpandedStep(expandedStep === index ? null : index);
  };

  if (!userProfile?.targetCareer)
    return (
      <ChooseTargetCareer message="Career trajectory requires the same target career used by the matching engine." />
    );
  if (error)
    return (
      <div className="p-8 text-sm text-muted-foreground" role="alert">
        {error}
      </div>
    );
  if (!pathwayData) {
    return <div className="p-8">Loading pathway...</div>;
  }

  const { domain, steps } = pathwayData;

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto min-h-full">
      <header className="mb-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center justify-between gap-4 mb-2"
        >
          <div className="flex items-center gap-3 text-primary">
            <Route className="w-5 h-5" />
            <h2 className="font-semibold tracking-wide uppercase text-sm">Progression Pathways</h2>
          </div>
          <div className="flex items-center gap-2 px-3 py-1 bg-secondary text-muted-foreground text-xs font-semibold rounded-full border border-border">
            BACKEND PATHWAY
          </div>
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-3xl md:text-4xl font-bold tracking-tight"
        >
          Career Trajectory
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-muted-foreground mt-2 max-w-2xl text-lg"
        >
          Visualize your journey from current readiness to {userProfile.targetCareer || "your target role"}{" "}
          and beyond in the {domain} domain.
        </motion.p>
      </header>

      <div className="relative pt-6 pb-20">
        <div className="absolute left-[39px] top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary via-primary/50 to-transparent" />

        {steps.map((step: any, i: number) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 + i * 0.1 }}
            className="relative pl-24 mb-10"
          >
            <div
              className={`absolute left-[31px] top-4 w-4 h-4 rounded-full border-2 bg-background flex items-center justify-center
              ${
                step.status === "current"
                  ? "border-primary ring-4 ring-primary/20"
                  : step.status === "next"
                    ? "border-primary"
                    : "border-border"
              }`}
            >
              {step.status === "current" && <div className="w-1.5 h-1.5 rounded-full bg-primary" />}
            </div>

            <div
              className={`bg-card border ${step.status === "current" || expandedStep === i ? "border-primary" : "border-border"} p-6 rounded-2xl hover:border-primary/50 transition-colors cursor-pointer shadow-sm`}
              onClick={() => toggleStep(i)}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
                <div>
                  <h3 className="font-bold text-xl flex items-center gap-3">
                    {step.title}
                    <span className="text-xs px-2.5 py-1 bg-secondary text-muted-foreground rounded-full border border-border/50 font-medium">
                      {step.role}
                    </span>
                  </h3>
                  <p className="text-muted-foreground text-sm mt-1">{step.desc}</p>
                </div>

                {/* Readiness Indicator Mini-Chart */}
                {step.readiness != null && (
                  <div className="flex items-center gap-3 bg-secondary/50 px-3 py-2 rounded-xl">
                    <Activity className="w-4 h-4 text-muted-foreground" />
                    <div className="flex flex-col gap-1 w-24">
                      <div className="flex justify-between text-[10px] font-bold uppercase text-muted-foreground leading-none">
                        <span>Readiness</span>
                        <span>{formatPercent(step.readiness)}</span>
                      </div>
                      <div className="w-full bg-border rounded-full h-1.5">
                        <div
                          className={`h-1.5 rounded-full ${step.status === "current" ? "bg-emerald-500" : step.status === "next" ? "bg-primary" : "bg-muted-foreground"}`}
                          style={{ width: `${step.readiness}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <AnimatePresence>
                {expandedStep === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="pt-6 border-t border-border mt-4">
                      <p className="text-sm text-foreground/90 mb-6 leading-relaxed">{step.details}</p>

                      <div className="grid md:grid-cols-2 gap-6">
                        {step.missingSkills && (
                          <div className="flex items-start gap-3">
                            <BookOpen className="w-5 h-5 text-primary shrink-0" />
                            <div>
                              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-3">
                                Skills to Acquire
                              </span>
                              <div className="flex flex-wrap gap-2">
                                {step.missingSkills.map((skill: string, j: number) => (
                                  <span
                                    key={j}
                                    className="text-xs bg-primary/10 text-primary px-3 py-1.5 rounded-md font-medium border border-primary/20"
                                  >
                                    {skill}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}

                        {step.actions && (
                          <div className="flex items-start gap-3">
                            <Target className="w-5 h-5 text-primary shrink-0" />
                            <div>
                              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-3">
                                Recommended Actions
                              </span>
                              <ul className="space-y-2">
                                {step.actions.map((action: string, j: number) => (
                                  <li key={j} className="text-sm flex items-start gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                                    <span className="text-muted-foreground">{action}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}
                      </div>

                      {step.time && (
                        <div className="flex items-center gap-2 mt-6 pt-4 border-t border-border/50">
                          <Clock className="w-4 h-4 text-muted-foreground" />
                          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            Estimated Timeline:
                          </span>
                          <span className="text-sm font-medium">{step.time}</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {expandedStep !== i && (
                <div className="flex justify-between items-center mt-4">
                  <button className="text-sm font-semibold text-primary flex items-center gap-1 hover:gap-2 transition-all">
                    Explore Pathway <ArrowRight className="w-4 h-4" />
                  </button>
                  <ChevronDown className="w-4 h-4 text-muted-foreground" />
                </div>
              )}
              {expandedStep === i && (
                <div className="flex justify-end mt-4">
                  <ChevronUp className="w-4 h-4 text-muted-foreground" />
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
