import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  Search,
  TrendingUp,
  TrendingDown,
  Target,
  AlertCircle,
  ArrowRight,
  Brain,
  Briefcase,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/useAuth";
import type { OrganisationProfile } from "../../lib/auth";
import { organisationService } from "../../lib/api/services/organisationService";

export function RoleDemand() {
  const { profile } = useAuth();
  const orgProfile = profile as OrganisationProfile | null;
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"demand" | "gap">("demand");
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [remoteData, setRemoteData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    Promise.all([organisationService.getRoleDemand(), organisationService.getTalentGapRadar()])
      .then(([demand, radar]) => setRemoteData({ ...demand, gaps: radar.gaps || [] }))
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Role demand unavailable"));
  }, []);

  const view: any = remoteData
    ? (() => {
        const level = (index: number) => (index >= 75 ? "High" : index >= 55 ? "Medium" : "Low");
        const severityBySkill = new Map<string, string>(
          remoteData.gaps.map((gap: any) => [gap.capability, gap.severity]),
        );
        const demandBySkill = new Map<string, number>(
          (remoteData.skills || []).map((skill: any) => [skill.skill, skill.demandIndex]),
        );
        const supply = (severity?: string) =>
          !severity
            ? "Not measured"
            : severity === "Critical"
              ? "Low"
              : severity === "High"
                ? "Medium"
                : "High";
        const roles = (remoteData.roles || [])
          .map((role: any) => ({
            id: role.careerId,
            title: role.career,
            demandLevel: level(role.demandIndex),
            trend: role.trend === "up" ? "Up" : role.trend === "down" ? "Down" : "Stable",
            priority: role.demandIndex >= 75 ? "High" : "Medium",
            demandIndex: Math.round(role.demandIndex),
            criticalGaps: (role.relevantSkills || []).filter(
              (name: string) => severityBySkill.get(name) === "Critical",
            ).length,
            skills: (role.relevantSkills || []).map((name: string) => ({
              name,
              demandLevel: demandBySkill.has(name) ? level(demandBySkill.get(name)!) : "Not measured",
              currentSupply: supply(severityBySkill.get(name)),
              gapSeverity: severityBySkill.get(name) || "None",
              importance: "High",
            })),
          }))
          .map((role: any) => ({ ...role, skillShortage: role.criticalGaps > 0 }));
        return {
          highDemandCount: roles.filter((role: any) => role.demandLevel === "High").length,
          criticalShortages: remoteData.gaps.filter((gap: any) => gap.severity === "Critical").length,
          avgDemand: Math.round(
            roles.reduce((total: number, role: any) => total + role.demandIndex, 0) / (roles.length || 1),
          ),
          roles,
        };
      })()
    : { highDemandCount: 0, criticalShortages: 0, avgDemand: 0, roles: [] };

  if (!orgProfile || !remoteData) {
    return (
      <div className="p-8 max-w-7xl mx-auto w-full flex justify-center items-center h-64">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-muted-foreground">{error || "Loading Role & Skill Demand..."}</p>
        </div>
      </div>
    );
  }

  let filteredRoles = view.roles.filter((r: any) => r.title.toLowerCase().includes(searchTerm.toLowerCase()));

  if (sortBy === "gap") {
    filteredRoles = [...filteredRoles].sort((a, b) => b.criticalGaps - a.criticalGaps);
  } else {
    filteredRoles = [...filteredRoles].sort((a, b) => b.demandIndex - a.demandIndex);
  }

  const selectedRole = view.roles.find((r: any) => r.id === selectedRoleId);

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
      <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-sm font-medium text-primary uppercase tracking-wider">
              Role & Skill Demand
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
            Market Intelligence
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-muted-foreground mt-2 max-w-2xl text-lg"
          >
            Understand demand for key roles and required skills in the {orgProfile.industry} sector (
            {orgProfile.location}).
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
            Talent Intelligence <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>
      </header>

      {/* OVERVIEW STATS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <StatCard title="High Demand Roles" value={view.highDemandCount.toString()} icon={<Activity />} />
        <StatCard
          title="Critical Skill Shortages"
          value={view.criticalShortages.toString()}
          icon={<AlertCircle />}
          alert={view.criticalShortages > 0}
        />
        <StatCard title="Avg. Demand Index" value={`${view.avgDemand} / 100`} icon={<Target />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* MAIN LIST */}
        <div className="lg:col-span-2 space-y-4">
          <div className="level-3 rounded-2xl p-4 flex flex-col sm:flex-row gap-4 mb-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search roles..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-xl focus:outline-none focus:border-primary/50"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "demand" | "gap")}
              className="px-4 py-2 border border-border bg-background rounded-xl hover:bg-muted transition-colors focus:outline-none"
            >
              <option value="demand">Sort by Demand</option>
              <option value="gap">Sort by Gap Severity</option>
            </select>
          </div>

          <div className="space-y-3 relative">
            <div className="absolute -top-3 right-0 bg-primary/5 text-primary text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider border border-primary/20 z-10">
              ESTIMATE
            </div>
            <AnimatePresence>
              {filteredRoles.length > 0 ? (
                filteredRoles.map((role: any, i: number) => (
                  <motion.div
                    key={role.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: i * 0.05 }}
                    onClick={() => setSelectedRoleId(role.id === selectedRoleId ? null : role.id)}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-card border ${role.id === selectedRoleId ? "border-primary shadow-sm" : role.skillShortage ? "border-orange-200 bg-orange-50/10" : "border-border"} rounded-xl hover:border-primary/50 transition-all cursor-pointer`}
                  >
                    <div className="flex items-start gap-4 mb-3 sm:mb-0">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${role.skillShortage ? "bg-orange-100 text-orange-600" : "bg-primary/10 text-primary"}`}
                      >
                        <Briefcase className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg">{role.title}</h3>
                        <div className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                          <span
                            className={`px-2 py-0.5 rounded-sm text-[10px] uppercase font-bold ${role.demandLevel === "High" ? "bg-primary/10 text-primary" : "bg-gray-100 text-gray-600"}`}
                          >
                            {role.demandLevel} Demand
                          </span>
                          <span className="flex items-center gap-1">
                            {role.trend === "Up" ? (
                              <TrendingUp className="w-3 h-3 text-green-500" />
                            ) : role.trend === "Down" ? (
                              <TrendingDown className="w-3 h-3 text-red-500" />
                            ) : (
                              <Activity className="w-3 h-3 text-gray-400" />
                            )}
                            {role.trend}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className="text-sm font-medium">Demand index: {role.demandIndex}</div>
                      {role.skillShortage && (
                        <div className="text-xs text-orange-600 font-medium flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" /> Skill Shortage
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="p-8 text-center border border-dashed border-border rounded-xl text-muted-foreground">
                  No roles match your search.
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* SIDE PANEL */}
        <div className="space-y-6">
          <AnimatePresence mode="wait">
            {selectedRole ? (
              <motion.div
                key={selectedRole.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="level-3 p-6 rounded-2xl relative overflow-hidden"
              >
                <div className="absolute top-4 right-4 bg-primary/5 text-primary text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider border border-primary/20">
                  SIMULATED
                </div>
                <h3 className="font-bold mb-1 text-lg pr-16">{selectedRole.title}</h3>
                <p className="text-sm text-muted-foreground mb-6">Skill Demand Analysis</p>

                <div className="space-y-4">
                  {selectedRole.skills.map((skill: any, idx: number) => (
                    <div key={idx} className="p-4 border border-border rounded-xl bg-background/50">
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-semibold text-sm">{skill.name}</span>
                        {skill.gapSeverity === "Critical" && (
                          <span className="text-[10px] font-bold bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded-sm uppercase tracking-wider">
                            Critical Gap
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="text-muted-foreground">
                          Market Demand:{" "}
                          <span className="font-medium text-foreground">{skill.demandLevel}</span>
                        </div>
                        <div className="text-muted-foreground">
                          Current Supply:{" "}
                          <span className="font-medium text-foreground">{skill.currentSupply}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => navigate("/organisation-portal/radar")}
                  className="mt-6 w-full py-2.5 bg-primary/5 hover:bg-primary/10 text-primary font-medium rounded-xl transition-colors border border-primary/10 flex items-center justify-center gap-2"
                >
                  Analyze in Gap Radar <ArrowRight className="w-4 h-4" />
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-card border border-dashed border-border p-8 rounded-2xl text-center text-muted-foreground flex flex-col items-center justify-center h-full min-h-[300px]"
              >
                <Brain className="w-8 h-8 mb-3 opacity-20" />
                <p>Select a role to view detailed skill demand and gaps.</p>
              </motion.div>
            )}
          </AnimatePresence>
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
  value: string;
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
      <div className={`text-3xl font-bold ${alert ? "text-orange-700" : ""}`}>{value}</div>
    </div>
  );
}
