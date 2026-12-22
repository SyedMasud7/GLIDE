import { motion } from "framer-motion";
import { BookOpen, Award, Terminal, ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { useAuth } from "../../lib/useAuth";
import type { UserProfile } from "../../lib/auth";
import { useEffect, useState } from "react";
import { careerService } from "../../lib/api/services/careerService";
import { ChooseTargetCareer } from "../../components/ChooseTargetCareer";
import { formatPercent } from "../../lib/format";

export function Recommendations() {
  const { profile } = useAuth();
  const userProfile = profile as UserProfile;
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [readinessScore, setReadinessScore] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userProfile.targetCareer) {
      return;
    }
    const context = {
      targetCareer: userProfile.targetCareer,
      careerDomain: userProfile.careerDomain,
      skills: userProfile.skills || [],
    };
    Promise.all([careerService.getLearningRoadmap(context), careerService.getProjectTemplates(context)])
      .then(([learning, projects]) => {
        setError(null);
        setReadinessScore(learning.readinessScore ?? 0);
        setRecommendations([...learning.recommendations, ...projects]);
      })
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Recommendations unavailable"))
      .finally(() => setIsLoading(false));
  }, [userProfile.targetCareer, userProfile.careerDomain, userProfile.skills]);

  if (!userProfile.targetCareer)
    return (
      <ChooseTargetCareer message="Recommendations are generated from your selected target career and current evidence." />
    );
  const targetCareer = userProfile.targetCareer;

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto min-h-full relative z-0">
      <header className="mb-12">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-2 text-primary font-mono text-xs tracking-widest font-semibold mb-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 w-max"
        >
          <ArrowRight className="w-3.5 h-3.5" /> ACTION PLAN
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-3xl md:text-4xl font-bold tracking-tight mb-4"
        >
          Timeline Progression
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-muted-foreground text-sm max-w-2xl"
        >
          Personalized operational directives to close technical gaps and achieve target readiness.
        </motion.p>
      </header>

      <div className="space-y-8">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
        )}
        {isLoading && <p className="text-sm text-muted-foreground">Loading recommendations…</p>}
        {!isLoading && !error && recommendations.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No recommendations were returned for this profile yet.
          </p>
        )}

        <TimelineNode
          title="Current Readiness"
          date="DAY 0"
          status="active"
          desc="Current readiness calculated from your profile evidence."
          progress={readinessScore}
          delay={0.3}
        />

        {!isLoading &&
          !error &&
          recommendations.map((rec, index) => (
            <TimelineNode
              key={rec.id || index}
              title={rec.title}
              date={`ACTION ${index + 1}`}
              status="pending"
              desc={rec.description || "Addresses primary gap"}
              badge={`Priority: ${rec.priority || "Moderate"}`}
              delay={0.4 + index * 0.1}
            >
              <RecCard
                type={rec.type}
                title={rec.title}
                provider={rec.provider || "GLIDE reference catalog"}
                duration={rec.effort || "Self-paced"}
                gap={rec.reason || "Profile gap"}
                impact={rec.impact || "Profile-based"}
              />
            </TimelineNode>
          ))}

        <TimelineNode
          title={`Target: ${targetCareer}`}
          date="FUTURE"
          status="target"
          desc="Readiness updates as you complete persisted recommendations."
          badge="Recalculated from evidence"
          delay={0.6}
        />
      </div>
    </div>
  );
}

function RecCard({ type, title, provider, duration, gap, impact }: any) {
  const Icon = type === "course" ? BookOpen : type === "cert" ? Award : Terminal;

  return (
    <div className="mt-6 level-3 p-5 rounded-2xl shadow-sm border border-border flex flex-col md:flex-row gap-5 items-start md:items-center relative overflow-hidden group hover:border-primary/50 transition-colors cursor-pointer bg-card">
      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 border border-primary/20">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <div className="flex-1">
        <h3 className="font-bold text-foreground mb-1 tracking-wide">{title}</h3>
        <p className="text-xs text-muted-foreground font-mono">
          {provider} • {duration}
        </p>
      </div>

      <div className="flex flex-col md:items-end gap-2 text-xs w-full md:w-auto mt-4 md:mt-0">
        <div className="flex justify-between md:justify-end gap-4 w-full">
          <span className="text-muted-foreground">Addresses Gap:</span>
          <span className="font-bold text-amber-600 uppercase tracking-widest">{gap}</span>
        </div>
        <div className="flex justify-between md:justify-end gap-4 w-full">
          <span className="text-muted-foreground">Market Impact:</span>
          <span className="font-bold text-emerald-500 uppercase tracking-widest">{impact}</span>
        </div>
      </div>
    </div>
  );
}

function TimelineNode({ title, date, status, desc, progress, badge, delay, children }: any) {
  const isTarget = status === "target";
  const isActive = status === "active";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
      className="relative pl-10 md:pl-16 pb-12 last:pb-0"
    >
      {/* Connecting Line */}
      <div className="absolute left-[11px] md:left-[27px] top-8 bottom-0 w-px bg-border last:hidden" />

      {/* Node Marker */}
      <div
        className={`absolute left-0 md:left-4 top-1 w-6 h-6 rounded-full flex items-center justify-center z-10 border
        ${
          isActive
            ? "bg-primary/10 text-primary border-primary shadow-sm"
            : isTarget
              ? "bg-emerald-500/10 text-emerald-500 border-emerald-500 shadow-sm"
              : "bg-muted text-muted-foreground border-border"
        }`}
      >
        {isActive ? (
          <Circle className="w-3 h-3 fill-primary animate-pulse" />
        ) : isTarget ? (
          <CheckCircle2 className="w-4 h-4" />
        ) : (
          <Circle className="w-2 h-2 fill-current" />
        )}
      </div>

      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <span
              className={`text-xs font-bold font-mono tracking-widest ${isTarget ? "text-emerald-500" : "text-primary"}`}
            >
              {date}
            </span>
            <span className="text-xs text-muted-foreground uppercase tracking-widest bg-muted px-2 py-0.5 rounded border border-border">
              {badge || `Score: ${formatPercent(progress)}`}
            </span>
          </div>
          <h3
            className={`text-xl md:text-2xl font-bold tracking-tight ${isTarget ? "text-foreground" : "text-foreground/90"}`}
          >
            {title}
          </h3>
          <p className="text-sm text-muted-foreground mt-2">{desc}</p>
        </div>
      </div>

      {children}
    </motion.div>
  );
}
