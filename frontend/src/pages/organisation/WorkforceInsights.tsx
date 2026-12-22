import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Users, Target, AlertCircle, ArrowRight, Brain, Zap, CheckCircle2, TrendingUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/useAuth";
import type { OrganisationProfile } from "../../lib/auth";
import { organisationService } from "../../lib/api/services/organisationService";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from "recharts";

export function WorkforceInsights() {
  const { profile } = useAuth();
  const orgProfile = profile as OrganisationProfile | null;
  const navigate = useNavigate();

  const [selectedDept, setSelectedDept] = useState<string>("All");
  const [remoteData, setRemoteData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    organisationService
      .getWorkforceInsights()
      .then(setRemoteData)
      .catch((reason) =>
        setError(reason instanceof Error ? reason.message : "Workforce insights unavailable"),
      );
  }, []);

  const byCoverage = [...(remoteData?.capabilityBreakdown || [])].sort(
    (a: any, b: any) => b.coveragePercent - a.coveragePercent,
  );
  const view: any = remoteData
    ? {
        departments: (remoteData.capabilityBreakdown || []).map((item: any) => item.capability),
        metrics: {
          workforceSize: "—",
          readiness: remoteData.coveragePercent,
          coverage: remoteData.coveragePercent,
          criticalGaps: remoteData.indicators?.criticalGapCount || 0,
          strongestArea: byCoverage[0]?.capability || "—",
          priorityArea: byCoverage.filter((item: any) => item.gapCount > 0).pop()?.capability || "—",
        },
        trendData: (remoteData.readinessTrend || []).map((item: any, index: number) => ({
          month: `Period ${index + 1}`,
          readiness: item.coveragePercent,
          coverage: item.coveragePercent,
        })),
        breakdownData: (remoteData.capabilityBreakdown || [])
          .filter((item: any) => selectedDept === "All" || item.capability === selectedDept)
          .map((item: any) => ({
            capability: item.capability,
            Coverage: item.coveragePercent,
            Gaps: item.gapCount,
          })),
        insights: (remoteData.capabilityBreakdown || []).slice(0, 3).map((item: any, index: number) => ({
          id: index,
          type: item.gapCount ? "warning" : "positive",
          title: item.capability,
          description: `${item.coveragePercent}% reference coverage; ${item.gapCount} gap indicators.`,
        })),
      }
    : {
        departments: [],
        metrics: {
          workforceSize: "—",
          readiness: 0,
          coverage: 0,
          criticalGaps: 0,
          strongestArea: "—",
          priorityArea: "—",
        },
        trendData: [],
        breakdownData: [],
        insights: [],
      };

  if (!orgProfile || !remoteData) {
    return (
      <div className="p-8 max-w-7xl mx-auto w-full flex justify-center items-center h-64">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-muted-foreground">{error || "Loading Workforce Insights..."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
      <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-sm font-medium text-primary uppercase tracking-wider">
              Internal Intelligence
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
            Workforce Insights
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-muted-foreground mt-2 max-w-2xl text-lg"
          >
            Analyze skill distribution, mobility, and readiness across {orgProfile.name} in{" "}
            {orgProfile.location}.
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
            Role Demand <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>
      </header>

      {/* OVERVIEW STATS */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        <StatCard title="Tracked Workforce" value={view.metrics.workforceSize} icon={<Users />} />
        <StatCard title="Workforce Readiness" value={`${view.metrics.readiness}%`} icon={<Target />} />
        <StatCard title="Skill Coverage" value={`${view.metrics.coverage}%`} icon={<Brain />} />
        <StatCard
          title="Critical Gaps"
          value={view.metrics.criticalGaps.toString()}
          icon={<AlertCircle />}
          alert
        />
        <StatCard title="Strongest Area" value={view.metrics.strongestArea} icon={<CheckCircle2 />} />
        <StatCard title="Priority Area" value={view.metrics.priorityArea} icon={<Zap />} alert />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* TRENDS CHART */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-2 level-3 p-6 rounded-2xl relative"
        >
          <div className="absolute top-4 right-4 bg-primary/5 text-primary text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider border border-primary/20">
            SIMULATED
          </div>
          <h3 className="font-bold text-lg mb-1">Capability Evolution (Reference Periods)</h3>
          <p className="text-sm text-muted-foreground mb-6">
            Tracking overall workforce readiness and skill coverage trends.
          </p>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={view.trendData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorReadiness" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f8a8b" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#4f8a8b" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorCoverage" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2f5274" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#2f5274" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#888888"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `${value}%`}
                />
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <RechartsTooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e5e7eb",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  }}
                  formatter={(value: any) => [`${value}%`]}
                />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: "20px" }} />
                <Area
                  type="monotone"
                  name="Readiness"
                  dataKey="readiness"
                  stroke="#4f8a8b"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorReadiness)"
                />
                <Area
                  type="monotone"
                  name="Coverage"
                  dataKey="coverage"
                  stroke="#2f5274"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorCoverage)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* INSIGHTS */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="level-3 p-6 rounded-2xl relative overflow-hidden flex flex-col"
        >
          <div className="absolute top-4 right-4 bg-primary/5 text-primary text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider border border-primary/20">
            SIMULATED
          </div>
          <h3 className="font-bold mb-6 text-lg">Actionable Insights</h3>

          <div className="space-y-4 flex-1">
            {view.insights.map((insight: any) => (
              <div key={insight.id} className="p-4 rounded-xl border border-border bg-background/50">
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 w-8 h-8 shrink-0 rounded-full flex items-center justify-center 
                    ${
                      insight.type === "positive"
                        ? "bg-green-100 text-green-600"
                        : insight.type === "warning"
                          ? "bg-orange-100 text-orange-600"
                          : "bg-primary/10 text-primary"
                    }`}
                  >
                    {insight.type === "positive" ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : insight.type === "warning" ? (
                      <AlertCircle className="w-4 h-4" />
                    ) : (
                      <TrendingUp className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm mb-1">{insight.title}</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">{insight.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={() => navigate("/organisation-portal/talent")}
            className="mt-6 w-full py-2.5 bg-primary/5 hover:bg-primary/10 text-primary font-medium rounded-xl transition-colors border border-primary/10 flex items-center justify-center gap-2"
          >
            Explore Talent Pool <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>
      </div>

      {/* BREAKDOWN CHART */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="level-3 p-6 rounded-2xl relative"
      >
        <div className="absolute top-4 right-4 bg-primary/5 text-primary text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider border border-primary/20">
          SIMULATED
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="font-bold text-lg mb-1">Capability Coverage Breakdown</h3>
            <p className="text-sm text-muted-foreground">
              Reference coverage across core organisational capabilities.
            </p>
          </div>
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="px-4 py-2 border border-border bg-background rounded-xl hover:bg-muted transition-colors focus:outline-none text-sm font-medium"
          >
            <option value="All">All Capabilities</option>
            {view.departments.map((d: string) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="h-[350px] w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={view.breakdownData}
              margin={{ top: 20, right: 30, left: 0, bottom: 5 }}
              barSize={40}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
              <XAxis dataKey="capability" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis
                stroke="#888888"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `${value}%`}
              />
              <RechartsTooltip
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #e5e7eb",
                  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                }}
                cursor={{ fill: "#f3f4f6" }}
                formatter={(value: any) => [`${value}%`]}
              />
              <Legend iconType="circle" wrapperStyle={{ paddingTop: "20px" }} />
              <Bar dataKey="Coverage" fill="#2f5274" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  alert,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  alert?: boolean;
}) {
  return (
    <div
      className={`p-4 rounded-2xl border ${alert ? "border-orange-200 bg-orange-50/30" : "border-border bg-card"} relative overflow-hidden flex flex-col justify-between h-full`}
    >
      <div className="absolute top-2 right-2 bg-primary/5 text-primary text-[8px] font-bold px-1 py-0.5 rounded-sm uppercase tracking-wider border border-primary/20">
        ESTIMATE
      </div>
      <div
        className={`w-8 h-8 rounded-full ${alert ? "bg-orange-100 text-orange-600" : "bg-primary/10 text-primary"} flex items-center justify-center mb-3 mt-1`}
      >
        {icon}
      </div>
      <div>
        <div className={`text-2xl font-bold ${alert ? "text-orange-700" : ""} mb-1`}>{value}</div>
        <div className="text-xs font-medium text-muted-foreground leading-tight">{title}</div>
      </div>
    </div>
  );
}
