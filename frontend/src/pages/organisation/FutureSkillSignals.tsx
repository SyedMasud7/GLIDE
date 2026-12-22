import { useState, useMemo, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Zap,
  ArrowUpRight,
  TrendingUp,
  Info,
  Briefcase,
  ChevronRight,
  Activity,
  TrendingDown,
  Minus,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/useAuth";
import type { OrganisationProfile } from "../../lib/auth";
import { organisationService } from "../../lib/api/services/organisationService";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

type TrendDirection = "up" | "down" | "stable";

interface SkillSignal {
  id: string;
  skill: string;
  category: string;
  trend: TrendDirection;
  growth: number | null; // Change across the reference history; null when there is no history
  confidence: number; // 0-100%
  relatedRoles: string[];
  reason: string;
  recommendedAction: string;
  historicalData: { quarter: string; index: number }[]; // For the chart
}

const byGrowth = (a: SkillSignal, b: SkillSignal) =>
  (b.growth ?? -Infinity) - (a.growth ?? -Infinity) || b.confidence - a.confidence;
const growthLabel = (growth: number | null) => (growth === null ? "—" : `${growth > 0 ? "+" : ""}${growth}%`);

export function FutureSkillSignals() {
  const { profile } = useAuth();
  const orgProfile = profile as OrganisationProfile | null;
  const navigate = useNavigate();

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [remoteData, setRemoteData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    organisationService
      .getFutureSkills()
      .then(setRemoteData)
      .catch((reason) =>
        setError(reason instanceof Error ? reason.message : "Future skill signals unavailable"),
      );
  }, []);

  const growthFrom = (history: any[] = []) => {
    const first = history[0]?.demandIndex;
    const last = history[history.length - 1]?.demandIndex;
    return history.length > 1 && first > 0 ? Math.round(((last - first) / first) * 100) : null;
  };
  const signals = useMemo<SkillSignal[]>(
    () =>
      remoteData
        ? (remoteData.signals || []).map((item: any) => ({
            id: item.skillId,
            skill: item.skill,
            category: item.domain,
            trend: item.trend === "up" ? "up" : item.trend === "down" ? "down" : "stable",
            growth: growthFrom(item.history),
            confidence: item.confidence ? Math.round(item.confidence * 100) : 0,
            relatedRoles: item.relatedRoles || [],
            reason: item.rationale,
            recommendedAction: "Use this reference signal in workforce planning.",
            historicalData: (item.history || []).map((point: any) => ({
              quarter: new Date(`${point.period}T00:00:00`).toLocaleDateString("en", {
                month: "short",
                year: "2-digit",
              }),
              index: point.demandIndex,
            })),
          }))
        : [],
    [remoteData],
  );

  const categories = useMemo(() => {
    const cats = new Set(signals.map((s) => s.category));
    return ["All", ...Array.from(cats)];
  }, [signals]);

  const filteredSignals = useMemo(() => {
    let filtered = signals;
    if (selectedCategory !== "All") {
      filtered = filtered.filter((s) => s.category === selectedCategory);
    }
    // Sort by growth descending
    return [...filtered].sort(byGrowth);
  }, [signals, selectedCategory]);

  const selectedSkill = useMemo(() => {
    return (
      signals.find((s) => s.id === selectedSkillId) ||
      (filteredSignals.length > 0 ? filteredSignals[0] : null)
    );
  }, [signals, selectedSkillId, filteredSignals]);

  // Aggregate chart data for the top 3 growing skills to show on the main chart
  const chartData = useMemo(() => {
    if (signals.length === 0) return [];
    const topSkills = [...signals].sort(byGrowth).slice(0, 3);

    // Assume all have same quarters
    const quarters = (
      topSkills.find((skill) => skill.historicalData.length) || topSkills[0]
    ).historicalData.map((hd) => hd.quarter);

    return quarters.map((q) => {
      const dataPoint: any = { quarter: q };
      topSkills.forEach((skill) => {
        const matchingData = skill.historicalData.find((hd) => hd.quarter === q);
        if (matchingData) {
          dataPoint[skill.skill] = matchingData.index;
        }
      });
      return dataPoint;
    });
  }, [signals]);

  if (!orgProfile || !remoteData) {
    return (
      <div className="p-8 max-w-7xl mx-auto w-full flex justify-center items-center h-64">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-muted-foreground">{error || "Loading skill signals..."}</p>
        </div>
      </div>
    );
  }

  const colors = ["#4f8a8b", "#2f5274", "#10b981", "#f59e0b", "#ef4444"];

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
      <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-sm font-medium text-primary uppercase tracking-wider flex items-center gap-1">
              <Zap className="w-4 h-4" /> Skill Signal Intelligence
            </span>
            <span className="bg-primary/5 text-primary text-[10px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider border border-primary/20">
              SIMULATION / ESTIMATE
            </span>
          </div>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl md:text-4xl font-bold tracking-tight"
          >
            Future Skill Signals
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-muted-foreground mt-2 max-w-2xl text-lg"
          >
            Early warning detection for emerging technologies and skill requirements relevant to{" "}
            {orgProfile.industry} in {orgProfile.location}.
          </motion.p>
        </div>
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="flex gap-3"
        >
          <button
            onClick={() => navigate("/organisation-portal/demand")}
            className="bg-background text-foreground border border-border px-5 py-2.5 rounded-xl font-medium hover:bg-muted transition-colors shadow-sm flex items-center gap-2"
          >
            Role Demand <ArrowUpRight className="w-4 h-4" />
          </button>
        </motion.div>
      </header>

      {/* TOP TREND CHART */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="level-3 p-6 rounded-2xl relative mb-8"
      >
        <div className="absolute top-4 right-4 bg-primary/5 text-primary text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider border border-primary/20">
          ESTIMATED TRAJECTORY
        </div>
        <div className="mb-6">
          <h3 className="font-bold text-lg mb-1 flex items-center gap-2">
            <Activity className="w-5 h-5 text-primary" /> Top Emerging Skill Trajectories
          </h3>
          <p className="text-sm text-muted-foreground">
            Monthly reference demand index for the leading signals. Simulated data, not live market history.
          </p>
        </div>

        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
              <XAxis dataKey="quarter" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
              <RechartsTooltip
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #e5e7eb",
                  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                }}
              />
              <Legend iconType="circle" wrapperStyle={{ paddingTop: "20px" }} />

              {[...signals]
                .sort(byGrowth)
                .slice(0, 3)
                .map((skill, index) => (
                  <Line
                    key={skill.id}
                    type="monotone"
                    name={skill.skill}
                    dataKey={skill.skill}
                    stroke={colors[index % colors.length]}
                    strokeWidth={3}
                    dot={{ r: 4, strokeWidth: 2 }}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                  />
                ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* SKILLS LIST */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-1 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-lg">Detected Signals</h3>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-sm px-3 py-1.5 border border-border bg-background rounded-lg hover:bg-muted transition-colors focus:outline-none"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-3">
            {filteredSignals.map((signal) => (
              <button
                key={signal.id}
                onClick={() => setSelectedSkillId(signal.id)}
                className={`text-left p-4 rounded-xl border transition-all relative overflow-hidden ${
                  selectedSkill?.id === signal.id
                    ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                    : "border-border bg-card hover:border-primary/30 hover:bg-muted/50"
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-semibold">{signal.skill}</h4>
                  <div
                    className={`flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${
                      signal.trend === "up"
                        ? "bg-green-100 text-green-700"
                        : signal.trend === "down"
                          ? "bg-red-100 text-red-700"
                          : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {signal.trend === "up" ? (
                      <TrendingUp className="w-3 h-3" />
                    ) : signal.trend === "down" ? (
                      <TrendingDown className="w-3 h-3" />
                    ) : (
                      <Minus className="w-3 h-3" />
                    )}
                    {growthLabel(signal.growth)}
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{signal.category}</span>
                  <span className="flex items-center gap-1">
                    Confidence: <span className="font-medium text-foreground">{signal.confidence}%</span>
                  </span>
                </div>
              </button>
            ))}
            {filteredSignals.length === 0 && (
              <div className="p-8 text-center border border-dashed rounded-xl border-border text-muted-foreground">
                No signals found for this category.
              </div>
            )}
          </div>
        </motion.div>

        {/* SKILL DETAILS */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
          className="lg:col-span-2"
        >
          {selectedSkill ? (
            <div className="level-3 p-6 md:p-8 rounded-2xl relative h-full flex flex-col">
              <div className="absolute top-4 right-4 bg-primary/5 text-primary text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider border border-primary/20">
                SIMULATION
              </div>

              <div className="mb-6 pb-6 border-b border-border">
                <div className="flex items-center gap-2 text-sm text-primary font-medium mb-2 uppercase tracking-wide">
                  {selectedSkill.category}
                </div>
                <h2 className="text-2xl md:text-3xl font-bold mb-4">{selectedSkill.skill}</h2>
                <div className="flex flex-wrap gap-4">
                  <div className="flex flex-col">
                    <span className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                      Demand Change
                    </span>
                    <span
                      className={`text-lg font-bold flex items-center gap-1 ${
                        selectedSkill.trend === "up"
                          ? "text-green-600"
                          : selectedSkill.trend === "down"
                            ? "text-red-600"
                            : "text-slate-600"
                      }`}
                    >
                      {selectedSkill.trend === "up" ? (
                        <TrendingUp className="w-5 h-5" />
                      ) : selectedSkill.trend === "down" ? (
                        <TrendingDown className="w-5 h-5" />
                      ) : (
                        <Minus className="w-5 h-5" />
                      )}
                      {growthLabel(selectedSkill.growth)}
                    </span>
                  </div>
                  <div className="w-px h-10 bg-border hidden sm:block"></div>
                  <div className="flex flex-col">
                    <span className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                      Signal Confidence
                    </span>
                    <span className="text-lg font-bold">{selectedSkill.confidence}%</span>
                  </div>
                  <div className="w-px h-10 bg-border hidden sm:block"></div>
                  <div className="flex flex-col">
                    <span className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                      Trend Direction
                    </span>
                    <span className="text-lg font-bold capitalize">{selectedSkill.trend}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-6 flex-1">
                <section>
                  <h3 className="font-bold flex items-center gap-2 mb-2 text-lg">
                    <Info className="w-5 h-5 text-primary" /> Why it matters
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">{selectedSkill.reason}</p>
                </section>

                <section>
                  <h3 className="font-bold flex items-center gap-2 mb-3 text-lg">
                    <Briefcase className="w-5 h-5 text-primary" /> Related Roles
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedSkill.relatedRoles.map((role) => (
                      <span
                        key={role}
                        className="bg-muted text-foreground px-3 py-1.5 rounded-full text-sm font-medium border border-border"
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                </section>

                <section className="bg-primary/5 border border-primary/20 rounded-xl p-5">
                  <h3 className="font-bold flex items-center gap-2 mb-2 text-primary">
                    <Zap className="w-5 h-5" /> Recommended Action
                  </h3>
                  <p className="text-foreground font-medium">{selectedSkill.recommendedAction}</p>
                </section>
              </div>

              <div className="mt-8 pt-6 border-t border-border flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => navigate("/organisation-portal/talent")}
                  className="flex-1 py-3 bg-primary text-primary-foreground font-medium rounded-xl transition-transform hover:scale-[1.02] flex items-center justify-center gap-2 shadow-sm"
                >
                  Analyze Current Talent <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="level-3 p-8 rounded-2xl h-full flex items-center justify-center text-center">
              <div className="max-w-xs">
                <Activity className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-bold mb-2">No Signal Selected</h3>
                <p className="text-muted-foreground text-sm">
                  Select an emerging skill signal from the list to view detailed analysis and recommendations.
                </p>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
