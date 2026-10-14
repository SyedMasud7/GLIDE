import { motion, AnimatePresence } from "framer-motion"
import { Play, RotateCcw, TrendingUp, Save, X, Check } from "lucide-react"
import { useState, useEffect } from "react"
import { CursorGlow } from "../components/effects/CursorGlow"
import { DataParticles } from "../components/effects/DataParticles"
import { useAuth } from "../lib/useAuth"


import { loadSimulatorState, saveSimulatorState, type SimulatorState } from "../lib/data/simulator"
import { marketService } from "../lib/api/services/marketService"
import { formatPercent, formatScore } from "../lib/format"

type SimulatorResult = {
  targetCareer: string
  baselineReadiness: number
  projectedReadiness: number
  readinessImprovement: number
  skillGapReduction: number
  marketAlignment: { scenario: number; change: number }
  careerFit: { scenario: number; change: number }
  compensation: { available: boolean; currency: string; symbol: string; message: string }
  methodology: string
  limitations: string[]
}

export function CareerSimulator() {
  const { individualProfile, individualSession } = useAuth()
  const accountId = individualSession?.accountId || individualProfile?.name || "demo"
  const currentDomain = individualProfile?.careerDomain || "General"
  const defaultTarget = individualProfile?.targetCareer || "Undecided"
  
  const [isRunning, setIsRunning] = useState(false)
  const [simulationResult, setSimulationResult] = useState<null | SimulatorResult>(null)
  const [simulationError, setSimulationError] = useState<string | null>(null)
  
  const [simulatorState, setSimulatorState] = useState<SimulatorState>(() => 
    loadSimulatorState(accountId, currentDomain, defaultTarget)
  )
  const [newSkill, setNewSkill] = useState("")
  const [isSaved, setIsSaved] = useState(false)
  
  const domainCareers = defaultTarget && defaultTarget !== "Undecided"
    ? [{ id: 'target', title: defaultTarget }]
    : [];
  const domainSkills = individualProfile?.skills || ["React", "TypeScript", "Node.js", "System Design", "Leadership"];

  useEffect(() => {
    if (accountId) {
      saveSimulatorState(accountId, simulatorState)
    }
  }, [simulatorState, accountId])

  const handleAddSkill = () => {
    if (newSkill.trim() && !simulatorState.hypotheticalSkills.includes(newSkill.trim())) {
      setSimulatorState(prev => ({
        ...prev,
        hypotheticalSkills: [...prev.hypotheticalSkills, newSkill.trim()]
      }))
      setNewSkill("")
    }
  }

  const handleRemoveSkill = (skill: string) => {
    setSimulatorState(prev => ({
      ...prev,
      hypotheticalSkills: prev.hypotheticalSkills.filter(s => s !== skill)
    }))
  }

  const runSimulation = async () => {
    setIsRunning(true)
    setIsSaved(false)
    setSimulationError(null)
    try {
      const result = await marketService.runSimulator({
        targetCareer: simulatorState.targetCareer,
        hypotheticalSkills: simulatorState.hypotheticalSkills,
        horizonMonths: simulatorState.horizonMonths,
        location: individualProfile?.location || undefined,
      })
      setSimulationResult(result as SimulatorResult)
    } catch (reason) {
      setSimulationError(reason instanceof Error ? reason.message : "Simulation unavailable")
    } finally {
      setIsRunning(false)
    }
  }

  return (
    <div className="p-6 md:p-8 max-w-[1400px] mx-auto min-h-full relative z-0">
      
      {/* Background Depth */}
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-primary/5 blur-[120px] rounded-full pointer-events-none -z-10" />

      <header className="mb-10">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-2 text-primary font-mono text-xs tracking-widest font-semibold mb-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 w-max"
        >
          <TrendingUp className="w-3.5 h-3.5" /> PREDICTIVE ENGINE
        </motion.div>
        <motion.h1 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-3xl md:text-4xl font-bold tracking-tight mb-2"
        >
          Career Simulator
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-muted-foreground max-w-xl text-sm"
        >
          Inject hypothetical skills or experience into your profile and simulate the probabilistic outcome on your career trajectory and market value.
        </motion.p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        
        {/* Left Side: Parameters */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-5 flex flex-col gap-6"
        >
          <div className="level-3 rounded-2xl p-6 relative overflow-hidden border border-border">
            <h2 className="text-sm font-bold tracking-widest text-muted-foreground mb-6 uppercase flex items-center gap-2">
               Hypothesis Parameters
            </h2>
            
            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-xs font-semibold text-foreground/80">Add Hypothetical Skill</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddSkill()}
                    placeholder={`e.g. ${domainSkills[4] || "Leadership"}`} 
                    className="flex-1 bg-background border border-border rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-primary/50" 
                  />
                  <button 
                    onClick={handleAddSkill}
                    className="px-4 py-2 bg-muted text-foreground border border-border rounded-xl text-sm font-medium hover:bg-muted/80"
                  >
                    +
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <AnimatePresence>
                    {simulatorState.hypotheticalSkills.map(skill => (
                      <motion.span 
                        key={skill}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className="px-3 py-1 bg-primary/10 text-primary text-xs font-medium rounded-full border border-primary/20 flex items-center gap-1"
                      >
                        {skill} 
                        <button onClick={() => handleRemoveSkill(skill)} className="hover:text-primary/70"><X className="w-3 h-3" /></button>
                      </motion.span>
                    ))}
                    {simulatorState.hypotheticalSkills.length === 0 && (
                      <span className="text-xs text-muted-foreground/60 italic">No hypothetical skills added yet.</span>
                    )}
                  </AnimatePresence>
                </div>
              </div>
              
              <div className="space-y-3">
                <label className="text-xs font-semibold text-foreground/80">Target Role</label>
                <select 
                  value={simulatorState.targetCareer}
                  onChange={(e) => setSimulatorState(prev => ({ ...prev, targetCareer: e.target.value }))}
                  className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/50 appearance-none"
                >
                  {domainCareers.map(c => <option key={c.id} value={c.title}>{c.title}</option>)}
                </select>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-semibold text-foreground/80">Time Horizon</label>
                <input 
                  type="range" 
                  className="w-full accent-primary" 
                  min="1" max="12" 
                  value={simulatorState.horizonMonths}
                  onChange={(e) => setSimulatorState(prev => ({ ...prev, horizonMonths: parseInt(e.target.value) }))}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>1 Month</span>
                  <span>6 Months</span>
                  <span>1 Year</span>
                </div>
              </div>
            </div>

            <button 
              onClick={runSimulation}
              disabled={isRunning}
              className={`w-full mt-8 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${
                isRunning 
                  ? 'bg-muted text-muted-foreground cursor-not-allowed' 
                  : 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_0_20px_rgba(59,130,246,0.3)]'
              }`}
            >
              {isRunning ? (
                <>
                  <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground animate-spin" />
                  Simulating Market Impact...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" /> Run Simulation
                </>
              )}
            </button>
          </div>
        </motion.div>
        
        {/* Right Side: Simulation Results */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-7"
        >
          <div className="level-3 rounded-[2rem] p-8 h-full min-h-[500px] flex flex-col relative overflow-hidden border border-border">
            <CursorGlow />
            <DataParticles count={isRunning ? 30 : 10} />
            
            <h2 className="text-sm font-bold tracking-widest text-muted-foreground mb-8 uppercase flex items-center gap-2 relative z-10">
               Projection Engine
            </h2>

            {!simulationResult && !isRunning && (
              <div className="flex-1 flex flex-col items-center justify-center text-center relative z-10 opacity-50">
                <div className="w-20 h-20 bg-muted rounded-2xl flex items-center justify-center mb-6 border border-border">
                  <Play className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-bold mb-2">Ready to Simulate</h3>
                <p className="text-sm text-muted-foreground max-w-sm">
                  Adjust your hypothetical skills and target horizon, then run the simulation to see projected outcomes.
                </p>
              </div>
            )}

            {isRunning && (
              <div className="flex-1 flex flex-col items-center justify-center relative z-10">
                <div className="w-24 h-24 relative mb-6">
                  <div className="absolute inset-0 border-4 border-primary/20 rounded-full" />
                  <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                  <div className="absolute inset-0 flex items-center justify-center text-primary font-mono font-bold text-xs">
                    CALC
                  </div>
                </div>
                <h3 className="text-xl font-bold animate-pulse">Running deterministic scenario...</h3>
              </div>
            )}

            {simulationResult && !isRunning && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex-1 flex flex-col relative z-10"
              >
                <div className="flex items-center justify-between mb-8 pb-8 border-b border-border">
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 text-[10px] font-bold tracking-widest uppercase mb-3 border border-amber-500/20">
                      <TrendingUp className="w-3 h-3" /> Simulation / Estimate
                    </div>
                    <h3 className="text-3xl font-bold text-foreground mb-2">Scenario: <span className="text-primary">{simulationResult.targetCareer}</span></h3>
                    <p className="text-muted-foreground">Baseline readiness {formatPercent(simulationResult.baselineReadiness)} → {formatPercent(simulationResult.projectedReadiness)} with the selected hypothetical skills.</p>
                  </div>
                  <div className="w-24 h-24 rounded-full bg-primary/10 border-4 border-primary flex items-center justify-center shrink-0">
                    <span className="text-2xl font-bold font-mono text-primary">{formatPercent(simulationResult.projectedReadiness)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="p-5 bg-card border border-border rounded-2xl">
                    <div className="text-xs font-bold tracking-widest text-muted-foreground uppercase mb-2">Readiness Change</div>
                    <div className="text-3xl font-black text-emerald-500">+{formatPercent(simulationResult.readinessImprovement)}</div>
                  </div>
                  <div className="p-5 bg-card border border-border rounded-2xl">
                    <div className="text-xs font-bold tracking-widest text-muted-foreground uppercase mb-2">Gap Reduction</div>
                    <div className="text-3xl font-black text-foreground">{simulationResult.skillGapReduction}</div>
                  </div>
                </div>

                <div className="space-y-3 mb-8 text-sm text-muted-foreground">
                  <p>Career fit: <span className="text-foreground font-semibold">{formatPercent(simulationResult.careerFit.scenario)}</span> ({simulationResult.careerFit.change >= 0 ? "+" : ""}{formatScore(simulationResult.careerFit.change)} points)</p>
                  <p>Market alignment proxy: <span className="text-foreground font-semibold">{formatPercent(simulationResult.marketAlignment.scenario)}</span> ({simulationResult.marketAlignment.change >= 0 ? "+" : ""}{formatScore(simulationResult.marketAlignment.change)} points)</p>
                  <p>{simulationResult.compensation.message} {simulationResult.compensation.currency === "INR" ? "Currency context: INR (₹)." : ""}</p>
                  <p className="text-xs">{simulationResult.methodology}</p>
                </div>

                <div className="mt-auto flex gap-4">
                  <button 
                    onClick={() => setIsSaved(true)}
                    className="flex-1 py-3 bg-foreground text-background rounded-xl font-bold hover:bg-foreground/90 transition-colors flex items-center justify-center gap-2"
                  >
                    {isSaved ? <><Check className="w-4 h-4" /> Goal Saved</> : <><Save className="w-4 h-4" /> Save as Goal</>}
                  </button>
                  <button 
                    onClick={() => { setSimulationResult(null); setIsSaved(false); }}
                    className="px-6 py-3 bg-muted text-foreground rounded-xl font-bold hover:bg-muted/80 transition-colors flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" /> Reset
                  </button>
                </div>
              </motion.div>
            )}

            {simulationError && !isRunning && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 relative z-10">{simulationError}</div>
            )}
            
          </div>
        </motion.div>
      </div>
    </div>
  )
}
