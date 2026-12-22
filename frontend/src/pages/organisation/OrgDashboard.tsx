import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Building2, Users, Briefcase, AlertTriangle, ArrowRight, Activity, Zap, Target } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/useAuth";
import type { OrganisationProfile } from "../../lib/auth";
import { organisationService } from "../../lib/api/services/organisationService";

export function OrgDashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();

  // Cast the profile since we know we're in the org portal
  const orgProfile = profile as OrganisationProfile | null;

  const [commandCenter, setCommandCenter] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    organisationService
      .getCommandCenter()
      .then(setCommandCenter)
      .catch((reason) =>
        setError(reason instanceof Error ? reason.message : "Organisation intelligence unavailable"),
      );
  }, []);
  const priorityGaps = (commandCenter?.criticalSkillGaps || []).filter(
    (item: any) => item.severity === "Critical" || item.severity === "High",
  );
  const criticalCount = priorityGaps.filter((item: any) => item.severity === "Critical").length;
  const view = {
    employees: "—",
    openRoles: commandCenter?.highPriorityTalentNeeds?.length || 0,
    skillGapIndex: priorityGaps.length ? "Needs attention" : "No critical gaps",
    departments: new Set((commandCenter?.roleDemandIndicators || []).map((item: any) => item.domain)).size,
    criticalShortages: priorityGaps.map((item: any) => ({
      skill: item.capability,
      level: item.severity,
      gap: item.gap,
    })),
    readinessScore: commandCenter?.coveragePercent || 0,
  };

  const readinessBand =
    view.readinessScore >= 75
      ? { title: "On Target", text: "strong. Reference capability is close to the required level." }
      : view.readinessScore >= 50
        ? {
            title: "Approaching Target",
            text: "moderate. Reference capability is partway to the required level.",
          }
        : { title: "Below Target", text: "low. Reference capability is well below the required level." };

  if (!orgProfile || !commandCenter) {
    return (
      <div className="p-8 max-w-7xl mx-auto w-full flex justify-center items-center h-64">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-muted-foreground">{error || "Loading Organisation Data..."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto w-full">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <div className="flex justify-between items-start">
          <div className="mb-2">
            <span className="text-sm font-medium text-primary uppercase tracking-wider">Command Center</span>
            <h1 className="text-3xl font-bold tracking-tight mt-1">
              {orgProfile.name || "Organisation Dashboard"}
            </h1>
            <div className="text-sm text-muted-foreground mt-2 flex items-center gap-4">
              {orgProfile.industry && <span>Industry: {orgProfile.industry}</span>}
              {orgProfile.location && <span>Location: {orgProfile.location}</span>}
              {orgProfile.size && <span>Size: {orgProfile.size}</span>}
            </div>
          </div>
          <div className="bg-primary/5 text-primary text-xs font-semibold px-3 py-1 rounded-full border border-primary/20 uppercase tracking-wider">
            Simulation / Estimate
          </div>
        </div>
      </motion.div>

      {/* SECTION 1: WHAT IS HAPPENING? */}
      <div className="mb-10">
        <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
          <Activity className="w-5 h-5 text-primary" />
          What is happening?
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Employee Records"
            value={view.employees}
            icon={<Users />}
            trend="Not supplied to GLIDE"
          />
          <StatCard
            title="Open Roles"
            value={view.openRoles.toString()}
            icon={<Briefcase />}
            trend="High-priority reference roles"
          />
          <StatCard
            title="Skill Gap Index"
            value={view.skillGapIndex}
            icon={<AlertTriangle />}
            trend={`${criticalCount} critical, ${priorityGaps.length - criticalCount} high`}
          />
          <StatCard
            title="Departments"
            value={view.departments.toString()}
            icon={<Building2 />}
            trend="Active"
          />
        </div>
      </div>

      {/* SECTION 2: WHY DOES IT MATTER? */}
      <div className="mb-10">
        <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
          <Target className="w-5 h-5 text-primary" />
          Why does it matter?
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="col-span-2 p-6 rounded-2xl level-3 relative overflow-hidden">
            <div className="absolute top-4 right-4 bg-primary/5 text-primary text-[10px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider border border-primary/20">
              SIMULATED
            </div>
            <h3 className="text-lg font-semibold mb-2">Workforce Readiness</h3>
            <p className="text-sm text-muted-foreground mb-6">
              Aggregate capability vs future required skills based on your industry trajectory.
            </p>

            <div className="flex items-center gap-6 mb-4">
              <div className="w-32 h-32 rounded-full border-8 border-primary/20 flex items-center justify-center relative">
                <svg className="absolute inset-0 w-full h-full -rotate-90">
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-primary"
                    strokeDasharray="326"
                    strokeDashoffset={326 - (326 * view.readinessScore) / 100}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="text-3xl font-bold">{view.readinessScore}%</div>
              </div>
              <div>
                <h4 className="font-medium text-lg mb-1">{readinessBand.title}</h4>
                <p className="text-muted-foreground text-sm max-w-sm">
                  Your estimated workforce readiness of {view.readinessScore}% is {readinessBand.text}
                </p>
                <button
                  onClick={() => navigate("/organisation-portal/workforce")}
                  className="mt-4 text-sm text-primary font-medium flex items-center gap-1 hover:underline"
                >
                  View detailed workforce insights <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-2xl level-3 relative">
            <div className="absolute top-4 right-4 bg-primary/5 text-primary text-[10px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider border border-primary/20">
              ESTIMATE
            </div>
            <h3 className="text-lg font-semibold mb-4">Critical Shortages</h3>
            <ul className="space-y-4">
              {view.criticalShortages.map((item: any, idx: number) => (
                <li key={idx} className="flex flex-col pb-3 border-b border-border last:border-0 last:pb-0">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-medium">{item.skill}</span>
                    <span
                      className={
                        item.level === "Critical"
                          ? "text-red-500 font-medium text-sm"
                          : item.level === "High"
                            ? "text-orange-500 font-medium text-sm"
                            : "text-yellow-600 font-medium text-sm"
                      }
                    >
                      {item.level}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">Reference gap: {item.gap} points</span>
                </li>
              ))}
              {view.criticalShortages.length === 0 && (
                <li className="text-sm text-muted-foreground">No critical reference gaps returned.</li>
              )}
            </ul>
          </div>
        </div>
      </div>

      {/* SECTION 3: WHAT SHOULD WE DO NEXT? */}
      <div>
        <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
          <Zap className="w-5 h-5 text-primary" />
          What should we do next?
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <ActionCard
            title="Examine Talent Intelligence"
            description="Review deep analytics on your current talent pool and capabilities."
            actionText="Open Talent Intelligence"
            onClick={() => navigate("/organisation-portal/talent")}
          />
          <ActionCard
            title="Review Role Demand"
            description="Analyze open roles against market trends and internal fulfillment potential."
            actionText="Open Role Demand"
            onClick={() => navigate("/organisation-portal/demand")}
          />
          <ActionCard
            title="Analyze Skill Gaps"
            description="Map current workforce capabilities against strategic future requirements."
            actionText="Open Talent Gap Radar"
            onClick={() => navigate("/organisation-portal/radar")}
          />
        </div>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  trend,
}: {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend: string;
}) {
  return (
    <div className="p-6 rounded-2xl level-3 flex flex-col relative overflow-hidden">
      <div className="absolute top-3 right-3 bg-primary/5 text-primary text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider border border-primary/20">
        ESTIMATE
      </div>
      <div className="flex items-center justify-between mb-4 text-muted-foreground mt-2">
        <span className="text-sm font-medium">{title}</span>
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
          {icon}
        </div>
      </div>
      <div className="text-3xl font-bold mb-2">{value}</div>
      <div className="text-xs text-muted-foreground">{trend}</div>
    </div>
  );
}

function ActionCard({
  title,
  description,
  actionText,
  onClick,
}: {
  title: string;
  description: string;
  actionText: string;
  onClick: () => void;
}) {
  return (
    <div
      className="p-6 rounded-2xl border border-border bg-primary/5 hover:bg-primary/10 transition-colors flex flex-col h-full cursor-pointer group"
      onClick={onClick}
    >
      <h3 className="font-semibold mb-2 group-hover:text-primary transition-colors">{title}</h3>
      <p className="text-sm text-muted-foreground mb-6 flex-grow">{description}</p>
      <div className="flex items-center gap-2 text-sm font-medium text-primary mt-auto">
        {actionText} <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
      </div>
    </div>
  );
}
