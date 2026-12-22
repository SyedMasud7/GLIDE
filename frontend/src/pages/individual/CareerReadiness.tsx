import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useAuth } from "../../lib/useAuth";
import { careerService } from "../../lib/api/services/careerService";
import { ChooseTargetCareer } from "../../components/ChooseTargetCareer";
import { formatPercent, formatScore } from "../../lib/format";

export function CareerReadiness() {
  const { profile } = useAuth();
  const userProfile = profile as import("../../types/auth").UserProfile;
  const [readiness, setReadiness] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!userProfile?.targetCareer) {
      return;
    }
    careerService
      .getCareerReadiness({
        targetCareer: userProfile?.targetCareer,
        careerDomain: userProfile?.careerDomain,
        skills: userProfile?.skills || [],
      })
      .then(setReadiness)
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Readiness data unavailable"));
  }, [userProfile?.targetCareer, userProfile?.careerDomain, userProfile?.skills]);
  const score = readiness?.overallScore ?? 0;
  if (!userProfile?.targetCareer)
    return <ChooseTargetCareer message="Readiness is calculated against one authenticated target career." />;
  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-1">Readiness Score</h1>
        <p className="text-muted-foreground">Comprehensive analysis of your alignment with target roles.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="p-8 rounded-2xl border border-border bg-card flex flex-col items-center justify-center min-h-[400px]">
          {/* Conceptual Radial Score */}
          <div className="relative w-64 h-64 mb-6">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                className="text-muted/20"
              />
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                className="text-primary"
                strokeDasharray="282.7"
                strokeDashoffset={282.7 - (282.7 * Math.max(0, Math.min(100, score))) / 100}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-5xl font-black tracking-tighter">{formatScore(score)}</span>
              <span className="text-sm font-medium text-muted-foreground uppercase tracking-widest mt-1">
                Score
              </span>
            </div>
          </div>
          <p className="text-center text-muted-foreground max-w-sm">
            {error ||
              (readiness ? (
                <>
                  Your profile aligns with{" "}
                  <strong className="text-foreground">
                    {userProfile?.targetCareer || "your target career"}
                  </strong>
                  . {readiness.readinessLevel}.
                </>
              ) : (
                "Loading readiness analysis…"
              ))}
          </p>
        </div>

        <div className="space-y-6">
          <h2 className="text-xl font-semibold">Score Dimensions</h2>

          {(readiness?.metrics || []).map((metric: any) => (
            <DimensionBar key={metric.label} label={metric.label} score={metric.score} />
          ))}
          {!readiness && !error && (
            <p className="text-sm text-muted-foreground">Loading readiness dimensions…</p>
          )}
        </div>
      </div>
    </div>
  );
}

function DimensionBar({ label, score }: { label: string; score: number }) {
  return (
    <div>
      <div className="flex justify-between text-sm font-medium mb-1">
        <span>{label}</span>
        <span>{formatPercent(score)}</span>
      </div>
      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 1, delay: 0.2 }}
          className="h-full bg-primary rounded-full"
        />
      </div>
    </div>
  );
}
