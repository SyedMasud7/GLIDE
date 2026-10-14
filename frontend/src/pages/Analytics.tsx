import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { LineChart, BarChart2, TrendingUp, Activity, Info, Calendar, Target, CheckCircle2 } from "lucide-react"
import { useAuth } from "../lib/useAuth"
import type { UserProfile } from "../lib/auth"
import { careerService } from "../lib/api/services/careerService"
import { formatPercent } from "../lib/format"

type Timeframe = '3M' | '6M' | '1Y';

const DATASETS: Record<Timeframe, { month: string; readiness: number; skillGrowth: number }[]> = {
  '3M': [
    { month: 'Oct', readiness: 62, skillGrowth: 55 },
    { month: 'Nov', readiness: 68, skillGrowth: 60 },
    { month: 'Dec', readiness: 72, skillGrowth: 68 },
  ],
  '6M': [
    { month: 'Jul', readiness: 45, skillGrowth: 30 },
    { month: 'Aug', readiness: 52, skillGrowth: 40 },
    { month: 'Sep', readiness: 58, skillGrowth: 45 },
    { month: 'Oct', readiness: 62, skillGrowth: 55 },
    { month: 'Nov', readiness: 68, skillGrowth: 60 },
    { month: 'Dec', readiness: 72, skillGrowth: 68 },
  ],
  '1Y': [
    { month: 'Jan', readiness: 30, skillGrowth: 15 },
    { month: 'Feb', readiness: 32, skillGrowth: 20 },
    { month: 'Mar', readiness: 35, skillGrowth: 22 },
    { month: 'Apr', readiness: 40, skillGrowth: 25 },
    { month: 'May', readiness: 42, skillGrowth: 28 },
    { month: 'Jun', readiness: 45, skillGrowth: 30 },
    { month: 'Jul', readiness: 48, skillGrowth: 35 },
    { month: 'Aug', readiness: 52, skillGrowth: 40 },
    { month: 'Sep', readiness: 58, skillGrowth: 45 },
    { month: 'Oct', readiness: 62, skillGrowth: 55 },
    { month: 'Nov', readiness: 68, skillGrowth: 60 },
    { month: 'Dec', readiness: 72, skillGrowth: 68 },
  ]
};

