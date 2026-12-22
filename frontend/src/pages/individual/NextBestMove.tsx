import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Compass, CheckCircle2, ChevronRight, Target, X, Check, PlayCircle } from "lucide-react";
import { useAuth } from "../../lib/useAuth";
import type { UserProfile } from "../../lib/auth";
import { careerService } from "../../lib/api/services/careerService";
import { FinishedSkillPrompt } from "../../features/skills/FinishedSkillPrompt";
import { ChooseTargetCareer } from "../../components/ChooseTargetCareer";

export function NextBestMove() {
  const { profile } = useAuth();
  const userProfile = profile as UserProfile;
  const targetCareer = userProfile?.targetCareer || "";
  const [nbmState, setNbmState] = useState<any>(null);
  const [finishedSkill, setFinishedSkill] = useState<string>();
  const [error, setError] = useState<string | null>(null);

  // Load state on mount
  useEffect(() => {
    if (!targetCareer) {
      return;
    }
    careerService
      .getNextBestMoves({
        targetCareer,
        careerDomain: userProfile?.careerDomain,
        skills: userProfile?.skills || [],
      })
      .then((items) =>
        setNbmState({
          recommendations: items.map((item) => ({
            ...item,
            status: item.status === "recommended" ? "pending" : item.status,
            whyItMatters: item.reason,
            type: item.type.replace(/_/g, " "),
            effort: item.effort || "Self-paced",
            gapOrOpportunity: item.relatedSkills?.join(", ") || "priority skill",
            marketRelevance: item.impact,
            impactScore: item.impact,
          })),
        }),
      )
      .catch((reason) =>
        setError(reason instanceof Error ? reason.message : "Next-best-move data unavailable"),
      );
  }, [userProfile?.careerDomain, userProfile?.skills, targetCareer]);

  if (!targetCareer)
    return (
      <ChooseTargetCareer message="Next Best Move is calculated from the same target career and skill gaps." />
    );

  const handleStatusChange = async (id: string, status: string) => {
    if (!nbmState) return;
    try {
      const backendStatus = status === "pending" ? "recommended" : status;
      await careerService.updateNextBestMoveStatus(id, backendStatus);
      const finished = nbmState.recommendations.find((item: any) => item.id === id);
      if (status === "completed" && finished?.type === "learning")
        setFinishedSkill(finished.relatedSkills?.[0]);
      setNbmState((prev: any) => ({
        recommendations: prev.recommendations.map((r: any) => (r.id === id ? { ...r, status } : r)),
      }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update recommendation");
    }
  };

  if (error && !nbmState) {
    return <div className="p-8 text-center text-destructive">{error}</div>;
  }
  if (!nbmState) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const activeRecs = nbmState.recommendations.filter(
    (r: any) => r.status === "pending" || r.status === "started",
  );
  const completedRecs = nbmState.recommendations.filter((r: any) => r.status === "completed");

  const topRec = activeRecs[0];
  const alternativeRecs = activeRecs.slice(1);

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto min-h-full relative z-0">
      {/* Background Depth */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-emerald-500/5 blur-[150px] rounded-full pointer-events-none -z-10" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-primary/5 blur-[120px] rounded-full pointer-events-none -z-10" />

      <header className="mb-12 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 mb-6 shadow-sm relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-emerald-500/10 animate-pulse" />
          <Compass className="w-8 h-8 text-emerald-500 relative z-10" />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-4xl md:text-5xl font-black tracking-tighter mb-4"
        >
          Next Best Move
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-muted-foreground max-w-xl text-base"
        >
          Based on your current trajectory, market dynamics, and skill momentum, this is the single most
          high-leverage action you can take today.
        </motion.p>
      </header>

      {finishedSkill && (
        <FinishedSkillPrompt
          key={finishedSkill}
          skill={finishedSkill}
          onClose={() => setFinishedSkill(undefined)}
        />
      )}

      {!topRec && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20">
          <CheckCircle2 className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">You're all caught up!</h2>
          <p className="text-muted-foreground max-w-md mx-auto">
            You have completed or dismissed all of your high-leverage recommendations. Check back soon as your
            profile and the market evolve.
          </p>
        </motion.div>
      )}

      {topRec && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="max-w-3xl mx-auto mb-16"
        >
          <div className="level-3 rounded-[2rem] p-8 md:p-10 border border-primary/20 bg-card relative overflow-hidden shadow-[0_20px_40px_-15px_rgba(47,82,116,0.1)]">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 blur-[60px] rounded-full pointer-events-none" />

            <div className="flex items-center justify-between gap-3 mb-6 relative z-10">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 bg-primary/10 text-primary text-xs font-bold tracking-widest uppercase rounded-full border border-primary/20">
                  {topRec.status === "started" ? "In Progress" : "High Leverage"}
                </span>
                <span className="text-xs font-bold tracking-widest text-muted-foreground uppercase flex items-center gap-1">
                  Estimated effort: {topRec.effort}
                </span>
              </div>
              <button
                onClick={() => handleStatusChange(topRec.id, "dismissed")}
                className="text-muted-foreground hover:text-foreground transition-colors p-2"
                title="Dismiss recommendation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <h2 className="text-3xl md:text-4xl font-bold mb-6 relative z-10 leading-tight">
              {topRec.title}
            </h2>

            <div className="space-y-4 mb-8 relative z-10">
              <h3 className="text-sm font-bold tracking-widest text-muted-foreground uppercase flex items-center gap-2">
                <Target className="w-4 h-4" /> Why this move?
              </h3>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <span className="text-foreground/90">{topRec.whyItMatters}</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <span className="text-foreground/90">
                    Closes the <strong>{topRec.gapOrOpportunity}</strong> gap for{" "}
                    <strong>{targetCareer}</strong> roles.
                  </span>
                </li>
                {topRec.marketRelevance && (
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                    <span className="text-foreground/90">
                      <strong>Expected outcome:</strong> {topRec.marketRelevance}
                    </span>
                  </li>
                )}
              </ul>
            </div>

            <div className="space-y-4 mb-10 relative z-10 p-6 rounded-2xl bg-muted/30 border border-border">
              <h3 className="text-sm font-bold tracking-widest text-foreground uppercase mb-2">
                Description
              </h3>
              <p className="text-muted-foreground">{topRec.description}</p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 relative z-10">
              {topRec.status === "pending" ? (
                <button
                  onClick={() => handleStatusChange(topRec.id, "started")}
                  className="flex-1 py-4 bg-primary text-primary-foreground rounded-xl font-bold hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-primary/20 group"
                >
                  Start Action <PlayCircle className="w-5 h-5 group-hover:scale-110 transition-transform" />
                </button>
              ) : (
                <button
                  onClick={() => handleStatusChange(topRec.id, "completed")}
                  className="flex-1 py-4 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 transition-colors flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 group"
                >
                  Mark as Complete <Check className="w-5 h-5 group-hover:scale-110 transition-transform" />
                </button>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {/* Alternative Recommendations */}
      {alternativeRecs.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="max-w-4xl mx-auto mb-16"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold">Alternative Moves</h3>
            <span className="text-sm font-medium text-muted-foreground">
              {alternativeRecs.length} available
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {alternativeRecs.map((rec: any) => (
              <div
                key={rec.id}
                className="level-1 p-6 rounded-2xl border border-border bg-card flex flex-col h-full group hover:border-primary/30 transition-colors"
              >
                <div className="flex items-start justify-between mb-4">
                  <span className="text-xs font-bold uppercase tracking-widest text-primary bg-primary/10 px-2 py-1 rounded">
                    {rec.type}
                  </span>
                  <button
                    onClick={() => handleStatusChange(rec.id, "dismissed")}
                    className="text-muted-foreground hover:text-foreground p-1 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <h4 className="font-bold text-lg mb-2 leading-tight">{rec.title}</h4>
                <p className="text-sm text-muted-foreground mb-6 flex-grow">{rec.description}</p>
                <div className="flex items-center justify-between mt-auto">
                  <span className="text-xs font-medium text-muted-foreground">Effort: {rec.effort}</span>
                  {rec.status === "pending" ? (
                    <button
                      onClick={() => handleStatusChange(rec.id, "started")}
                      className="text-sm font-bold text-primary hover:text-primary/80 flex items-center gap-1"
                    >
                      Start <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={() => handleStatusChange(rec.id, "completed")}
                      className="text-sm font-bold text-emerald-500 hover:text-emerald-600 flex items-center gap-1"
                    >
                      Complete <Check className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Completed Recommendations */}
      {completedRecs.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="max-w-4xl mx-auto"
        >
          <h3 className="text-sm font-bold tracking-widest text-muted-foreground uppercase mb-6 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Recently Completed
          </h3>
          <div className="space-y-3">
            {completedRecs.map((rec: any) => (
              <div
                key={rec.id}
                className="p-4 rounded-xl border border-border bg-muted/20 flex items-center justify-between"
              >
                <div>
                  <h4 className="font-semibold text-sm line-through text-muted-foreground">{rec.title}</h4>
                  <p className="text-xs text-muted-foreground/70">
                    {rec.type} • {rec.impactScore}
                  </p>
                </div>
                <div className="text-emerald-500 flex items-center gap-1 text-xs font-bold">
                  <Check className="w-3 h-3" /> Done
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
