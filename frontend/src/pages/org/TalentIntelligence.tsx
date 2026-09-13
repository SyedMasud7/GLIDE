import { useMemo, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Search, Filter, Shield, Activity, TrendingDown, Target, Brain, ArrowRight, Zap, AlertCircle } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../../lib/auth"
import type { OrganisationProfile } from "../../lib/auth"

export function TalentIntelligence() {
  const { profile } = useAuth()
  const orgProfile = profile as OrganisationProfile | null
  const navigate = useNavigate()
  
  const [searchTerm, setSearchTerm] = useState("")

  // Memoize demo data so it doesn't recalculate unnecessarily
  const demoData = useMemo(() => {
    const baseEmployees = orgProfile?.size === "1000-5000" ? 2450 : orgProfile?.size === "5000+" ? 8400 : 350;
    
    // Core capabilities based loosely on industry
    const isTech = orgProfile?.industry === "Technology"
    const capabilities = isTech ? [
      { skill: "Cloud Architecture", headcount: Math.floor(baseEmployees * 0.15), proficiency: "Advanced", importance: "Critical", trend: "stable", gap: false },
      { skill: "Frontend Development", headcount: Math.floor(baseEmployees * 0.22), proficiency: "Advanced", importance: "High", trend: "up", gap: false },
      { skill: "Machine Learning", headcount: Math.floor(baseEmployees * 0.04), proficiency: "Intermediate", importance: "Critical", trend: "down", gap: true, gapReason: "Demand scaling faster than internal upskilling." },
      { skill: "Cybersecurity", headcount: Math.floor(baseEmployees * 0.08), proficiency: "Intermediate", importance: "High", trend: "down", gap: true, gapReason: "Recent compliance requirements require advanced proficiency." },
      { skill: "Product Management", headcount: Math.floor(baseEmployees * 0.12), proficiency: "Advanced", importance: "High", trend: "stable", gap: false }
    ] : [
      { skill: "Data Analysis", headcount: Math.floor(baseEmployees * 0.18), proficiency: "Intermediate", importance: "High", trend: "up", gap: false },
      { skill: "Project Management", headcount: Math.floor(baseEmployees * 0.25), proficiency: "Advanced", importance: "High", trend: "stable", gap: false },
      { skill: "Digital Transformation", headcount: Math.floor(baseEmployees * 0.05), proficiency: "Beginner", importance: "Critical", trend: "down", gap: true, gapReason: "Strategic shift requires immediate capability boost." },
      { skill: "Process Automation", headcount: Math.floor(baseEmployees * 0.08), proficiency: "Intermediate", importance: "Medium", trend: "stable", gap: false }
    ]

    return {
      workforceSize: baseEmployees,
      coverage: 76,
      topStrength: isTech ? "Frontend Development" : "Project Management",
      priorityGap: isTech ? "Machine Learning" : "Digital Transformation",
      capabilities
    }
  }, [orgProfile])

  if (!orgProfile) {
    return (
      <div className="p-8 max-w-7xl mx-auto w-full flex justify-center items-center h-64">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-muted-foreground">Loading Talent Intelligence...</p>
        </div>
      </div>
    )
  }

  const filteredCapabilities = demoData.capabilities.filter(c => 
    c.skill.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
      <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-sm font-medium text-purple-600 uppercase tracking-wider">Talent Intelligence</span>
            <span className="bg-blue-50 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider border border-blue-200">
              SIMULATION / ESTIMATE
            </span>
          </div>
          <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-3xl md:text-4xl font-bold tracking-tight">
            Workforce Capabilities
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-muted-foreground mt-2 max-w-2xl text-lg">
            Analyse the skill distribution and readiness of {orgProfile.name || "your organisation"}'s talent pool.
          </motion.p>
        </div>
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="flex gap-3">
           <button 
             onClick={() => navigate('/organisation-portal/demand')}
             className="bg-background text-foreground border border-border px-5 py-2.5 rounded-xl font-medium hover:bg-muted transition-colors shadow-sm flex items-center gap-2"
           >
             Role Demand <ArrowRight className="w-4 h-4" />
           </button>
        </motion.div>
      </header>

      {/* OVERVIEW STATS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Total Tracked Workforce" value={demoData.workforceSize.toLocaleString()} icon={<Activity />} />
        <StatCard title="Skill Coverage" value={`${demoData.coverage}%`} icon={<Shield />} />
        <StatCard title="Top Strength" value={demoData.topStrength} icon={<Zap />} />
        <StatCard title="Priority Gap" value={demoData.priorityGap} icon={<TrendingDown />} alert />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* MAIN LIST */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-card border border-border rounded-2xl p-4 flex flex-col sm:flex-row gap-4 mb-2">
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
            <button className="flex items-center justify-center gap-2 px-4 py-2 border border-border bg-background rounded-xl hover:bg-muted transition-colors whitespace-nowrap">
              <Filter className="w-4 h-4" />
              Filter Gaps
            </button>
          </div>

          <div className="space-y-3 relative">
            <div className="absolute -top-3 right-0 bg-blue-50 text-blue-700 text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider border border-blue-200 z-10">
              ESTIMATE
            </div>
            <AnimatePresence>
              {filteredCapabilities.length > 0 ? filteredCapabilities.map((cap, i) => (
                <motion.div 
                  key={cap.skill} 
                  initial={{ opacity: 0, y: 10 }} 
                  animate={{ opacity: 1, y: 0 }} 
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: i * 0.05 }} 
                  className={`flex flex-col sm:flex-row sm:items-center justify-between p-5 bg-card border ${cap.gap ? 'border-orange-200 bg-orange-50/30' : 'border-border'} rounded-xl hover:border-primary/30 transition-colors`}
                >
                  <div className="flex items-start gap-4 mb-3 sm:mb-0">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${cap.gap ? 'bg-orange-100 text-orange-600' : 'bg-primary/10 text-primary'}`}>
                      {cap.gap ? <AlertCircle className="w-5 h-5" /> : <Brain className="w-5 h-5" />}
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">{cap.skill}</h3>
                      <p className="text-sm text-muted-foreground flex items-center gap-2">
                        <span>{cap.headcount.toLocaleString()} individuals</span>
                        <span className="w-1 h-1 rounded-full bg-border"></span>
                        <span className="font-medium">{cap.proficiency} Proficiency</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto">
                    <div className="text-left sm:text-right">
                      <div className="text-sm font-semibold">{cap.importance} Importance</div>
                      <div className={`text-xs ${cap.gap ? 'text-orange-600 font-medium' : 'text-muted-foreground'}`}>
                        {cap.gap ? 'Capability Gap' : 'Healthy Coverage'}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )) : (
                <div className="p-8 text-center border border-dashed border-border rounded-xl text-muted-foreground">
                  No capabilities match your search.
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* SIDE PANEL */}
        <div className="space-y-6">
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="bg-card border border-border p-6 rounded-2xl relative overflow-hidden">
             <div className="absolute top-4 right-4 bg-blue-50 text-blue-700 text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider border border-blue-200">
              SIMULATED
            </div>
            <h3 className="font-bold mb-4 flex items-center gap-2 text-lg">
              <Target className="w-5 h-5 text-primary" />
              Talent Gap Insights
            </h3>
            
            <div className="space-y-5">
              {demoData.capabilities.filter(c => c.gap).map((gapItem, idx) => (
                <div key={idx} className="pb-4 border-b border-border last:border-0 last:pb-0">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-semibold text-orange-600">{gapItem.skill}</span>
                    <span className="text-xs font-medium bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">Critical</span>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {gapItem.gapReason}
                  </p>
                </div>
              ))}
              
              {demoData.capabilities.filter(c => c.gap).length === 0 && (
                <p className="text-sm text-muted-foreground">No critical capability gaps identified at this time.</p>
              )}
            </div>

            <button 
              onClick={() => navigate('/organisation-portal/radar')}
              className="mt-6 w-full py-2.5 bg-primary/5 hover:bg-primary/10 text-primary font-medium rounded-xl transition-colors border border-primary/10 flex items-center justify-center gap-2"
            >
              Open Talent Gap Radar <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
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
      <div className={`text-2xl font-bold ${alert ? 'text-orange-700' : ''}`}>{value}</div>
    </div>
  )
}
