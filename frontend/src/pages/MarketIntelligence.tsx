import { motion } from "framer-motion"
import { Globe, TrendingUp, ArrowUpRight, ArrowDownRight, MapPin, Activity } from "lucide-react"
import { useState, useEffect } from "react"
import Map from "react-map-gl/maplibre"
import "maplibre-gl/dist/maplibre-gl.css"
import { AreaChart, Area, Tooltip, ResponsiveContainer } from 'recharts'

import { useAuth } from "../lib/useAuth"
import type { UserProfile } from "../lib/auth"

import { marketProviderMessage, marketService } from "../lib/api/services/marketService"
import { ChooseTargetCareer } from "../components/ChooseTargetCareer"

const LOCATION_VIEWPORTS: Record<string, { latitude: number; longitude: number; zoom: number }> = {
  Bengaluru: { latitude: 12.9716, longitude: 77.5946, zoom: 9 },
  Mumbai: { latitude: 19.076, longitude: 72.8777, zoom: 9 },
  Delhi: { latitude: 28.6139, longitude: 77.209, zoom: 9 },
  Hyderabad: { latitude: 17.385, longitude: 78.4867, zoom: 9 },
  Chennai: { latitude: 13.0827, longitude: 80.2707, zoom: 9 },
  Pune: { latitude: 18.5204, longitude: 73.8567, zoom: 9 },
  Kolkata: { latitude: 22.5726, longitude: 88.3639, zoom: 9 },
  London: { latitude: 51.5072, longitude: -0.1276, zoom: 9 },
}
export function MarketIntelligence() {
  const { profile } = useAuth()
  const userProfile = profile as UserProfile;
  
  const [marketInt, setMarketInt] = useState<Awaited<ReturnType<typeof marketService.getMarketIntelligence>> | null>(null)
  const [forecast, setForecast] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (!userProfile.targetCareer || !userProfile.location) {
      return
    }
    const query = { city: userProfile.location, career: userProfile.targetCareer, domain: userProfile.careerDomain }
    Promise.all([marketService.getMarketIntelligence(query), marketService.getForecast(query)])
      .then(([intelligence, forecastData]) => { setMarketInt(intelligence); setForecast(forecastData) })
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Market data unavailable"))
  }, [userProfile.location, userProfile.targetCareer, userProfile.careerDomain])
  const trendData = (forecast?.forecasts?.[0]?.forecast || []).map((point: any) => ({ month: point.periodStart, roles: Math.round(point.demandIndex) }))
  const signals = marketInt?.signals || []
  const viewportKey = marketInt?.location || userProfile.location?.split(',')[0]?.trim() || ''
  const viewport = LOCATION_VIEWPORTS[viewportKey]

  if (!userProfile.targetCareer || !userProfile.location) {
    return <ChooseTargetCareer message="Set a target career and profile location before loading market intelligence or forecasts." />
  }


  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto min-h-full flex flex-col h-[calc(100vh-4rem)] relative z-0">
      
      {/* Background Depth */}
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-primary/5 blur-[100px] rounded-full pointer-events-none -z-10" />

      <header className="mb-8 shrink-0 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 text-primary font-mono text-xs tracking-widest font-semibold mb-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 w-max"
          >
            <Globe className="w-3.5 h-3.5" /> GEOSPATIAL ANALYSIS
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-4xl font-bold tracking-tight mb-2"
          >
            Market Intelligence
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-muted-foreground text-sm"
          >
            Reference demand forecasting and regional skill trends.
          </motion.p>
        </div>
          <div className="flex items-center gap-4 text-sm font-medium">
          <div className="flex items-center gap-2 bg-card px-3 py-1.5 rounded-full border border-border shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-emerald-500 font-mono text-xs tracking-widest uppercase font-semibold">{marketInt?.providerStatus === "verified_live" ? "Verified Provider Feed" : marketInt?.providerStatus === "mixed" ? "Mixed Provider / Reference Feed" : "Reference Feed"}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="px-4 py-1.5 bg-muted border border-border rounded-full font-mono text-xs text-foreground">
              {marketInt?.locationLabel || marketInt?.location || profile?.location || "Location not configured"}
            </div>
              <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-sm">{marketInt?.providerStatus === "verified_live" ? "LIVE / VERIFIED" : marketInt?.providerStatus === "mixed" ? "MIXED SOURCES" : "REFERENCE / SIMULATION"}</span>
          </div>
        </div>
        <div className="text-[11px] text-muted-foreground md:text-right">
          <span>Source: {marketInt?.source || "GLIDE reference catalog"}</span>
          <span className="mx-2">·</span>
          <span>{marketProviderMessage(marketInt?.providerStatus)}</span>
          {marketInt?.freshness && <><span className="mx-2">·</span><span>Freshness: {marketInt.freshness}</span></>}
          {marketInt?.retrievedAt && <><span className="mx-2">·</span><span>Retrieved: {new Date(marketInt.retrievedAt).toLocaleString()}</span></>}
          {marketInt?.sourceUrl && <><span className="mx-2">·</span><a className="underline" href={marketInt.sourceUrl} target="_blank" rel="noreferrer">Provider source</a></>}
        </div>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
        
        {/* Left Panel: Market Stats */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-4 xl:col-span-3 flex flex-col gap-6 overflow-y-auto pr-2 pb-6"
        >
          <div className="level-3 rounded-2xl p-6 relative overflow-hidden">
             <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 blur-[40px] rounded-full pointer-events-none" />
            <h2 className="text-xs font-bold tracking-widest text-muted-foreground mb-4 uppercase flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" /> Regional Forecast
            </h2>
            <div className="flex items-end justify-between mb-2">
              <div className="text-4xl md:text-5xl font-black font-mono tracking-tighter">{forecast?.forecasts?.[0]?.forecast?.[0]?.demandIndex ? Math.round(forecast.forecasts[0].forecast[0].demandIndex) : "—"}</div>
            </div>
            <div className="flex items-center text-emerald-500 font-bold mb-4 text-sm bg-emerald-500/10 w-max px-2.5 py-1 rounded-md">
                <ArrowUpRight className="w-4 h-4 mr-1" /> {forecast?.forecasts?.[0]?.trend || "Reference trend unavailable"} <span className="text-muted-foreground ml-2 font-semibold text-[10px] uppercase tracking-wider">Forecast</span>
            </div>
            
            <div className="mt-8 h-32 w-full">
              {trendData.length > 0 ? <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRoles" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--foreground)' }}
                    itemStyle={{ color: 'var(--foreground)', fontWeight: 'bold' }}
                  />
                  <Area type="monotone" dataKey="roles" stroke="var(--primary)" strokeWidth={2} fillOpacity={1} fill="url(#colorRoles)" />
                </AreaChart>
              </ResponsiveContainer> : <p className="text-sm text-muted-foreground">{forecast?.referenceDataNotice || "Insufficient contiguous reference data for this forecast."}</p>}
            </div>
            {forecast?.forecasts?.[0] && <p className="mt-3 text-[11px] text-muted-foreground">
              Source: {forecast.forecasts[0].source || "GLIDE reference catalog"} · Status: {forecast.forecasts[0].providerStatus === "verified_live" ? "verified live" : "reference/simulation"}
              {forecast.forecasts[0].sourceFreshness ? ` · Freshness: ${forecast.forecasts[0].sourceFreshness}` : ""}
            </p>}
          </div>

          <div className="level-3 rounded-2xl p-6 flex-1">
            <h2 className="text-xs font-bold tracking-widest text-muted-foreground mb-6 uppercase flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-500" /> {marketInt?.signalKind === 'roles' ? 'Market Signals' : 'Rising Skills'}
            </h2>
            <div className="space-y-4">
              {error && <p className="text-sm text-muted-foreground">{error}</p>}
              {!error && !marketInt && <p className="text-sm text-muted-foreground">Loading market signals…</p>}
              {signals.map((signal: any) => <TrendItem key={signal.id} name={signal.title} val={signal.demand} up={signal.trend !== 'down'} />)}
              {marketInt && signals.length === 0 && <p className="text-sm text-muted-foreground">No controlled signals are available for this location.</p>}
              {marketInt?.signalKind === 'roles' && signals.length > 0 && <p className="text-[11px] text-muted-foreground">Skill-level reference signals were not returned; showing available role signals instead.</p>}
            </div>
          </div>
        </motion.div>

        {/* Center/Right Panel: The Map */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-8 xl:col-span-9 level-3 rounded-2xl overflow-hidden relative p-1"
        >
          {/* Map Overlay UI */}
          <div className="absolute top-6 left-6 z-10 bg-card/80 px-4 py-2 rounded-xl flex items-center gap-3 shadow-sm backdrop-blur-md border border-border">
            <MapPin className="w-4 h-4 text-primary animate-bounce" />
            <span className="font-semibold text-sm tracking-wide">Opportunity Heatmap</span>
          </div>

          <div className="w-full h-full rounded-[1rem] overflow-hidden relative bg-muted">
            {viewport ? <Map
              key={viewportKey}
              initialViewState={viewport}
              mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
              style={{ width: '100%', height: '100%' }}
            >
              {/* The API supplies the signal values; this layer remains presentation-only. */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-primary/20 rounded-full blur-3xl pointer-events-none animate-pulse" />
              <div className="absolute top-[40%] left-[45%] -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />
              <div className="absolute top-[60%] left-[60%] -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none animate-pulse" style={{ animationDelay: '1s' }} />
              
              {/* Simulated Map Markers */}
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.5 }} className="absolute top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-primary rounded-full border-2 border-background shadow-[0_0_10px_rgba(59,130,246,0.5)]" />
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.6 }} className="absolute top-[42%] left-[46%] -translate-x-1/2 -translate-y-1/2 w-3 h-3 bg-primary rounded-full border-2 border-background shadow-[0_0_8px_rgba(59,130,246,0.3)]" />
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.7 }} className="absolute top-[58%] left-[55%] -translate-x-1/2 -translate-y-1/2 w-3 h-3 bg-primary rounded-full border-2 border-background shadow-[0_0_8px_rgba(59,130,246,0.3)]" />
            </Map> : <div className="h-full flex items-center justify-center p-8 text-center text-sm text-muted-foreground">No controlled map viewport is available for {marketInt?.locationLabel || userProfile.location}. GLIDE will not substitute another city.</div>}
          </div>
        </motion.div>

      </div>
    </div>
  )
}

function TrendItem({ name, val, up }: { name: string, val: string, up: boolean }) {
  return (
    <div className="flex justify-between items-center group">
      <span className="font-medium text-sm text-foreground/80 group-hover:text-foreground transition-colors">{name}</span>
      <span className={`text-xs font-bold font-mono flex items-center bg-card px-2 py-1 rounded border border-border ${up ? 'text-emerald-500' : 'text-amber-500'}`}>
        {up ? <ArrowUpRight className="w-3 h-3 mr-1" /> : <ArrowDownRight className="w-3 h-3 mr-1" />}
        {val}
      </span>
    </div>
  )
}
