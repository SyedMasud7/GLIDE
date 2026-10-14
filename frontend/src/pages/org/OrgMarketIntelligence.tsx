import { motion } from "framer-motion"
import { Target, Globe, BarChart3 } from "lucide-react"
import { useEffect, useState } from "react"
import { organisationService } from "../../lib/api/services/organisationService"

export function OrgMarketIntelligence() {
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => { organisationService.getRoleDemand().then(setData).catch((reason) => setError(reason instanceof Error ? reason.message : 'Organisation market data unavailable')) }, [])
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
      <header className="mb-8">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 text-primary mb-2">
          <Target className="w-5 h-5" />
          <h2 className="font-semibold tracking-wide uppercase text-sm">External Intelligence</h2>
        </motion.div>
        <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-3xl md:text-4xl font-bold tracking-tight">
          Market Intelligence
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="text-muted-foreground mt-2 max-w-2xl text-lg">
          Analyze competitor talent strategies and regional compensation trends.
        </motion.p>
      </header>

      <div className="grid md:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-card border border-border p-6 rounded-2xl h-[300px] flex flex-col">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
            <Globe className="w-5 h-5 text-muted-foreground" />
            Regional Talent Density
          </h3>
          <div className="flex-1 flex items-center justify-center border-2 border-dashed border-border rounded-xl bg-muted/20 text-muted-foreground">
            {error || (data ? `${data.roles?.length || 0} role demand indicators returned for ${data.context?.location?.name || 'the configured location'}.` : 'Loading organisation market data…')}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-card border border-border p-6 rounded-2xl h-[300px] flex flex-col">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-muted-foreground" />
            Competitor Benchmarking
          </h3>
          <div className="flex-1 flex flex-col justify-center gap-4">
            <div>
              <div className="flex justify-between text-sm mb-1"><span>Top reference role demand</span><span className="font-bold">{data?.roles?.[0] ? `${Math.round(data.roles[0].demandIndex)} / 100` : '—'}</span></div>
              <div className="h-3 bg-muted rounded-full overflow-hidden"><div className="h-full bg-primary" style={{ width: `${Math.min(100, data?.roles?.[0]?.demandIndex || 0)}%` }} /></div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Reference skills returned</span>
                <span className="font-bold">{data?.skills?.length ?? '—'}</span>
              </div>
              <div className="h-3 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-foreground/20" style={{ width: `${Math.min(100, (data?.skills?.length || 0) * 10)}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Source note</span>
                <span className="font-bold">Anonymized</span>
              </div>
              <div className="h-3 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-foreground/20 w-[30%]" />
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
