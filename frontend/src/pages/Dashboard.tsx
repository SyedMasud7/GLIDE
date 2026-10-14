import { motion } from "framer-motion"
import { useEffect, useState } from "react"
import { Activity, Zap, TrendingUp, Target, Crosshair, ArrowRight, AlertCircle, BarChart2, LineChart, Briefcase } from "lucide-react"
import { DataParticles } from "../components/effects/DataParticles"
import { useAuth } from "../lib/useAuth"
import type { UserProfile } from "../lib/auth"

import { Link } from "react-router-dom"
import { ProgressRow, CareerMatchCard, SkillGapRow, InsightCard, MarketTrendRow } from "../features/profile/components/DashboardWidgets"
import { marketService } from "../lib/api/services/marketService"
import { careerService } from "../lib/api/services/careerService"
import { ChooseTargetCareer } from "../components/ChooseTargetCareer"

export function Dashboard() {
  const { profile } = useAuth()
  const userProfile = profile as UserProfile
  const targetRole = userProfile.targetCareer || ""
  const [careerMatches, setCareerMatches] = useState<any[]>([])
  const [readiness, setReadiness] = useState<any>(null)
  const [skillGaps, setSkillGaps] = useState<any[]>([])
  const [nextBestMoves, setNextBestMoves] = useState<any[]>([])
  const [careerError, setCareerError] = useState<string | null>(null)
  const [careerLoading, setCareerLoading] = useState(true)
  const [marketSignals, setMarketSignals] = useState<Awaited<ReturnType<typeof marketService.getMarketIntelligence>> | null>(null)
  const [forecast, setForecast] = useState<any>(null)
  const [marketError, setMarketError] = useState<string | null>(null)
  useEffect(() => {
    if (!userProfile.targetCareer || !userProfile.location) {
      return
    }
    const query = { city: userProfile.location, career: userProfile.targetCareer, domain: userProfile.careerDomain }
    Promise.all([marketService.getMarketIntelligence(query), marketService.getForecast(query)])
      .then(([pulse, forecastData]) => { setMarketSignals(pulse); setForecast(forecastData) })
      .catch((error) => setMarketError(error instanceof Error ? error.message : "Market data unavailable"))
  }, [userProfile.location, userProfile.targetCareer, userProfile.careerDomain])

  useEffect(() => {
    if (!userProfile.targetCareer) {
      return
    }
    let cancelled = false
    const context = { targetCareer: userProfile.targetCareer, careerDomain: userProfile.careerDomain, skills: userProfile.skills || [] }
    Promise.all([
      careerService.getCareerRecommendations(context),
      careerService.getCareerReadiness(context),
      careerService.getSkillGaps(context),
      careerService.getNextBestMoves(context),
    ]).then(([matches, readinessData, gaps, moves]) => {
      if (cancelled) return
      setCareerError(null)
      setCareerMatches(matches)
      setReadiness(readinessData)
      setSkillGaps(gaps)
      setNextBestMoves(moves)
    }).catch((reason) => {
      if (!cancelled) setCareerError(reason instanceof Error ? reason.message : "Career intelligence unavailable")
    }).finally(() => { if (!cancelled) setCareerLoading(false) })
    return () => { cancelled = true }
  }, [userProfile.targetCareer, userProfile.careerDomain, userProfile.skills])

  if (!userProfile.targetCareer) return <ChooseTargetCareer message="Set one target career to unlock the authenticated intelligence center." />

  const forecastPoints = forecast?.forecasts?.[0]?.forecast || []
  const currentMonth = new Date()
  const currentMonthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1)
  const isForecastPointInFuture = (periodStart: string) => new Date(`${periodStart}T00:00:00`) >= currentMonthStart
  const forecastWindowIsHistorical = forecastPoints.length > 0 && forecastPoints.every((point: any) => !isForecastPointInFuture(point.periodStart))
  const forecastWindowLabel = forecastWindowIsHistorical ? "Historical forecast window" : "Forecast window"

  // Profile Completeness Logic
  const hasResume = userProfile.resumeProcessed
  const hasTarget = !!userProfile.targetCareer
  const hasProjects = userProfile.projects && userProfile.projects.length > 0

  let completeness = 30
  if (hasResume) completeness += 30
  if (hasTarget) completeness += 20
  if (hasProjects) completeness += 20

  const isIncomplete = completeness < 100

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto min-h-full relative z-0">

      {/* Soft atmospheric glow at top */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-primary/5 blur-[100px] pointer-events-none -z-10" />

      <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 text-primary font-mono text-xs font-medium mb-3 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 w-max"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            SYSTEM ACTIVE
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-4xl font-bold tracking-tight"
          >
            Intelligence Center
          </motion.h1>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex items-center gap-3 text-sm"
        >
          <span className="text-muted-foreground uppercase text-xs font-semibold">Target Role</span>
          <div className="px-4 py-1.5 level-2 rounded-full font-medium flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" /> {targetRole}
          </div>
        </motion.div>
      </header>

      {isIncomplete && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 level-3 rounded-2xl p-6 border-amber-500/30 bg-amber-500/5 flex flex-col md:flex-row items-center justify-between gap-6"
        >
          <div className="flex items-start gap-4">
            <div className="p-3 bg-amber-500/10 rounded-xl text-amber-500">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Your profile is {completeness}% complete.</h3>
              <p className="text-muted-foreground text-sm mt-1">
                {!hasResume ? "Upload a resume " : !hasTarget ? "Set a target career " : "Add projects "}
                to unlock deeper career intelligence and accurate predictions.
              </p>
            </div>
          </div>
          <Link to="/onboarding" className="shrink-0 px-6 py-3 bg-foreground text-background rounded-xl font-medium hover:bg-foreground/90 transition-colors">
            Complete Profile
          </Link>
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">

        {/* ROW 1: Readiness (8 cols) & Next Best Move (4 cols) */}

        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3, duration: 0.6, type: "spring" }}
          className="lg:col-span-8 level-3 rounded-3xl p-8 relative overflow-hidden min-h-[450px] flex flex-col justify-between group"
        >
          <DataParticles count={10} />

          <div className="relative z-10 flex flex-col md:flex-row items-center justify-around gap-12 h-full">

            <div className="flex-1 max-w-lg">
              <h2 className="text-3xl font-bold tracking-tight mb-4">Career Readiness</h2>
              <p className="text-muted-foreground leading-relaxed mb-8">
                Based on your current profile evidence and career requirements, your readiness is calculated by the GLIDE backend.
              </p>

              <div className="space-y-6">
                {(readiness?.metrics || []).slice(0, 4).map((metric: any, index: number) => <ProgressRow key={metric.label} label={metric.label} value={metric.score ?? 0} delay={0.8 + (index * 0.1)} tooltip="Calculated from your profile evidence." />)}
                {careerLoading && <p className="text-sm text-muted-foreground">Loading readiness dimensions…</p>}
              </div>
            </div>

            {/* Clean Radial Score */}
            <div className="relative w-[300px] h-[300px] shrink-0 flex items-center justify-center group-hover:scale-105 transition-transform duration-700 ease-out">
              <svg className="w-full h-full -rotate-90 transform absolute inset-0" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="42" fill="none" stroke="var(--border)" strokeWidth="2" />
                <motion.circle
                  cx="50" cy="50" r="42"
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray="264"
                  initial={{ strokeDashoffset: 264 }}
                  animate={{ strokeDashoffset: 264 - (264 * Math.max(0, Math.min(100, readiness?.overallScore ?? 0)) / 100) }}
                  transition={{ duration: 2, delay: 0.5, ease: "easeOut" }}
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <motion.div
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 1, type: "spring" }}
                >
                  <span className="text-7xl font-bold tracking-tighter">{Math.round(readiness?.overallScore ?? 0)}</span>
                  <span className="text-2xl text-muted-foreground">%</span>
                </motion.div>
                <span className="text-sm font-medium text-muted-foreground mt-2 tracking-wide uppercase">Score</span>
              </div>

              <Crosshair className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] text-border pointer-events-none opacity-50" strokeWidth={0.5} />
            </div>

          </div>
        </motion.div>

        {/* NEXT BEST MOVE */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4, duration: 0.6, type: "spring" }}
          className="lg:col-span-4 rounded-3xl p-8 relative overflow-hidden bg-primary text-primary-foreground flex flex-col justify-between shadow-[0_0_40px_-15px_var(--primary)]"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 blur-[50px] rounded-full pointer-events-none -translate-y-1/2 translate-x-1/3" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-xs font-bold uppercase tracking-wider mb-6">
              <Activity className="w-3.5 h-3.5" /> Next Best Move
            </div>

            <h3 className="text-2xl font-bold mb-3 leading-tight">{nextBestMoves[0]?.title || 'No next-best move yet'}</h3>
            <p className="text-primary-foreground/80 text-sm leading-relaxed mb-6">
              {nextBestMoves[0]?.reason || 'Complete your profile evidence to receive a prioritized next-best move.'}
            </p>

            <div className="space-y-3 mb-8">
               <div className="flex items-center justify-between text-sm bg-black/10 px-4 py-2.5 rounded-xl">
                 <span className="text-primary-foreground/80">Skill Gap Addressed</span>
                 <span className="font-bold">{nextBestMoves[0]?.gapOrOpportunity || nextBestMoves[0]?.title || '—'}</span>
               </div>
               <div className="flex items-center justify-between text-sm bg-black/10 px-4 py-2.5 rounded-xl">
                 <span className="text-primary-foreground/80">Market Relevance</span>
                 <span className="font-bold flex items-center gap-1"><TrendingUp className="w-3 h-3" /> {nextBestMoves[0]?.impact || '—'}</span>
               </div>
            </div>
          </div>

          <button className="relative z-10 w-full py-4 bg-background text-foreground rounded-xl font-bold hover:bg-background/90 transition-transform active:scale-95 flex items-center justify-center gap-2">
            Take Action <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>

        {/* ROW 2: Career Matches (6) & Skill Intelligence (6) */}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="lg:col-span-6 level-3 rounded-2xl p-6 relative overflow-hidden flex flex-col"
        >
          <div className="flex justify-between items-start mb-6 border-b border-border pb-4">
            <div>
              <h3 className="text-lg font-bold flex items-center gap-2"><Briefcase className="w-4 h-4 text-primary" /> Career Matches</h3>
              <p className="text-sm text-muted-foreground mt-1">Roles mathematically aligned with your profile</p>
            </div>
          </div>
          <div className="flex-1 space-y-4">
            {careerError && <p className="text-sm text-red-600">{careerError}</p>}
            {!careerError && careerMatches.length > 0 ? (
              careerMatches.slice(0, 2).map((c) => (
                <CareerMatchCard
                  key={c.id}
                  title={c.title || c.role}
                  match={c.matchScore ?? 0}
                  skills={c.matchedSkills || []}
                  gap={c.missingSkills?.[0] || 'No critical gap reported'}
                />
              ))
            ) : (
              <div className="py-12 text-center text-muted-foreground bg-card/40 rounded-2xl border border-dashed border-border">
                <p>No career pathways match your current profile.</p>
                <p className="text-sm mt-1">Try updating your skills or domain interests.</p>
              </div>
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="lg:col-span-6 level-3 rounded-2xl p-6 relative overflow-hidden flex flex-col"
        >
          <div className="flex justify-between items-start mb-6 border-b border-border pb-4">
            <div>
              <h3 className="text-lg font-bold flex items-center gap-2"><BarChart2 className="w-4 h-4 text-primary" /> Skill Intelligence</h3>
              <p className="text-sm text-muted-foreground mt-1">Current proficiency vs Market requirement</p>
            </div>
          </div>
          <div className="flex-1 space-y-5">
             {skillGaps.slice(0, 4).map((gap: any) => <SkillGapRow key={gap.skill} skill={gap.skill} current={gap.currentLevel ?? 0} required={gap.requiredLevel ?? 0} priority={gap.importance || 'Medium'} />)}
             {!careerLoading && !skillGaps.length && <p className="text-sm text-muted-foreground">No skill gaps returned for this profile.</p>}
          </div>
        </motion.div>

        {/* ROW 3: Market Pulse (4) & Forecast (4) & Insight Stream (4) */}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="lg:col-span-4 level-3 rounded-2xl p-6 relative flex flex-col justify-between"
        >
          <div className="flex justify-between items-start mb-6">
            <div>
              <h3 className="text-lg font-bold flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-500" /> Market Pulse
              </h3>
              <div className="flex items-center gap-2 mt-1">
                <p className="text-sm text-muted-foreground">{marketSignals?.locationLabel || marketSignals?.location || profile?.location || "Location not configured"}</p>
                <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-sm">{marketSignals?.providerStatus === "verified_live" ? "LIVE / VERIFIED" : marketSignals?.providerStatus === "mixed" ? "MIXED SOURCES" : "REFERENCE / SIMULATION"}</span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-2">Source: {marketSignals?.source || "GLIDE reference catalog"}</p>
            </div>
          </div>
          <div className="space-y-3">
            {marketError && <p className="text-sm text-muted-foreground">{marketError}</p>}
            {!marketError && !marketSignals && <p className="text-sm text-muted-foreground">Loading market signals…</p>}
            {marketSignals?.signals.map((signal: { id: string; title: string; demand: string; trend: string }, i: number) => (
              <MarketTrendRow key={signal.id} label={signal.title} value={signal.demand} type={signal.trend} delay={0.7 + (i * 0.1)} />
            ))}
            {marketSignals && marketSignals.signals.length === 0 && <p className="text-sm text-muted-foreground">No reference signals are available for this location.</p>}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="lg:col-span-4 level-3 rounded-2xl p-6 relative flex flex-col justify-between group"
        >
          <div className="flex justify-between items-start mb-6">
            <div>
              <h3 className="text-lg font-bold flex items-center gap-2"><LineChart className="w-4 h-4 text-primary" /> Forecast</h3>
              <p className="text-sm text-muted-foreground mt-1">3-Year Trajectory</p>
            </div>
          </div>
          <div className="flex-1 relative flex items-end h-32 mt-4 gap-2">
             {forecastPoints.length ? forecastPoints.slice(0, 7).map((point: any, i: number, points: any[]) => {
               const demand = Number(point.demandIndex)
               const min = Math.min(...points.map((item: any) => Number(item.demandIndex)))
               const max = Math.max(...points.map((item: any) => Number(item.demandIndex)), min + 1)
               const h = Math.max(12, Math.round(((demand - min) / (max - min)) * 70 + 20))
               const isFuturePoint = isForecastPointInFuture(point.periodStart)
               return (
                 <motion.div
                   key={i}
                   initial={{ height: "10%" }}
                   animate={{ height: `${h}%` }}
                   transition={{ duration: 1.5, delay: 0.9 + (i * 0.05), type: "spring" }}
                   className={`flex-1 rounded-t-sm relative group/bar ${isFuturePoint ? 'bg-primary/50 border-t border-primary/50 border-dashed' : 'bg-primary border-t border-primary'}`}
                 >
                   <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-popover text-popover-foreground text-[10px] px-2 py-1 rounded opacity-0 group-hover/bar:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-20">
                     {isFuturePoint ? 'Forecast' : 'Historical forecast'}: {Math.round(demand)} ({point.periodStart})
                   </div>
                 </motion.div>
               )
             }) : <p className="self-center text-sm text-muted-foreground">{forecast?.referenceDataNotice || "No controlled forecast data is available for this target and location."}</p>}
          </div>
          <div className="flex justify-between text-xs text-muted-foreground mt-4 font-medium gap-3">
             <span>{forecast?.forecasts?.[0]?.historicalPeriodStart ? `Reference history: ${forecast.forecasts[0].historicalPeriodStart} – ${forecast.forecasts[0].historicalPeriodEnd || "—"}` : "Reference data"}</span>
             <span>{forecastPoints.length ? `${forecastWindowLabel}: ${forecastPoints[0].periodStart} – ${forecastPoints[forecastPoints.length - 1].periodStart}` : "No forecast horizon"}</span>
             <span className="text-primary font-bold">{forecast?.forecasts?.[0]?.providerStatus === "verified_live" ? "VERIFIED ESTIMATE" : "REFERENCE ESTIMATE"}</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="lg:col-span-4 flex flex-col h-full"
        >
          <div className="level-3 rounded-2xl p-6 flex-1 flex flex-col relative overflow-hidden">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-border">
              <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground uppercase">
                <Zap className="w-4 h-4 text-primary" /> Insight Stream
              </div>
              <div className="w-2 h-2 rounded-full bg-primary animate-pulse opacity-75" />
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto pr-2">
              <InsightCard
                type="positive"
                desc={`Your strongest alignment is currently in ${careerMatches[0]?.title || careerMatches[0]?.role || 'the returned career matches'} roles.`}
                time="LIVE"
              />
              <InsightCard
                type="warning"
                desc={`Your largest reported career gap is ${skillGaps[0]?.skill || 'not yet reported'}.`}
                time="5 mins ago"
              />
              <InsightCard
                type="positive"
                desc={`Market signals are shown for ${marketSignals?.location || userProfile.location || 'your configured location'}.`}
                time="2 hrs ago"
              />
            </div>
          </div>
        </motion.div>

      </div>
    </div>
  )
}