export function Analytics() {
  const { profile, individualSession } = useAuth();
  const userProfile = profile as UserProfile;
  const accountId = individualSession?.accountId || 'default';

  // Persistence for user display preference
  const [timeframe, setTimeframe] = useState<Timeframe>(() => {
    return (localStorage.getItem(`glide_analytics_timeframe_${accountId}`) as Timeframe) || '6M';
  });

  const [hoveredPoint, setHoveredPoint] = useState<{index: number, x: number, y1: number, y2: number, data: any} | null>(null);

  // Load real roadmap and goals from local storage
  const [roadmapStats, setRoadmapStats] = useState({ totalModules: 0, completedModules: 0 });
  const [goalStats, setGoalStats] = useState({ active: 0, completed: 0 });
  const [currentReadiness, setCurrentReadiness] = useState<number | null>(null);

  useEffect(() => {
    localStorage.setItem(`glide_analytics_timeframe_${accountId}`, timeframe);
  }, [timeframe, accountId]);

  useEffect(() => {
    let cancelled = false;
    const context = { targetCareer: userProfile?.targetCareer, careerDomain: userProfile?.careerDomain, skills: userProfile?.skills || [] };

    if (userProfile?.targetCareer) {
      careerService.getCareerReadiness(context)
        .then((readiness) => {
          if (!cancelled) setCurrentReadiness(readiness.overallScore);
        })
        .catch(() => {
          if (!cancelled) setCurrentReadiness(null);
        });
    }

    careerService.getLearningRoadmap(context)
      .then((roadmap) => {
        if (cancelled) return;
        const total = roadmap.recommendations?.length || 0;
        const completed = roadmap.recommendations?.filter((r: any) => r.status === 'completed').length || 0;
        setRoadmapStats({ totalModules: total, completedModules: completed });
      })
      .catch(() => {
        if (!cancelled) setRoadmapStats({ totalModules: 0, completedModules: 0 });
      });

    careerService.getNextBestMoves(context)
      .then((moves) => {
        if (cancelled) return;
        const active = moves.filter((m: any) => m.status === 'in-progress' || m.status === 'started').length;
        const completed = moves.filter((m: any) => m.status === 'completed').length;
        setGoalStats({ active, completed });
      })
      .catch(() => {
        if (!cancelled) setGoalStats({ active: 0, completed: 0 });
      });

    return () => { cancelled = true; };
  }, [userProfile?.targetCareer, userProfile?.careerDomain, userProfile?.skills]);

  const chartData = DATASETS[timeframe];

  // SVG Chart Dimensions
  const width = 800;
  const height = 300;
  const padding = 40;

  const minReadiness = 0;
  const maxReadiness = 100;

  const getCoordinates = (value: number, index: number) => {
    const x = padding + (index * ((width - padding * 2) / (chartData.length - 1)));
    const y = height - padding - ((value - minReadiness) / (maxReadiness - minReadiness)) * (height - padding * 2);
    return { x, y };
  };

  const readinessPoints = chartData.map((d, i) => `${getCoordinates(d.readiness, i).x},${getCoordinates(d.readiness, i).y}`).join(' ');
  const skillPoints = chartData.map((d, i) => `${getCoordinates(d.skillGrowth, i).x},${getCoordinates(d.skillGrowth, i).y}`).join(' ');

  const roadmapProgress = roadmapStats.totalModules > 0 ? Math.round((roadmapStats.completedModules / roadmapStats.totalModules) * 100) : 0;

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto min-h-full">
      <header className="mb-10">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center justify-between gap-4 mb-2">
          <div className="flex items-center gap-3 text-primary">
            <BarChart2 className="w-5 h-5" />
            <h2 className="font-semibold tracking-wide uppercase text-sm">Performance Analytics</h2>
          </div>
          <div className="flex items-center gap-2 px-3 py-1 bg-secondary text-muted-foreground text-xs font-semibold rounded-full border border-border">
            <Info className="w-3.5 h-3.5" />
            SIMULATED HISTORICAL TRENDS
          </div>
        </motion.div>
        <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-3xl md:text-4xl font-bold tracking-tight">
          Readiness & Growth Trends
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="text-muted-foreground mt-2 max-w-2xl text-lg">
          Visualize your skill trajectory, roadmap completion, and goal progress over time for {userProfile.targetCareer || "your target role"}.
        </motion.p>
      </header>

      {/* Summary Metrics */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3 text-muted-foreground">
            <Activity className="w-4 h-4" /> <span className="text-sm font-semibold">Current Readiness</span>
          </div>
          <div className="text-3xl font-black mb-1">{currentReadiness == null ? "—" : formatPercent(currentReadiness, 0)}</div>
          <div className="text-xs font-medium text-muted-foreground flex items-center gap-1">
            Authenticated profile calculation
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3 text-muted-foreground">
            <LineChart className="w-4 h-4" /> <span className="text-sm font-semibold">Skill Growth</span>
          </div>
          <div className="text-3xl font-black mb-1">{chartData[chartData.length - 1].skillGrowth}%</div>
          <div className="text-xs font-medium text-emerald-500 flex items-center gap-1">
             <TrendingUp className="w-3 h-3" /> Steady momentum
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3 text-muted-foreground">
            <Calendar className="w-4 h-4" /> <span className="text-sm font-semibold">Roadmap Progress</span>
          </div>
          <div className="text-3xl font-black mb-1">{roadmapProgress}%</div>
          <div className="text-xs font-medium text-muted-foreground">
            {roadmapStats.completedModules} of {roadmapStats.totalModules} modules completed
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3 text-muted-foreground">
            <Target className="w-4 h-4" /> <span className="text-sm font-semibold">Goal Tracking</span>
          </div>
          <div className="flex items-end gap-3 mb-1">
             <span className="text-3xl font-black">{goalStats.active}</span>
             <span className="text-sm font-semibold text-muted-foreground mb-1">Active</span>
          </div>
          <div className="text-xs font-medium text-primary flex items-center gap-1 mt-1">
             <CheckCircle2 className="w-3 h-3" /> {goalStats.completed} completed globally
          </div>
        </motion.div>
      </div>

      {/* Interactive Chart */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }} className="bg-card border border-border p-6 rounded-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h3 className="font-bold text-xl">Trajectory Over Time</h3>
            <p className="text-sm text-muted-foreground">Historical trend is simulated reference data; current readiness above comes from the authenticated profile.</p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            {/* Timeframe Selector */}
            <div className="flex items-center bg-muted p-1 rounded-xl">
              {(['3M', '6M', '1Y'] as Timeframe[]).map(tf => (
                <button
                  key={tf}
                  onClick={() => { setTimeframe(tf); setHoveredPoint(null); }}
                  className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors ${timeframe === tf ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  {tf}
                </button>
              ))}
            </div>

            {/* Legend */}
            <div className="flex items-center gap-4 text-sm font-medium">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-primary"></div>
                <span>Simulated readiness</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                <span>Skill Growth</span>
              </div>
            </div>
          </div>
        </div>

        <div className="w-full overflow-x-auto pb-4 relative" onMouseLeave={() => setHoveredPoint(null)}>
          <div className="min-w-[600px] h-[300px] relative">
            <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="overflow-visible">

              {/* Grid Lines & Y-Axis Labels */}
              {[0, 25, 50, 75, 100].map((val, i) => (
                <g key={`grid-${i}`}>
                  <line
                    x1={padding}
                    y1={height - padding - (val / 100) * (height - padding * 2)}
                    x2={width - padding}
                    y2={height - padding - (val / 100) * (height - padding * 2)}
                    stroke="currentColor"
                    strokeWidth="1"
                    className="text-border"
                  />
                  <text
                    x={padding - 10}
                    y={height - padding - (val / 100) * (height - padding * 2) + 4}
                    textAnchor="end"
                    className="fill-muted-foreground text-xs font-mono"
                  >
                    {val}%
                  </text>
                </g>
              ))}

              {/* X-Axis Labels */}
              {chartData.map((d, i) => {
                const { x } = getCoordinates(0, i);
                return (
                  <text
                    key={`label-${i}`}
                    x={x}
                    y={height - padding + 20}
                    textAnchor="middle"
                    className="fill-muted-foreground text-xs font-mono"
                  >
                    {d.month}
                  </text>
                );
              })}

              {/* Skill Growth Line */}
              <polyline
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                points={skillPoints}
                className="text-emerald-500 opacity-80"
              />

              {/* Readiness Line */}
              <polyline
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                points={readinessPoints}
                className="text-primary"
              />

              {/* Interactive Hit Areas for Hover */}
              {chartData.map((d, i) => {
                const { x, y: y1 } = getCoordinates(d.readiness, i);
                const { y: y2 } = getCoordinates(d.skillGrowth, i);
                // Area width around each point
                const areaWidth = (width - padding * 2) / Math.max(1, chartData.length - 1);

                return (
                  <g key={`hit-${i}`} onMouseEnter={() => setHoveredPoint({ index: i, x, y1, y2, data: d })}>
                    <rect
                      x={x - areaWidth/2}
                      y={0}
                      width={areaWidth}
                      height={height}
                      fill="transparent"
                      className="cursor-crosshair"
                    />

                    {/* Points that only show on hover or are just visible slightly */}
                    <circle cx={x} cy={y1} r="4" fill="currentColor" className={`text-primary stroke-card stroke-2 transition-all ${hoveredPoint?.index === i ? 'r-[6px]' : ''}`} />
                    <circle cx={x} cy={y2} r="4" fill="currentColor" className={`text-emerald-500 stroke-card stroke-2 transition-all ${hoveredPoint?.index === i ? 'r-[6px]' : ''}`} />
                  </g>
                );
              })}

              {/* Hover crosshair line */}
              <AnimatePresence>
                {hoveredPoint && (
                  <motion.line
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    x1={hoveredPoint.x}
                    y1={padding}
                    x2={hoveredPoint.x}
                    y2={height - padding}
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                    className="text-foreground/30 pointer-events-none"
                  />
                )}
              </AnimatePresence>
            </svg>

            {/* Custom Tooltip */}
            <AnimatePresence>
              {hoveredPoint && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute pointer-events-none z-10 bg-foreground text-background p-3 rounded-xl shadow-2xl text-sm min-w-[150px]"
                  style={{
                    left: `${(hoveredPoint.x / width) * 100}%`,
                    top: '30%',
                    transform: 'translateX(-50%)'
                  }}
                >
                  <div className="font-bold text-background/80 mb-2 border-b border-background/20 pb-1">{hoveredPoint.data.month}</div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="flex items-center gap-1 text-primary-foreground/80"><div className="w-2 h-2 rounded-full bg-primary" /> Simulated readiness</span>
                    <span className="font-bold">{hoveredPoint.data.readiness}%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="flex items-center gap-1 text-primary-foreground/80"><div className="w-2 h-2 rounded-full bg-emerald-500" /> Skill</span>
                    <span className="font-bold">{hoveredPoint.data.skillGrowth}%</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
