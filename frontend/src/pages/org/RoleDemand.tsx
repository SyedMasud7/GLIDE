import { useMemo, useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Activity, Search, TrendingUp, TrendingDown, Target, AlertCircle, ArrowRight, Brain, Briefcase } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../../lib/useAuth"
import type { OrganisationProfile } from "../../lib/auth"
import { organisationService } from "../../lib/api/services/organisationService"

type RoleDemandLevel = "High" | "Medium" | "Low"
type Trend = "Up" | "Down" | "Stable"

interface SkillDemand {
  name: string;
  demandLevel: RoleDemandLevel;
  currentSupply: "High" | "Medium" | "Low";
  gapSeverity: "Critical" | "Moderate" | "None";
  importance: "High" | "Medium";
}

interface RoleDemandData {
  id: string;
  title: string;
  demandLevel: RoleDemandLevel;
  trend: Trend;
  priority: "High" | "Medium" | "Low";
  workforceCoverage: number; // percentage
  skillShortage: boolean;
  skills: SkillDemand[];
}

export function RoleDemand() {
  const { profile } = useAuth()
  const orgProfile = profile as OrganisationProfile | null
  const navigate = useNavigate()
  
  const [searchTerm, setSearchTerm] = useState("")
  const [sortBy, setSortBy] = useState<"demand" | "gap">("demand")
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null)
  const [remoteData, setRemoteData] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => { organisationService.getRoleDemand().then(setRemoteData).catch((reason) => setError(reason instanceof Error ? reason.message : 'Role demand unavailable')) }, [])

  // Memoize demo data
  const fallbackData = useMemo(() => {
    const isTech = orgProfile?.industry === "Technology"
    const isHealthcare = orgProfile?.industry === "Healthcare"
    
    let roles: RoleDemandData[] = []
    
    if (isTech) {
      roles = [
        {
          id: "role-1",
          title: "AI Solutions Architect",
          demandLevel: "High",
          trend: "Up",
          priority: "High",
          workforceCoverage: 30,
          skillShortage: true,
          skills: [
            { name: "LLM Orchestration", demandLevel: "High", currentSupply: "Low", gapSeverity: "Critical", importance: "High" },
            { name: "System Design", demandLevel: "High", currentSupply: "Medium", gapSeverity: "Moderate", importance: "High" },
            { name: "Python", demandLevel: "Medium", currentSupply: "High", gapSeverity: "None", importance: "Medium" }
          ]
        },
        {
          id: "role-2",
          title: "Cloud Security Engineer",
          demandLevel: "High",
          trend: "Up",
          priority: "High",
          workforceCoverage: 45,
          skillShortage: true,
          skills: [
            { name: "Zero Trust Architecture", demandLevel: "High", currentSupply: "Low", gapSeverity: "Critical", importance: "High" },
            { name: "AWS IAM", demandLevel: "High", currentSupply: "Medium", gapSeverity: "Moderate", importance: "High" }
          ]
        },
        {
          id: "role-3",
          title: "Frontend Tech Lead",
          demandLevel: "Medium",
          trend: "Stable",
          priority: "Medium",
          workforceCoverage: 80,
          skillShortage: false,
          skills: [
            { name: "React / Next.js", demandLevel: "High", currentSupply: "High", gapSeverity: "None", importance: "High" },
            { name: "Team Leadership", demandLevel: "Medium", currentSupply: "Medium", gapSeverity: "Moderate", importance: "Medium" }
          ]
        }
      ]
    } else if (isHealthcare) {
      roles = [
        {
          id: "role-1",
          title: "Clinical Data Informaticist",
          demandLevel: "High",
          trend: "Up",
          priority: "High",
          workforceCoverage: 25,
          skillShortage: true,
          skills: [
            { name: "EHR Interoperability", demandLevel: "High", currentSupply: "Low", gapSeverity: "Critical", importance: "High" },
            { name: "Data Privacy (HIPAA)", demandLevel: "High", currentSupply: "Medium", gapSeverity: "Moderate", importance: "High" }
          ]
        },
        {
          id: "role-2",
          title: "Telehealth Operations Manager",
          demandLevel: "Medium",
          trend: "Up",
          priority: "Medium",
          workforceCoverage: 60,
          skillShortage: false,
          skills: [
            { name: "Remote Process Optimization", demandLevel: "Medium", currentSupply: "Medium", gapSeverity: "None", importance: "High" }
          ]
        }
      ]
    } else {
      roles = [
        {
          id: "role-1",
          title: "Digital Transformation Lead",
          demandLevel: "High",
          trend: "Up",
          priority: "High",
          workforceCoverage: 35,
          skillShortage: true,
          skills: [
            { name: "Change Management", demandLevel: "High", currentSupply: "Low", gapSeverity: "Critical", importance: "High" },
            { name: "Process Automation", demandLevel: "High", currentSupply: "Medium", gapSeverity: "Moderate", importance: "High" }
          ]
        },
        {
          id: "role-2",
          title: "Data Analyst",
          demandLevel: "Medium",
          trend: "Stable",
          priority: "Medium",
          workforceCoverage: 75,
          skillShortage: false,
          skills: [
            { name: "SQL", demandLevel: "High", currentSupply: "High", gapSeverity: "None", importance: "High" },
            { name: "Data Visualization", demandLevel: "Medium", currentSupply: "Medium", gapSeverity: "None", importance: "Medium" }
          ]
        }
      ]
    }

    const highDemandCount = roles.filter(r => r.demandLevel === "High").length
    const criticalShortages = roles.reduce((acc, r) => acc + r.skills.filter(s => s.gapSeverity === "Critical").length, 0)
    const avgReadiness = Math.round(roles.reduce((acc, r) => acc + r.workforceCoverage, 0) / (roles.length || 1))

    return {
      highDemandCount,
      criticalShortages,
      avgReadiness,
      roles
    }
  }, [orgProfile])
  const demoData: any = remoteData ? (() => {
    const roles = (remoteData.roles || []).map((role: any) => ({ id: role.careerId, title: role.career, demandLevel: role.demandIndex >= 75 ? 'High' : role.demandIndex >= 55 ? 'Medium' : 'Low', trend: role.trend === 'up' ? 'Up' : role.trend === 'down' ? 'Down' : 'Stable', priority: role.demandIndex >= 75 ? 'High' : 'Medium', workforceCoverage: Math.round(role.demandIndex), skillShortage: role.demandIndex < 55, skills: (role.relevantSkills || []).map((name: string) => ({ name, demandLevel: 'Medium', currentSupply: 'Medium', gapSeverity: role.demandIndex < 55 ? 'Critical' : 'None', importance: 'High' })) }))
    return { highDemandCount: roles.filter((role: any) => role.demandLevel === 'High').length, criticalShortages: roles.filter((role: any) => role.skillShortage).length, avgReadiness: Math.round(roles.reduce((total: number, role: any) => total + role.workforceCoverage, 0) / (roles.length || 1)), roles }
  })() : { highDemandCount: 0, criticalShortages: 0, avgReadiness: 0, roles: [] }
  void fallbackData

  if (!orgProfile || !remoteData) {
    return (
      <div className="p-8 max-w-7xl mx-auto w-full flex justify-center items-center h-64">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-muted-foreground">{error || 'Loading Role & Skill Demand...'}</p>
        </div>
      </div>
    )
  }

  let filteredRoles = demoData.roles.filter((r: any) =>
    r.title.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (sortBy === "gap") {
    filteredRoles = [...filteredRoles].sort((a, b) => (b.skillShortage ? 1 : 0) - (a.skillShortage ? 1 : 0))
  } else {
    // sort by demand High > Medium > Low
    const demandWeight: Record<string, number> = { "High": 3, "Medium": 2, "Low": 1 }
    filteredRoles = [...filteredRoles].sort((a, b) => demandWeight[b.demandLevel] - demandWeight[a.demandLevel])
  }

  const selectedRole = demoData.roles.find((r: any) => r.id === selectedRoleId)

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
      <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-sm font-medium text-purple-600 uppercase tracking-wider">Role & Skill Demand</span>
            <span className="bg-blue-50 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider border border-blue-200">
              SIMULATION / ESTIMATE
            </span>
          </div>
          <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-3xl md:text-4xl font-bold tracking-tight">
            Market Intelligence
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-muted-foreground mt-2 max-w-2xl text-lg">
            Understand demand for key roles and required skills in the {orgProfile.industry} sector ({orgProfile.location}).
          </motion.p>
        </div>
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="flex gap-3">
           <button 
             onClick={() => navigate('/organisation-portal/talent')}
             className="bg-background text-foreground border border-border px-5 py-2.5 rounded-xl font-medium hover:bg-muted transition-colors shadow-sm flex items-center gap-2"
           >
             Talent Intelligence <ArrowRight className="w-4 h-4" />
           </button>
        </motion.div>
      </header>

      {/* OVERVIEW STATS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <StatCard title="High Demand Roles" value={demoData.highDemandCount.toString()} icon={<Activity />} />
        <StatCard title="Critical Skill Shortages" value={demoData.criticalShortages.toString()} icon={<AlertCircle />} alert={demoData.criticalShortages > 0} />
        <StatCard title="Avg. Workforce Readiness" value={`${demoData.avgReadiness}%`} icon={<Target />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* MAIN LIST */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-card border border-border rounded-2xl p-4 flex flex-col sm:flex-row gap-4 mb-2">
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
            <div className="absolute -top-3 right-0 bg-blue-50 text-blue-700 text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider border border-blue-200 z-10">
              ESTIMATE
            </div>
            <AnimatePresence>
              {filteredRoles.length > 0 ? filteredRoles.map((role: any, i: number) => (
                <motion.div 
                  key={role.id} 
                  initial={{ opacity: 0, y: 10 }} 
                  animate={{ opacity: 1, y: 0 }} 
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: i * 0.05 }} 
                  onClick={() => setSelectedRoleId(role.id === selectedRoleId ? null : role.id)}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-card border ${role.id === selectedRoleId ? 'border-primary shadow-sm' : role.skillShortage ? 'border-orange-200 bg-orange-50/10' : 'border-border'} rounded-xl hover:border-primary/50 transition-all cursor-pointer`}
                >
                  <div className="flex items-start gap-4 mb-3 sm:mb-0">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${role.skillShortage ? 'bg-orange-100 text-orange-600' : 'bg-primary/10 text-primary'}`}>
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">{role.title}</h3>
                      <div className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                        <span className={`px-2 py-0.5 rounded-sm text-[10px] uppercase font-bold ${role.demandLevel === 'High' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'}`}>
                          {role.demandLevel} Demand
                        </span>
                        <span className="flex items-center gap-1">
                          {role.trend === 'Up' ? <TrendingUp className="w-3 h-3 text-green-500" /> : role.trend === 'Down' ? <TrendingDown className="w-3 h-3 text-red-500" /> : <Activity className="w-3 h-3 text-gray-400" />}
                          {role.trend}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                     <div className="text-sm font-medium">Readiness: {role.workforceCoverage}%</div>
                     {role.skillShortage && (
                       <div className="text-xs text-orange-600 font-medium flex items-center gap-1">
                         <AlertCircle className="w-3 h-3" /> Skill Shortage
                       </div>
                     )}
                  </div>
                </motion.div>
              )) : (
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
                className="bg-card border border-border p-6 rounded-2xl relative overflow-hidden"
              >
                <div className="absolute top-4 right-4 bg-blue-50 text-blue-700 text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider border border-blue-200">
                  SIMULATED
                </div>
                <h3 className="font-bold mb-1 text-lg pr-16">{selectedRole.title}</h3>
                <p className="text-sm text-muted-foreground mb-6">Skill Demand Analysis</p>
                
                <div className="space-y-4">
                  {selectedRole.skills.map((skill: any, idx: number) => (
                    <div key={idx} className="p-4 border border-border rounded-xl bg-background/50">
                      <div className="flex justify-between items-start mb-2">
                        <span className="font-semibold text-sm">{skill.name}</span>
                        {skill.gapSeverity === 'Critical' && (
                          <span className="text-[10px] font-bold bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded-sm uppercase tracking-wider">Critical Gap</span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="text-muted-foreground">
                          Market Demand: <span className="font-medium text-foreground">{skill.demandLevel}</span>
                        </div>
                        <div className="text-muted-foreground">
                          Current Supply: <span className="font-medium text-foreground">{skill.currentSupply}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <button 
                  onClick={() => navigate('/organisation-portal/radar')}
                  className="mt-6 w-full py-2.5 bg-primary/5 hover:bg-primary/10 text-primary font-medium rounded-xl transition-colors border border-primary/10 flex items-center justify-center gap-2"
                >
                  Analyze in Gap Radar <ArrowRight className="w-4 h-4" />
                </button>
              </motion.div>
            ) : (
              <motion.div 
                key="empty"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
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
  )
}

function StatCard({ title, value, icon, alert }: { title: string, value: string, icon: React.ReactNode, alert?: boolean }) {
  return (
    <div className={`p-5 rounded-2xl border ${alert ? 'border-orange-200 bg-orange-50/30' : 'border-border bg-card'} relative overflow-hidden`}>
      <div className="absolute top-2 right-2 bg-blue-50 text-blue-700 text-[8px] font-bold px-1 py-0.5 rounded-sm uppercase tracking-wider border border-blue-200">
        ESTIMATE
      </div>
      <div className="flex items-center justify-between mb-3 text-muted-foreground mt-2">
        <span className="text-sm font-medium">{title}</span>
        <div className={`w-8 h-8 rounded-full ${alert ? 'bg-orange-100 text-orange-600' : 'bg-primary/10 text-primary'} flex items-center justify-center`}>
          {icon}
        </div>
      </div>
      <div className={`text-3xl font-bold ${alert ? 'text-orange-700' : ''}`}>{value}</div>
    </div>
  )
}
