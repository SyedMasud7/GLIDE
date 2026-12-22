import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Filter,
  Shield,
  Activity,
  TrendingDown,
  Target,
  Brain,
  ArrowRight,
  Zap,
  AlertCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/useAuth";
import type { OrganisationProfile } from "../../lib/auth";
import { organisationService } from "../../lib/api/services/organisationService";

export function TalentIntelligence() {
  const { profile } = useAuth();
  const orgProfile = profile as OrganisationProfile | null;
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState("");
  const [gapsOnly, setGapsOnly] = useState(false);

  const [remoteData, setRemoteData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    organisationService
      .getTalentIntelligence()
      .then(setRemoteData)
      .catch((reason) =>
        setError(reason instanceof Error ? reason.message : "Talent intelligence unavailable"),
      );
  }, []);
  const isGap = (item: any) => item.severity === "Critical" || item.severity === "High";
  const strongest = [...(remoteData?.skills || [])].sort(
    (a: any, b: any) => b.coveragePercent - a.coveragePercent,
  )[0];
  const view: any = {
    workforceSize: "—",
    coverage: remoteData?.coveragePercent || 0,
    topStrength: strongest?.skill || "—",
    priorityGap: remoteData?.priorityCapabilities?.[0] || "—",
    capabilities: (remoteData?.skills || []).map((item: any) => ({
      skill: item.skill,
      headcount: item.workforceSharePercent,
      proficiency: item.concentration,
      coverage: item.coveragePercent,
      severity: item.severity,
      importance: isGap(item) ? "High" : "Moderate",
      gap: isGap(item),
      gapReason: `${item.coveragePercent}% of the reference requirement is covered.`,
    })),
  };

  if (!orgProfile || (!remoteData && !error)) {
    return (
      <div className="p-8 max-w-7xl mx-auto w-full flex justify-center items-center h-64">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-muted-foreground">{error || "Loading Talent Intelligence..."}</p>
        </div>
      </div>
    );
  }

  const filteredCapabilities = view.capabilities.filter(
    (c: any) => c.skill.toLowerCase().includes(searchTerm.toLowerCase()) && (!gapsOnly || c.gap),
  );

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
      <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-sm font-medium text-primary uppercase tracking-wider">
              Talent Intelligence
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
            Workforce Capabilities
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-muted-foreground mt-2 max-w-2xl text-lg"
          >
            Analyse the skill distribution and readiness of {orgProfile.name || "your organisation"}'s talent
            pool.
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Tracked Workforce" value={view.workforceSize} icon={<Activity />} />
        <StatCard title="Skill Coverage" value={`${view.coverage}%`} icon={<Shield />} />
        <StatCard title="Top Strength" value={view.topStrength} icon={<Zap />} />
        <StatCard title="Priority Gap" value={view.priorityGap} icon={<TrendingDown />} alert />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* MAIN LIST */}
        <div className="lg:col-span-2 space-y-4">
          <div className="level-3 rounded-2xl p-4 flex flex-col sm:flex-row gap-4 mb-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search capabilities..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-xl focus:outline-none focus:border-primary/50"
              />
            </div>
            <button
              onClick={() => setGapsOnly((value) => !value)}
              aria-pressed={gapsOnly}
              className="flex items-center justify-center gap-2 px-4 py-2 border border-border bg-background rounded-xl hover:bg-muted transition-colors whitespace-nowrap"
            >
              <Filter className="w-4 h-4" />
              {gapsOnly ? "Show All" : "Filter Gaps"}
            </button>
          </div>

          <div className="space-y-3 relative">
            <div className="absolute -top-3 right-0 bg-primary/5 text-primary text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider border border-primary/20 z-10">
              ESTIMATE
            </div>
            <AnimatePresence>
              {filteredCapabilities.length > 0 ? (
                filteredCapabilities.map((cap: any, i: number) => (
                  <motion.div
                    key={cap.skill}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: i * 0.05 }}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-card border ${cap.gap ? "border-orange-200 bg-orange-50/30" : "border-border"} rounded-xl hover:border-primary/30 transition-colors`}
                  >
                    <div className="flex items-start gap-4 mb-3 sm:mb-0">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${cap.gap ? "bg-orange-100 text-orange-600" : "bg-primary/10 text-primary"}`}
                      >
                        {cap.gap ? <AlertCircle className="w-5 h-5" /> : <Brain className="w-5 h-5" />}
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg">{cap.skill}</h3>
                        <p className="text-sm text-muted-foreground flex items-center gap-2">
                          <span>{cap.headcount}% demand share</span>
                          <span className="w-1 h-1 rounded-full bg-border"></span>
                          <span className="font-medium">{cap.coverage}% coverage</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto">
                      <div className="text-left sm:text-right">
                        <div className="text-sm font-semibold">{cap.importance} Importance</div>
                        <div
                          className={`text-xs ${cap.gap ? "text-orange-600 font-medium" : "text-muted-foreground"}`}
                        >
                          {cap.gap
                            ? `${cap.severity} Capability Gap`
                            : cap.severity === "Moderate"
                              ? "Moderate Gap"
                              : "Healthy Coverage"}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="p-8 text-center border border-dashed border-border rounded-xl text-muted-foreground">
                  No capabilities match your search.
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* SIDE PANEL */}
        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="level-3 p-6 rounded-2xl relative overflow-hidden"
          >
            <div className="absolute top-4 right-4 bg-primary/5 text-primary text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider border border-primary/20">
              SIMULATED
            </div>
            <h3 className="font-bold mb-4 flex items-center gap-2 text-lg">
              <Target className="w-5 h-5 text-primary" />
              Talent Gap Insights
            </h3>

            <div className="space-y-5">
              {view.capabilities
                .filter((c: any) => c.gap)
                .map((gapItem: any, idx: number) => (
                  <div key={idx} className="pb-4 border-b border-border last:border-0 last:pb-0">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-semibold text-orange-600">{gapItem.skill}</span>
                      <span className="text-xs font-medium bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">
                        {gapItem.severity}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{gapItem.gapReason}</p>
                  </div>
                ))}

              {view.capabilities.filter((c: any) => c.gap).length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No critical capability gaps identified at this time.
                </p>
              )}
            </div>

            <button
              onClick={() => navigate("/organisation-portal/radar")}
              className="mt-6 w-full py-2.5 bg-primary/5 hover:bg-primary/10 text-primary font-medium rounded-xl transition-colors border border-primary/10 flex items-center justify-center gap-2"
            >
              Open Talent Gap Radar <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
        </div>
      </div>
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
  value: string | number;
  icon: React.ReactNode;
  alert?: boolean;
}) {
  return (
    <div
      className={`p-5 rounded-2xl border ${alert ? "border-orange-200 bg-orange-50/30" : "border-border bg-card"} relative overflow-hidden`}
    >
      <div className="absolute top-2 right-2 bg-primary/5 text-primary text-[8px] font-bold px-1 py-0.5 rounded-sm uppercase tracking-wider border border-primary/20">
        ESTIMATE
      </div>
      <div className="flex items-center justify-between mb-3 text-muted-foreground mt-2">
        <span className="text-sm font-medium">{title}</span>
        <div
          className={`w-8 h-8 rounded-full ${alert ? "bg-orange-100 text-orange-600" : "bg-primary/10 text-primary"} flex items-center justify-center`}
        >
          {icon}
        </div>
      </div>
      <div className={`text-2xl font-bold ${alert ? "text-orange-700" : ""}`}>{value}</div>
    </div>
  );
}
