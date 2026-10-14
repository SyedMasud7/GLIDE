import { useState, useMemo, useEffect } from "react"
import { motion } from "framer-motion"
import { Zap, ArrowUpRight, TrendingUp, Info, Briefcase, ChevronRight, Activity, TrendingDown, Minus } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../../lib/useAuth"
import type { OrganisationProfile } from "../../lib/auth"
import { organisationService } from "../../lib/api/services/organisationService"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend } from 'recharts'

type TrendDirection = 'up' | 'down' | 'stable'

interface SkillSignal {
  id: string
  skill: string
  category: string
  trend: TrendDirection
  growth: number // Percentage growth over next 2 years
  confidence: number // 0-100%
  relatedRoles: string[]
  reason: string
  recommendedAction: string
  historicalData: { quarter: string, index: number }[] // For the chart
}

export function FutureSkillSignals() {
  const { profile } = useAuth()
  const orgProfile = profile as OrganisationProfile | null
  const navigate = useNavigate()

  const [selectedCategory, setSelectedCategory] = useState<string>("All")
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null)
  const [remoteData, setRemoteData] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => { organisationService.getFutureSkills().then(setRemoteData).catch((reason) => setError(reason instanceof Error ? reason.message : 'Future skill signals unavailable')) }, [])

  // Deterministic demo data generation based on industry
  const fallbackSignals = useMemo<SkillSignal[]>(() => {
    if (!orgProfile) return []
    const isTech = orgProfile.industry === "Technology"
    const isHealthcare = orgProfile.industry === "Healthcare"
    const isFinance = orgProfile.industry === "Finance"

    const baseSignals: SkillSignal[] = isTech ? [
      {
        id: "s1", skill: "Agentic AI Frameworks", category: "Artificial Intelligence", trend: "up", growth: 312, confidence: 92,
        relatedRoles: ["AI Engineer", "Machine Learning Architect", "Product Manager"],
        reason: "Shift from generative text to autonomous action-oriented AI agents is accelerating across enterprise software.",
        recommendedAction: "Establish an internal Tiger Team to pilot Agentic AI in internal tooling before Q3.",
        historicalData: [
          { quarter: 'Q1', index: 100 }, { quarter: 'Q2', index: 125 }, { quarter: 'Q3', index: 180 }, { quarter: 'Q4', index: 240 }, { quarter: 'Q5 (Proj)', index: 320 }, { quarter: 'Q6 (Proj)', index: 412 }
        ]
      },
      {
        id: "s2", skill: "WebAssembly (Wasm)", category: "Infrastructure", trend: "up", growth: 145, confidence: 85,
        relatedRoles: ["Systems Engineer", "Frontend Architect", "Backend Engineer"],
        reason: "Increasing demand for high-performance, language-agnostic execution environments in the browser and edge.",
        recommendedAction: "Include Wasm in next year's technical learning roadmap for Senior Frontend Engineers.",
        historicalData: [
           { quarter: 'Q1', index: 100 }, { quarter: 'Q2', index: 110 }, { quarter: 'Q3', index: 130 }, { quarter: 'Q4', index: 155 }, { quarter: 'Q5 (Proj)', index: 190 }, { quarter: 'Q6 (Proj)', index: 245 }
        ]
      },
      {
        id: "s3", skill: "Quantum Cryptography", category: "Security", trend: "up", growth: 85, confidence: 60,
        relatedRoles: ["Security Engineer", "Cryptographer"],
        reason: "Early defensive preparation against future quantum computing capabilities breaking current encryption.",
        recommendedAction: "Monitor developments; not an immediate hiring need but requires awareness at the Architect level.",
        historicalData: [
           { quarter: 'Q1', index: 100 }, { quarter: 'Q2', index: 105 }, { quarter: 'Q3', index: 112 }, { quarter: 'Q4', index: 125 }, { quarter: 'Q5 (Proj)', index: 150 }, { quarter: 'Q6 (Proj)', index: 185 }
        ]
      },
      {
        id: "s4", skill: "Legacy Frontend Frameworks", category: "Web Development", trend: "down", growth: -40, confidence: 95,
        relatedRoles: ["Frontend Developer"],
        reason: "Consolidation around React/Next.js and modern web standards is reducing demand for older MVC frameworks.",
        recommendedAction: "Transition maintenance teams to modern stacks; halt external hiring for legacy skills.",
        historicalData: [
           { quarter: 'Q1', index: 100 }, { quarter: 'Q2', index: 90 }, { quarter: 'Q3', index: 82 }, { quarter: 'Q4', index: 75 }, { quarter: 'Q5 (Proj)', index: 65 }, { quarter: 'Q6 (Proj)', index: 60 }
        ]
      }
    ] : isHealthcare ? [
      {
        id: "h1", skill: "Telehealth Protocols", category: "Digital Health", trend: "up", growth: 150, confidence: 88,
        relatedRoles: ["Clinical Systems Analyst", "Care Coordinator"],
        reason: "Permanent shift in care delivery models requires deep understanding of remote patient monitoring standards.",
        recommendedAction: "Upskill existing care coordinators on new telehealth compliance frameworks.",
        historicalData: [
          { quarter: 'Q1', index: 100 }, { quarter: 'Q2', index: 115 }, { quarter: 'Q3', index: 140 }, { quarter: 'Q4', index: 175 }, { quarter: 'Q5 (Proj)', index: 210 }, { quarter: 'Q6 (Proj)', index: 250 }
        ]
      },
      {
        id: "h2", skill: "Health Data Interoperability (FHIR)", category: "Health Informatics", trend: "up", growth: 220, confidence: 94,
        relatedRoles: ["Data Architect", "Health Informatician", "Integration Specialist"],
        reason: "Regulatory mandates and ecosystem fragmentation are driving massive demand for FHIR standards expertise.",
        recommendedAction: "Prioritize FHIR certification for all incoming Data Architects.",
        historicalData: [
          { quarter: 'Q1', index: 100 }, { quarter: 'Q2', index: 130 }, { quarter: 'Q3', index: 170 }, { quarter: 'Q4', index: 220 }, { quarter: 'Q5 (Proj)', index: 280 }, { quarter: 'Q6 (Proj)', index: 320 }
        ]
      }
    ] : isFinance ? [
      {
        id: "f1", skill: "DeFi Regulatory Compliance", category: "Risk & Compliance", trend: "up", growth: 180, confidence: 82,
        relatedRoles: ["Compliance Officer", "Blockchain Analyst", "Risk Manager"],
        reason: "Increasing institutional interaction with decentralized finance requires specialized regulatory knowledge.",
        recommendedAction: "Build a specialized micro-team focused purely on bridging traditional compliance with on-chain realities.",
        historicalData: [
          { quarter: 'Q1', index: 100 }, { quarter: 'Q2', index: 120 }, { quarter: 'Q3', index: 150 }, { quarter: 'Q4', index: 190 }, { quarter: 'Q5 (Proj)', index: 240 }, { quarter: 'Q6 (Proj)', index: 280 }
        ]
      },
      {
        id: "f2", skill: "Algorithmic Audit", category: "Quantitative Analytics", trend: "up", growth: 130, confidence: 89,
        relatedRoles: ["Quantitative Analyst", "Model Risk Validator"],
        reason: "Scrutiny on AI-driven trading models and credit decisioning is forcing rigorous algorithmic auditing.",
        recommendedAction: "Integrate algorithmic fairness and transparency training for the entire Quant org.",
        historicalData: [
          { quarter: 'Q1', index: 100 }, { quarter: 'Q2', index: 115 }, { quarter: 'Q3', index: 135 }, { quarter: 'Q4', index: 160 }, { quarter: 'Q5 (Proj)', index: 195 }, { quarter: 'Q6 (Proj)', index: 230 }
        ]
      }
    ] : [
      {
        id: "g1", skill: "GenAI Workflow Integration", category: "Operations", trend: "up", growth: 190, confidence: 91,
        relatedRoles: ["Operations Manager", "Process Architect", "Business Analyst"],
        reason: "Broad industry adoption of AI requires professionals who can redesign legacy workflows around LLM capabilities.",
        recommendedAction: "Launch an internal 'AI Champions' program to democratize workflow automation.",
        historicalData: [
          { quarter: 'Q1', index: 100 }, { quarter: 'Q2', index: 125 }, { quarter: 'Q3', index: 160 }, { quarter: 'Q4', index: 200 }, { quarter: 'Q5 (Proj)', index: 250 }, { quarter: 'Q6 (Proj)', index: 290 }
        ]
      },
      {
        id: "g2", skill: "Data Privacy Operations", category: "Compliance", trend: "stable", growth: 15, confidence: 85,
        relatedRoles: ["Privacy Analyst", "Data Steward"],
        reason: "Consistent regulatory baseline; while important, massive growth phases have plateaued into standard operations.",
        recommendedAction: "Maintain current hiring velocity; focus on internal retention.",
        historicalData: [
          { quarter: 'Q1', index: 100 }, { quarter: 'Q2', index: 102 }, { quarter: 'Q3', index: 105 }, { quarter: 'Q4', index: 108 }, { quarter: 'Q5 (Proj)', index: 112 }, { quarter: 'Q6 (Proj)', index: 115 }
        ]
      }
    ]

    return baseSignals;
  }, [orgProfile])
  const signals = useMemo<SkillSignal[]>(() => remoteData ? (remoteData.signals || []).map((item: any) => ({ id: item.skillId, skill: item.skill, category: item.domain, trend: item.trend === 'up' ? 'up' : item.trend === 'down' ? 'down' : 'stable', growth: item.confidence ? Math.round(item.confidence * 100) : 0, confidence: item.confidence ? Math.round(item.confidence * 100) : 0, relatedRoles: item.relatedRoles || [], reason: item.rationale, recommendedAction: 'Use this reference signal in workforce planning.', historicalData: [] })) : [], [remoteData])
  void fallbackSignals

  const categories = useMemo(() => {
    const cats = new Set(signals.map(s => s.category))
    return ["All", ...Array.from(cats)]
  }, [signals])

  const filteredSignals = useMemo(() => {
    let filtered = signals
    if (selectedCategory !== "All") {
      filtered = filtered.filter(s => s.category === selectedCategory)
    }
    // Sort by growth descending
    return filtered.sort((a, b) => b.growth - a.growth)
  }, [signals, selectedCategory])

  const selectedSkill = useMemo(() => {
    return signals.find(s => s.id === selectedSkillId) || (filteredSignals.length > 0 ? filteredSignals[0] : null)
  }, [signals, selectedSkillId, filteredSignals])

  // Aggregate chart data for the top 3 growing skills to show on the main chart
  const chartData = useMemo(() => {
    if (signals.length === 0) return []
    const topSkills = [...signals].sort((a, b) => b.growth - a.growth).slice(0, 3)
    
    // Assume all have same quarters
    const quarters = topSkills[0].historicalData.map(hd => hd.quarter)
    
    return quarters.map(q => {
      const dataPoint: any = { quarter: q }
      topSkills.forEach(skill => {
        const matchingData = skill.historicalData.find(hd => hd.quarter === q)
        if (matchingData) {
          dataPoint[skill.skill] = matchingData.index
        }
      })
      return dataPoint
    })
  }, [signals])

  if (!orgProfile || !remoteData) {
    return (
      <div className="p-8 max-w-7xl mx-auto w-full flex justify-center items-center h-64">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-muted-foreground">{error || 'Initializing Predictive Engine...'}</p>
        </div>
      </div>
    )
  }

  const colors = ["#8b5cf6", "#3b82f6", "#10b981", "#f59e0b", "#ef4444"]

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
      <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-sm font-medium text-purple-600 uppercase tracking-wider flex items-center gap-1">
              <Zap className="w-4 h-4" /> Predictive Intelligence
            </span>
            <span className="bg-blue-50 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded-sm uppercase tracking-wider border border-blue-200">
              SIMULATION / ESTIMATE
            </span>
          </div>
          <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-3xl md:text-4xl font-bold tracking-tight">
            Future Skill Signals
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-muted-foreground mt-2 max-w-2xl text-lg">
            Early warning detection for emerging technologies and skill requirements relevant to {orgProfile.industry} in {orgProfile.location}.
          </motion.p>
        </div>
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className="flex gap-3">
           <button 
             onClick={() => navigate('/organisation-portal/demand')}
             className="bg-background text-foreground border border-border px-5 py-2.5 rounded-xl font-medium hover:bg-muted transition-colors shadow-sm flex items-center gap-2"
           >
             Role Demand <ArrowUpRight className="w-4 h-4" />
           </button>
        </motion.div>
      </header>

      {/* TOP TREND CHART */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-card border border-border p-6 rounded-2xl relative mb-8">
        <div className="absolute top-4 right-4 bg-blue-50 text-blue-700 text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider border border-blue-200">
            ESTIMATED TRAJECTORY
        </div>
        <div className="mb-6">
          <h3 className="font-bold text-lg mb-1 flex items-center gap-2">
            <Activity className="w-5 h-5 text-primary" /> Top Emerging Skill Trajectories
          </h3>
          <p className="text-sm text-muted-foreground">Projected growth index over the next 24 months based on market signals.</p>
        </div>

        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
              <XAxis dataKey="quarter" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
              <RechartsTooltip 
                contentStyle={{ borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              />
              <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
              
              {signals.slice(0, 3).map((skill, index) => (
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
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }} className="lg:col-span-1 flex flex-col gap-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-lg">Detected Signals</h3>
            <select 
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-sm px-3 py-1.5 border border-border bg-background rounded-lg hover:bg-muted transition-colors focus:outline-none"
            >
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-3">
            {filteredSignals.map(signal => (
              <button
                key={signal.id}
                onClick={() => setSelectedSkillId(signal.id)}
                className={`text-left p-4 rounded-xl border transition-all relative overflow-hidden ${
                  selectedSkill?.id === signal.id 
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/20' 
                    : 'border-border bg-card hover:border-primary/30 hover:bg-muted/50'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-semibold">{signal.skill}</h4>
                  <div className={`flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${
                    signal.trend === 'up' ? 'bg-green-100 text-green-700' :
                    signal.trend === 'down' ? 'bg-red-100 text-red-700' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {signal.trend === 'up' ? <TrendingUp className="w-3 h-3" /> :
                     signal.trend === 'down' ? <TrendingDown className="w-3 h-3" /> :
                     <Minus className="w-3 h-3" />}
                    {signal.growth > 0 ? '+' : ''}{signal.growth}%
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
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }} className="lg:col-span-2">
          {selectedSkill ? (
            <div className="bg-card border border-border p-6 md:p-8 rounded-2xl relative h-full flex flex-col">
              <div className="absolute top-4 right-4 bg-blue-50 text-blue-700 text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider border border-blue-200">
                  SIMULATION
              </div>
              
              <div className="mb-6 pb-6 border-b border-border">
                <div className="flex items-center gap-2 text-sm text-primary font-medium mb-2 uppercase tracking-wide">
                  {selectedSkill.category}
                </div>
                <h2 className="text-2xl md:text-3xl font-bold mb-4">{selectedSkill.skill}</h2>
                <div className="flex flex-wrap gap-4">
                  <div className="flex flex-col">
                    <span className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Growth Index</span>
                    <span className={`text-lg font-bold flex items-center gap-1 ${
                      selectedSkill.trend === 'up' ? 'text-green-600' :
                      selectedSkill.trend === 'down' ? 'text-red-600' :
                      'text-slate-600'
                    }`}>
                      {selectedSkill.trend === 'up' ? <TrendingUp className="w-5 h-5" /> :
                       selectedSkill.trend === 'down' ? <TrendingDown className="w-5 h-5" /> :
                       <Minus className="w-5 h-5" />}
                      {selectedSkill.growth > 0 ? '+' : ''}{selectedSkill.growth}%
                    </span>
                  </div>
                  <div className="w-px h-10 bg-border hidden sm:block"></div>
                  <div className="flex flex-col">
                    <span className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Signal Confidence</span>
                    <span className="text-lg font-bold">{selectedSkill.confidence}%</span>
                  </div>
                  <div className="w-px h-10 bg-border hidden sm:block"></div>
                  <div className="flex flex-col">
                    <span className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Trend Direction</span>
                    <span className="text-lg font-bold capitalize">{selectedSkill.trend}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-6 flex-1">
                <section>
                  <h3 className="font-bold flex items-center gap-2 mb-2 text-lg">
                    <Info className="w-5 h-5 text-primary" /> Why it matters
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {selectedSkill.reason}
                  </p>
                </section>

                <section>
                  <h3 className="font-bold flex items-center gap-2 mb-3 text-lg">
                    <Briefcase className="w-5 h-5 text-primary" /> Related Roles
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedSkill.relatedRoles.map(role => (
                      <span key={role} className="bg-muted text-foreground px-3 py-1.5 rounded-full text-sm font-medium border border-border">
                        {role}
                      </span>
                    ))}
                  </div>
                </section>

                <section className="bg-primary/5 border border-primary/20 rounded-xl p-5">
                  <h3 className="font-bold flex items-center gap-2 mb-2 text-primary">
                    <Zap className="w-5 h-5" /> Recommended Action
                  </h3>
                  <p className="text-foreground font-medium">
                    {selectedSkill.recommendedAction}
                  </p>
                </section>
              </div>

              <div className="mt-8 pt-6 border-t border-border flex flex-col sm:flex-row gap-3">
                <button 
                  onClick={() => navigate('/organisation-portal/talent')}
                  className="flex-1 py-3 bg-primary text-primary-foreground font-medium rounded-xl transition-transform hover:scale-[1.02] flex items-center justify-center gap-2 shadow-sm"
                >
                  Analyze Current Talent <ChevronRight className="w-4 h-4" />
                </button>
              </div>

            </div>
          ) : (
            <div className="bg-card border border-border p-8 rounded-2xl h-full flex items-center justify-center text-center">
              <div className="max-w-xs">
                <Activity className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-bold mb-2">No Signal Selected</h3>
                <p className="text-muted-foreground text-sm">Select an emerging skill signal from the list to view detailed analysis and recommendations.</p>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
