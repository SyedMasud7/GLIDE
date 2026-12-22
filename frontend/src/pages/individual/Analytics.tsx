import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  LineChart,
  BarChart2,
  TrendingUp,
  Activity,
  Info,
  Calendar,
  Target,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "../../lib/useAuth";
import type { UserProfile } from "../../lib/auth";
import { ReadinessHistory } from "../../features/dashboard/ReadinessHistory";
import { careerService, type ReadinessPoint } from "../../lib/api/services/careerService";
import { formatPercent, formatScore } from "../../lib/format";

type Timeframe = "3M" | "6M" | "1Y";

const PERIOD_DAYS: Record<Timeframe, number> = { "3M": 92, "6M": 183, "1Y": 366 };

export function Analytics() {
  const { profile, individualSession } = useAuth();
  const userProfile = profile as UserProfile;
  const accountId = individualSession?.accountId || "default";

  // Persistence for user display preference
  const [timeframe, setTimeframe] = useState<Timeframe>(() => {
    return (localStorage.getItem(`glide_analytics_timeframe_${accountId}`) as Timeframe) || "6M";
  });

  const [history, setHistory] = useState<ReadinessPoint[]>([]);

  // Load real roadmap and goals from local storage
  const [roadmapStats, setRoadmapStats] = useState({ totalModules: 0, completedModules: 0 });
  const [goalStats, setGoalStats] = useState({ active: 0, completed: 0 });
  const [currentReadiness, setCurrentReadiness] = useState<number | null>(null);

  useEffect(() => {
    localStorage.setItem(`glide_analytics_timeframe_${accountId}`, timeframe);
  }, [timeframe, accountId]);

  useEffect(() => {
    let cancelled = false;
    const context = {
      targetCareer: userProfile?.targetCareer,
      careerDomain: userProfile?.careerDomain,
      skills: userProfile?.skills || [],
    };

    if (userProfile?.targetCareer) {
      careerService
        .getCareerReadiness(context)
        .then((readiness) => {
          if (!cancelled) setCurrentReadiness(readiness.overallScore);
          // Calculating readiness records it, so the history is read afterwards.
          return careerService.getReadinessHistory();
        })
        .then((points) => {
          if (!cancelled) setHistory(points);
        })
        .catch(() => {
          if (!cancelled) setCurrentReadiness(null);
        });
    }

    careerService
      .getLearningRoadmap(context)
      .then((roadmap) => {
        if (cancelled) return;
        const total = roadmap.recommendations?.length || 0;
        const completed = roadmap.recommendations?.filter((r: any) => r.status === "completed").length || 0;
        setRoadmapStats({ totalModules: total, completedModules: completed });
      })
      .catch(() => {
        if (!cancelled) setRoadmapStats({ totalModules: 0, completedModules: 0 });
      });

    careerService
      .getNextBestMoves(context)
      .then((moves) => {
        if (cancelled) return;
        const active = moves.filter((m: any) => m.status === "in-progress" || m.status === "started").length;
        const completed = moves.filter((m: any) => m.status === "completed").length;
        setGoalStats({ active, completed });
      })
      .catch(() => {
        if (!cancelled) setGoalStats({ active: 0, completed: 0 });
      });

    return () => {
      cancelled = true;
    };
  }, [userProfile?.targetCareer, userProfile?.careerDomain, userProfile?.skills]);

  const [now] = useState(() => Date.now());
  const visible = history.filter(
    (point) => now - new Date(point.capturedAt).getTime() <= PERIOD_DAYS[timeframe] * 86_400_000,
  );
  const latest = history[history.length - 1];
  const first = history[0];
  const growth =
    latest?.skillLevel != null && first?.skillLevel != null ? latest.skillLevel - first.skillLevel : null;

  const roadmapProgress =
    roadmapStats.totalModules > 0
      ? Math.round((roadmapStats.completedModules / roadmapStats.totalModules) * 100)
      : 0;

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto min-h-full">
      <header className="mb-10">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center justify-between gap-4 mb-2"
        >
          <div className="flex items-center gap-3 text-primary">
            <BarChart2 className="w-5 h-5" />
            <h2 className="font-semibold tracking-wide uppercase text-sm">Performance Analytics</h2>
          </div>
          <div className="flex items-center gap-2 px-3 py-1 bg-secondary text-muted-foreground text-xs font-semibold rounded-full border border-border">
            <Info className="w-3.5 h-3.5" />
            YOUR RECORDED SCORES
          </div>
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-3xl md:text-4xl font-bold tracking-tight"
        >
          Readiness & Growth Trends
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-muted-foreground mt-2 max-w-2xl text-lg"
        >
          Visualize your skill trajectory, roadmap completion, and goal progress over time for{" "}
          {userProfile.targetCareer || "your target role"}.
        </motion.p>
      </header>

      {/* Summary Metrics */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="level-3 rounded-2xl p-5"
        >
          <div className="flex items-center gap-2 mb-3 text-muted-foreground">
            <Activity className="w-4 h-4" /> <span className="text-sm font-semibold">Current Readiness</span>
          </div>
          <div className="text-3xl font-black mb-1">
            {currentReadiness == null ? "—" : formatPercent(currentReadiness, 0)}
          </div>
          <div className="text-xs font-medium text-muted-foreground flex items-center gap-1">
            Authenticated profile calculation
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="level-3 rounded-2xl p-5"
        >
          <div className="flex items-center gap-2 mb-3 text-muted-foreground">
            <LineChart className="w-4 h-4" /> <span className="text-sm font-semibold">Skill Growth</span>
          </div>
          <div className="text-3xl font-black mb-1">
            {latest?.skillLevel == null ? "—" : formatPercent(latest.skillLevel, 0)}
          </div>
          <div className="text-xs font-medium text-emerald-700 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />{" "}
            {growth === null || history.length < 2
              ? "Average level in the skills your career uses"
              : `${growth >= 0 ? "+" : ""}${formatScore(growth, 1)} points since your first score`}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="level-3 rounded-2xl p-5"
        >
          <div className="flex items-center gap-2 mb-3 text-muted-foreground">
            <Calendar className="w-4 h-4" /> <span className="text-sm font-semibold">Roadmap Progress</span>
          </div>
          <div className="text-3xl font-black mb-1">{roadmapProgress}%</div>
          <div className="text-xs font-medium text-muted-foreground">
            {roadmapStats.completedModules} of {roadmapStats.totalModules} modules completed
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="level-3 rounded-2xl p-5"
        >
          <div className="flex items-center gap-2 mb-3 text-muted-foreground">
            <Target className="w-4 h-4" /> <span className="text-sm font-semibold">Goal Tracking</span>
          </div>
          <div className="flex items-end gap-3 mb-1">
            <span className="text-3xl font-black">{goalStats.active}</span>
            <span className="text-sm font-semibold text-muted-foreground mb-1">Active</span>
          </div>
          <div className="text-xs font-medium text-primary flex items-center gap-1 mt-1">
            <CheckCircle2 className="w-3 h-3" /> {goalStats.completed} completed globally
          </div>
        </motion.div>
      </div>

      {/* Interactive Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="level-3 p-6 rounded-2xl"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h3 className="font-bold text-xl">Trajectory Over Time</h3>
            <p className="text-sm text-muted-foreground">
              Your own scores, recorded each time they change. Nothing is estimated or filled in.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            {/* Timeframe Selector */}
            <div className="flex items-center bg-muted p-1 rounded-xl">
              {(["3M", "6M", "1Y"] as Timeframe[]).map((tf) => (
                <button
                  key={tf}
                  onClick={() => setTimeframe(tf)}
                  className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors ${timeframe === tf ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>
        </div>

        <ReadinessHistory points={visible} />
      </motion.div>
    </div>
  );
}
