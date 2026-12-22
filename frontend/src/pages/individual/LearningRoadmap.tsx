import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../lib/useAuth";
import type { UserProfile } from "../../lib/auth";
import { careerService } from "../../lib/api/services/careerService";
import { ChooseTargetCareer } from "../../components/ChooseTargetCareer";
import { FinishedSkillPrompt } from "../../features/skills/FinishedSkillPrompt";
import { FreeCourseList } from "../../components/FreeCourseList";
import type { FreeCourse } from "../../types/domain";
import {
  BookOpen,
  CheckCircle,
  Circle,
  PlayCircle,
  Loader2,
  ChevronDown,
  ChevronUp,
  Clock,
  Target,
  AlertCircle,
} from "lucide-react";
import { formatPercent } from "../../lib/format";

interface Module {
  id: string;
  title: string;
  topic: string;
  purpose: string;
  estimatedEffort: string;
  courses: FreeCourse[];
  skill?: string;
  status: "locked" | "not-started" | "in-progress" | "completed";
}

interface Phase {
  id: string;
  title: string;
  description: string;
  modules: Module[];
}

export function LearningRoadmap() {
  const { profile } = useAuth();
  const userProfile = profile as UserProfile;

  const domain = userProfile?.careerDomain || "";

  const [phases, setPhases] = useState<Phase[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Track which phase is expanded (only one at a time for simplicity, or an array for multiple)
  const [expandedPhaseId, setExpandedPhaseId] = useState<string | null>(null);
  const [finishedSkill, setFinishedSkill] = useState<string>();
  const [selectedModule, setSelectedModule] = useState<Module | null>(null);

  useEffect(() => {
    if (!userProfile?.targetCareer) {
      return;
    }
    let cancelled = false;
    careerService
      .getLearningRoadmap({
        targetCareer: userProfile?.targetCareer,
        careerDomain: userProfile?.careerDomain,
        skills: userProfile?.skills || [],
      })
      .then((roadmap) => {
        if (cancelled) return;
        setError(null);
        const modules: Module[] = roadmap.recommendations.map((item: any) => ({
          id: item.id,
          title: item.title,
          topic: item.type,
          purpose: item.description,
          estimatedEffort: item.effort || "Self-paced",
          courses: item.courses || [],
          skill: item.relatedSkills?.[0],
          status:
            item.status === "completed"
              ? "completed"
              : item.status === "started"
                ? "in-progress"
                : "not-started",
        }));
        const nextPhases = modules.length
          ? [
              {
                id: "learning",
                title: "Recommended learning",
                description: `Learning for the skills ${roadmap.title || domain} needs, based on your profile.`,
                modules,
              },
            ]
          : [];
        setPhases(nextPhases);
        setExpandedPhaseId(nextPhases[0]?.id || null);
      })
      .catch((reason) => {
        if (!cancelled)
          setError(reason instanceof Error ? reason.message : "Learning recommendations unavailable");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [domain, userProfile?.careerDomain, userProfile?.targetCareer, userProfile?.skills]);

  if (!userProfile?.targetCareer)
    return (
      <ChooseTargetCareer message="Your roadmap is built from the same target career used by readiness and skill gaps." />
    );

  const calculateProgress = (modules: Module[]) => {
    if (modules.length === 0) return 0;
    const completed = modules.filter((m) => m.status === "completed").length;
    return Math.round((completed / modules.length) * 100);
  };

  const handleModuleAction = async (phaseId: string, moduleId: string, currentStatus: string) => {
    if (currentStatus === "locked") return;
    const nextStatus: Module["status"] =
      currentStatus === "in-progress"
        ? "completed"
        : currentStatus === "completed"
          ? "not-started"
          : "in-progress";
    const backendStatus =
      nextStatus === "completed" ? "completed" : nextStatus === "in-progress" ? "started" : "recommended";
    try {
      await careerService.updateLearningStatus(moduleId, backendStatus);
      if (nextStatus === "completed")
        setFinishedSkill(
          phases.flatMap((phase) => phase.modules).find((item) => item.id === moduleId)?.skill,
        );
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update learning recommendation");
      return;
    }
    setPhases((currentPhases) => {
      const updatedPhases = currentPhases.map((p) => {
        if (p.id === phaseId) {
          return {
            ...p,
            modules: p.modules.map((m) => {
              if (m.id === moduleId) {
                const updatedMod = { ...m, status: nextStatus };
                if (selectedModule?.id === moduleId) setSelectedModule(updatedMod);
                return updatedMod;
              }
              return m;
            }),
          };
        }
        return p;
      });

      return updatedPhases;
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-5 h-5 text-green-500 shrink-0" />;
      case "in-progress":
        return <Loader2 className="w-5 h-5 text-primary animate-spin shrink-0" />;
      case "locked":
        return <Circle className="w-5 h-5 text-muted-foreground/30 shrink-0" />;
      default:
        return <PlayCircle className="w-5 h-5 text-primary shrink-0 opacity-50" />;
    }
  };

  const getActionText = (status: string) => {
    switch (status) {
      case "completed":
        return "Review";
      case "in-progress":
        return "Mark Completed";
      case "locked":
        return "Locked";
      default:
        return "Start Module";
    }
  };

  const overallProgress = Math.round(
    (phases.flatMap((p) => p.modules).filter((m) => m.status === "completed").length /
      Math.max(1, phases.flatMap((p) => p.modules).length)) *
      100,
  );

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto min-h-full flex flex-col xl:flex-row gap-8">
      <div className="flex-1">
        <header className="mb-10">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between mb-2"
          >
            <div className="flex items-center gap-3 text-primary">
              <BookOpen className="w-5 h-5" />
              <h2 className="font-semibold tracking-wide uppercase text-sm">Learning Roadmap</h2>
            </div>
            <div className="text-xs font-semibold bg-primary/10 text-primary px-3 py-1 rounded-full flex items-center gap-2">
              <AlertCircle className="w-3 h-3" />
              BASED ON YOUR PROFILE
            </div>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-4xl font-bold tracking-tight"
          >
            {domain} Curriculum
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-muted-foreground mt-2 max-w-2xl text-lg"
          >
            Your personalized step-by-step pathway to achieve {userProfile.targetCareer || "your target role"}
            .
          </motion.p>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="mt-8 bg-muted/30 border p-4 rounded-2xl flex items-center gap-6"
          >
            <div className="font-semibold whitespace-nowrap">Overall Progress</div>
            <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-700"
                style={{ width: `${overallProgress}%` }}
              />
            </div>
            <div className="font-bold text-lg">{formatPercent(overallProgress)}</div>
          </motion.div>
        </header>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {isLoading && (
          <p className="mb-6 text-sm text-muted-foreground">Loading your learning recommendations…</p>
        )}
        {!isLoading && !error && phases.length === 0 && (
          <p className="mb-6 text-sm text-muted-foreground">
            No learning recommendations were returned for this profile yet.
          </p>
        )}

        {finishedSkill && (
          <FinishedSkillPrompt
            key={finishedSkill}
            skill={finishedSkill}
            onClose={() => setFinishedSkill(undefined)}
          />
        )}

        <div className="space-y-4">
          {phases.map((phase, i) => {
            const progress = calculateProgress(phase.modules);
            const isExpanded = expandedPhaseId === phase.id;

            return (
              <motion.div
                key={phase.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.1 }}
                className={`bg-card border transition-colors p-1 rounded-2xl ${isExpanded ? "border-primary/50 ring-1 ring-primary/20" : "border-border hover:border-primary/30"}`}
              >
                <button
                  onClick={() => setExpandedPhaseId(isExpanded ? null : phase.id)}
                  className="w-full text-left p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 outline-none rounded-xl hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                      {i + 1}
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">{phase.title}</h3>
                      <div className="text-sm font-medium text-muted-foreground">
                        {progress === 100 ? "Completed" : progress > 0 ? "In Progress" : "Not Started"} •{" "}
                        {phase.modules.length} modules
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="hidden sm:block w-24 h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all duration-500"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-muted-foreground" />
                    )}
                  </div>
                </button>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="p-5 pt-0 border-t mt-2">
                        <p className="text-sm text-muted-foreground mb-4 pt-4">{phase.description}</p>
                        <div className="grid gap-3">
                          {phase.modules.map((mod) => (
                            <button
                              key={mod.id}
                              onClick={() => setSelectedModule(mod)}
                              className={`w-full text-left flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border transition-all ${selectedModule?.id === mod.id ? "bg-primary/5 border-primary/30" : mod.status === "locked" ? "bg-background/50 border-transparent opacity-60 grayscale" : "bg-card border-border hover:border-primary/50"}`}
                            >
                              <div className="flex items-center gap-3 mb-2 sm:mb-0">
                                {getStatusIcon(mod.status)}
                                <div>
                                  <span
                                    className={`block font-medium ${mod.status === "completed" ? "text-muted-foreground line-through" : ""}`}
                                  >
                                    {mod.title}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    {mod.topic} • {mod.estimatedEffort}
                                  </span>
                                </div>
                              </div>

                              <div
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (mod.status !== "locked") {
                                    handleModuleAction(phase.id, mod.id, mod.status);
                                  }
                                }}
                                className={`text-sm font-semibold transition-all px-4 py-2 rounded-lg text-center ${
                                  mod.status === "completed"
                                    ? "text-muted-foreground hover:bg-secondary"
                                    : mod.status === "in-progress"
                                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                                      : mod.status === "locked"
                                        ? "text-muted-foreground/50 cursor-not-allowed"
                                        : "text-primary hover:bg-primary/10"
                                }`}
                              >
                                {getActionText(mod.status)}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Detail Sidebar */}
      <div className="w-full xl:w-[400px]">
        <div className="sticky top-6 bg-card border rounded-2xl p-6 min-h-[400px] flex flex-col">
          {selectedModule ? (
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedModule.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="flex-1"
              >
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary text-secondary-foreground text-xs font-semibold mb-4 uppercase tracking-wider">
                  {selectedModule.topic}
                </div>
                <h3 className="text-2xl font-bold mb-4">{selectedModule.title}</h3>

                <div className="space-y-6">
                  <div>
                    <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                      Purpose
                    </h4>
                    <p className="text-sm leading-relaxed">{selectedModule.purpose}</p>
                  </div>

                  <div className="flex items-center gap-4 text-sm text-muted-foreground bg-muted/30 p-4 rounded-xl">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      <span>{selectedModule.estimatedEffort}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Target className="w-4 h-4" />
                      <span className="capitalize">{selectedModule.status.replace("-", " ")}</span>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                      Free courses
                    </h4>
                    <FreeCourseList courses={selectedModule.courses} />
                  </div>

                  {selectedModule.status === "locked" ? (
                    <div className="p-4 rounded-xl bg-secondary/50 text-sm border">
                      <div className="font-semibold mb-1 flex items-center gap-2">
                        <Circle className="w-4 h-4" /> Prerequisites required
                      </div>
                      <p className="text-muted-foreground">
                        Complete all prior phases to unlock this module.
                      </p>
                    </div>
                  ) : (
                    <div>
                      <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                        Recommended Action
                      </h4>
                      <p className="text-sm mb-4">
                        You are ready to begin this module. Focus on mastering the core concepts before
                        advancing.
                      </p>

                      <button
                        onClick={() => {
                          const phase = phases.find((p) => p.modules.some((m) => m.id === selectedModule.id));
                          if (phase) {
                            handleModuleAction(phase.id, selectedModule.id, selectedModule.status);
                          }
                        }}
                        className={`w-full py-3 rounded-xl font-bold transition-colors ${
                          selectedModule.status === "completed"
                            ? "bg-secondary text-foreground hover:bg-secondary/80"
                            : "bg-primary text-primary-foreground hover:bg-primary/90"
                        }`}
                      >
                        {getActionText(selectedModule.status)}
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center opacity-50">
              <BookOpen className="w-12 h-12 mb-4 text-muted-foreground" />
              <h3 className="font-bold text-lg mb-2">Select a Module</h3>
              <p className="text-sm text-muted-foreground max-w-[250px]">
                Click on any module in the roadmap to view its details, prerequisites, and goals.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
