import { useState, useMemo, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Target,
  AlertTriangle,
  Info,
  Briefcase,
  ChevronRight,
  Activity,
  Zap,
  CheckCircle2,
  Navigation,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/useAuth";
import type { OrganisationProfile } from "../../lib/auth";
import { organisationService } from "../../lib/api/services/organisationService";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  Legend,
} from "recharts";

type GapSeverity = "Critical" | "High" | "Moderate" | "Healthy";

interface GapSignal {
  id: string;
  skill: string;
  category: string;
  currentCapability: number; // 0-100
  requiredCapability: number; // 0-100
  gapScore: number; // Derived: required - current
  severity: GapSeverity;
  affectedRoles: string[];
  trend: "up" | "down" | "stable";
  recommendedAction: string;
  reason: string;
}

export function TalentGapRadar() {
  const { profile } = useAuth();
  const orgProfile = profile as OrganisationProfile | null;
  const navigate = useNavigate();

  const [selectedGapId, setSelectedGapId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [remoteData, setRemoteData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    organisationService
      .getTalentGapRadar()
      .then(setRemoteData)
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Talent gap data unavailable"));
  }, []);

  const gaps = useMemo<GapSignal[]>(
    () =>
      remoteData
        ? (remoteData.gaps || []).map((item: any) => ({
            id: item.capability,
            skill: item.capability,
            category: item.category,
            currentCapability: item.currentLevel,
            requiredCapability: item.requiredLevel,
            gapScore: item.gap,
            severity: item.severity,
            affectedRoles: item.relatedRoles || [],
            trend: "stable",
            recommendedAction: item.recommendedActionCategory,
            reason: "Deterministic anonymized reference gap.",
          }))
        : [],
    [remoteData],
  );

  const categories = useMemo(() => {
    const cats = new Set(gaps.map((g) => g.category));
    return ["All", ...Array.from(cats)];
  }, [gaps]);

  const filteredGaps = useMemo(() => {
    let filtered = gaps;
    if (selectedCategory !== "All") {
      filtered = filtered.filter((g) => g.category === selectedCategory);
    }
    return [...filtered].sort((a, b) => b.gapScore - a.gapScore); // Most critical first
  }, [gaps, selectedCategory]);

  const selectedGap = useMemo(() => {
    return gaps.find((g) => g.id === selectedGapId) || (filteredGaps.length > 0 ? filteredGaps[0] : null);
  }, [gaps, selectedGapId, filteredGaps]);

  // Aggregate chart data for the radar
  // Max 6 items for readability on the radar
  const radarData = useMemo(() => {
    return filteredGaps.slice(0, 6).map((g) => ({
      subject: g.skill,
      A: g.currentCapability, // Current
      B: g.requiredCapability, // Required
      fullMark: 100,
    }));
  }, [filteredGaps]);

  if (!orgProfile || !remoteData) {
    return (
      <div className="p-8 max-w-7xl mx-auto w-full flex justify-center items-center h-64">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-muted-foreground">{error || "Initializing Radar Analysis..."}</p>
        </div>
      </div>
    );
  }

  const getSeverityColor = (severity: GapSeverity) => {
    switch (severity) {
      case "Critical":
        return "text-red-600 bg-red-100 border-red-200";
      case "High":
        return "text-orange-600 bg-orange-100 border-orange-200";
      case "Moderate":
        return "text-yellow-600 bg-yellow-100 border-yellow-200";
      case "Healthy":
        return "text-green-600 bg-green-100 border-green-200";
    }
  };

  const getSeverityIcon = (severity: GapSeverity) => {
    switch (severity) {
      case "Critical":
        return <AlertTriangle className="w-4 h-4" />;
      case "High":
        return <Activity className="w-4 h-4" />;
      case "Moderate":
        return <Info className="w-4 h-4" />;
      case "Healthy":
        return <CheckCircle2 className="w-4 h-4" />;
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
      <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-sm font-medium text-primary uppercase tracking-wider flex items-center gap-1">
              <Target className="w-4 h-4" /> Strategic Planning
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
            Talent Gap Radar
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-muted-foreground mt-2 max-w-2xl text-lg"
          >
            Visualize the delta between your {orgProfile.name}'s current capabilities and future market
            demands in the {orgProfile.industry} industry.
          </motion.p>
        </div>
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="flex gap-3"
        >
          <button
            onClick={() => navigate("/organisation-portal/talent")}
            className="bg-background text-foreground border border-border px-5 py-2.5 rounded-xl font-medium hover:bg-muted transition-colors shadow-sm flex items-center gap-2"
          >
            Talent Intelligence <Navigation className="w-4 h-4" />
          </button>
        </motion.div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* RADAR CHART */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-2 level-3 p-6 rounded-2xl relative flex flex-col items-center"
        >
          <div className="absolute top-4 right-4 bg-primary/5 text-primary text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider border border-primary/20 z-10">
            SIMULATED CAPABILITIES
          </div>
          <div className="w-full text-left mb-2 z-10">
            <h3 className="font-bold text-lg mb-1 flex items-center gap-2">
              <Target className="w-5 h-5 text-primary" /> Capability Map
            </h3>
            <p className="text-sm text-muted-foreground">
              Current proficiency vs. target requirement (Top 6 areas).
            </p>
          </div>

          <div className="w-full h-[450px] mt-[-30px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                <PolarGrid stroke="#e5e7eb" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: "#6b7280", fontSize: 12, fontWeight: 500 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: "#9ca3af", fontSize: 10 }} />
                <RechartsTooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e5e7eb",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  }}
                />
                <Legend verticalAlign="bottom" wrapperStyle={{ paddingTop: "20px" }} />
                <Radar
                  name="Current Capability"
                  dataKey="A"
                  stroke="#4f8a8b"
                  fill="#4f8a8b"
                  fillOpacity={0.5}
                />
                <Radar
                  name="Required Capability"
                  dataKey="B"
                  stroke="#f59e0b"
                  fill="#f59e0b"
                  fillOpacity={0.1}
                  strokeDasharray="5 5"
                  strokeWidth={2}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* CRITICAL GAPS LIST */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="level-3 rounded-2xl flex flex-col overflow-hidden h-[530px]"
        >
          <div className="p-4 border-b border-border flex items-center justify-between bg-muted/20">
            <h3 className="font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-orange-500" /> Gap Analysis
            </h3>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-xs px-2 py-1 border border-border bg-background rounded hover:bg-muted transition-colors focus:outline-none"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-y-auto flex-1 p-4 space-y-3">
            {filteredGaps.map((gap) => (
              <button
                key={gap.id}
                onClick={() => setSelectedGapId(gap.id)}
                className={`w-full text-left p-4 rounded-xl border transition-all ${
                  selectedGap?.id === gap.id
                    ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                    : "border-border bg-background hover:border-primary/30 hover:bg-muted/50"
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-semibold text-sm truncate pr-2">{gap.skill}</h4>
                  <span
                    className={`shrink-0 text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-sm border flex items-center gap-1 ${getSeverityColor(gap.severity)}`}
                  >
                    {getSeverityIcon(gap.severity)} {gap.severity}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground mt-3">
                  <span className="flex items-center gap-1">
                    Current: <span className="font-bold text-foreground">{gap.currentCapability}</span>
                  </span>
                  <span className="text-border">|</span>
                  <span className="flex items-center gap-1">
                    Required: <span className="font-bold text-foreground">{gap.requiredCapability}</span>
                  </span>
                </div>

                {/* Progress bar visual */}
                <div className="w-full h-1.5 bg-muted rounded-full mt-2 relative overflow-hidden">
                  {/* Required marker */}
                  <div
                    className="absolute top-0 bottom-0 bg-orange-400 w-1 z-10"
                    style={{ left: `${gap.requiredCapability}%` }}
                  ></div>
                  {/* Current fill */}
                  <div
                    className="absolute top-0 bottom-0 left-0 bg-primary opacity-80"
                    style={{ width: `${gap.currentCapability}%` }}
                  ></div>
                </div>
              </button>
            ))}
            {filteredGaps.length === 0 && (
              <div className="p-8 text-center border border-dashed rounded-xl border-border text-muted-foreground text-sm">
                No gaps found for this filter.
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* SELECTED GAP DETAILS */}
      {selectedGap && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-6 level-3 p-6 md:p-8 rounded-2xl relative"
        >
          <div className="absolute top-4 right-4 bg-primary/5 text-primary text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider border border-primary/20">
            SIMULATION
          </div>

          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-6 pb-6 border-b border-border">
            <div>
              <div className="flex items-center gap-2 text-sm text-primary font-medium mb-2 uppercase tracking-wide">
                {selectedGap.category}
              </div>
              <h2 className="text-2xl md:text-3xl font-bold mb-2">{selectedGap.skill}</h2>
              <p className="text-muted-foreground max-w-2xl">{selectedGap.reason}</p>
            </div>

            <div className="flex gap-4 shrink-0 bg-muted/30 p-4 rounded-xl border border-border">
              <div className="flex flex-col items-center justify-center">
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1 font-semibold">
                  Gap Delta
                </span>
                <span
                  className={`text-2xl font-black ${
                    selectedGap.gapScore >= 40
                      ? "text-red-500"
                      : selectedGap.gapScore >= 20
                        ? "text-orange-500"
                        : "text-primary"
                  }`}
                >
                  -{selectedGap.gapScore}
                </span>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h3 className="font-bold flex items-center gap-2 mb-3 text-lg">
                <Briefcase className="w-5 h-5 text-primary" /> Affected Roles
              </h3>
              <div className="flex flex-wrap gap-2">
                {selectedGap.affectedRoles.map((role) => (
                  <span
                    key={role}
                    className="bg-muted text-foreground px-3 py-1.5 rounded-full text-sm font-medium border border-border"
                  >
                    {role}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-bold flex items-center gap-2 mb-3 text-lg">
                <Zap className="w-5 h-5 text-primary" /> Recommended Action
              </h3>
              <div
                className={`p-4 rounded-xl border ${
                  selectedGap.severity === "Critical"
                    ? "bg-red-50 border-red-100 text-red-900"
                    : selectedGap.severity === "High"
                      ? "bg-orange-50 border-orange-100 text-orange-900"
                      : "bg-primary/5 border-primary/20 text-foreground"
                }`}
              >
                <p className="font-medium text-sm leading-relaxed">{selectedGap.recommendedAction}</p>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-border flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => navigate("/organisation-portal/signals")}
              className="px-6 py-2.5 bg-background text-foreground border border-border rounded-xl font-medium hover:bg-muted transition-colors flex items-center justify-center gap-2 text-sm"
            >
              View Future Signals <ChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => navigate("/organisation-portal/demand")}
              className="px-6 py-2.5 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 text-sm"
            >
              Analyze Role Demand <Navigation className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
