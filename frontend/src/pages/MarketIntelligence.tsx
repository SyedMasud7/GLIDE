import { motion } from "framer-motion"
import { Globe, TrendingUp, ArrowUpRight, ArrowDownRight, MapPin, Activity } from "lucide-react"
import { useState } from "react"
import Map from "react-map-gl/maplibre"
import "maplibre-gl/dist/maplibre-gl.css"
import { AreaChart, Area, Tooltip, ResponsiveContainer } from 'recharts'

const trendData = [
  { month: 'Jan', roles: 800 },
  { month: 'Feb', roles: 920 },
  { month: 'Mar', roles: 850 },
  { month: 'Apr', roles: 1050 },
  { month: 'May', roles: 1100 },
  { month: 'Jun', roles: 1240 },
]

import { useAuth } from "../lib/auth"
import type { UserProfile } from "../lib/auth"

import { marketService } from "../lib/api/services/marketService"
import { useEffect } from "react"

export function MarketIntelligence() {
  const { profile } = useAuth()
  const userProfile = profile as UserProfile;
  const domainSkills = userProfile.skills?.length ? userProfile.skills : ["Emerging Tech", "Legacy Tools", "Advanced Systems", "Core Platforms"];
  
  const marketInt = marketService.getMarketIntelligence({ city: profile?.location || undefined });
  const { latitude, longitude, zoom } = marketInt.geo;
  
  const [viewState, setViewState] = useState({ latitude, longitude, zoom })

  useEffect(() => {
    setViewState(prev => {
      if (prev.latitude !== latitude || prev.longitude !== longitude) {
        return { latitude, longitude, zoom };
      }
      return prev;
    });
  }, [latitude, longitude, zoom])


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
            Live demand forecasting and regional skill trends.
          </motion.p>
        </div>
          <div className="flex items-center gap-4 text-sm font-medium">
          <div className="flex items-center gap-2 bg-card px-3 py-1.5 rounded-full border border-border shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-emerald-500 font-mono text-xs tracking-widest uppercase font-semibold">Live Feed</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="px-4 py-1.5 bg-muted border border-border rounded-full font-mono text-xs text-foreground">
              {profile?.location || "Bengaluru, Karnataka"}
            </div>
            <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-sm">SIMULATION</span>
          </div>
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
              <div className="text-4xl md:text-5xl font-black font-mono tracking-tighter">1,240</div>
            </div>
            <div className="flex items-center text-emerald-500 font-bold mb-4 text-sm bg-emerald-500/10 w-max px-2.5 py-1 rounded-md">
                <ArrowUpRight className="w-4 h-4 mr-1" /> +18.4% <span className="text-muted-foreground ml-2 font-semibold text-[10px] uppercase tracking-wider">30 Days</span>
            </div>
            
            <div className="mt-8 h-32 w-full">
              <ResponsiveContainer width="100%" height="100%">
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
              </ResponsiveContainer>
            </div>
          </div>

          <div className="level-3 rounded-2xl p-6 flex-1">
            <h2 className="text-xs font-bold tracking-widest text-muted-foreground mb-6 uppercase flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-500" /> Rising Skills
            </h2>
            <div className="space-y-4">
              <TrendItem name={domainSkills[0] || "Emerging Tech"} val="+24%" up />
              <TrendItem name={domainSkills[2] || "Advanced Systems"} val="+12%" up />
              <TrendItem name={domainSkills[4] || "Core Platforms"} val="+8%" up />
              <TrendItem name={domainSkills[1] || "Legacy Tools"} val="-15%" up={false} />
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
            <Map
              {...viewState}
              onMove={evt => setViewState(evt.viewState)}
              mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
              style={{ width: '100%', height: '100%' }}
            >
              {/* Custom overlay to simulate heatmap data since we don't have a real tileset source here */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-primary/20 rounded-full blur-3xl pointer-events-none animate-pulse" />
              <div className="absolute top-[40%] left-[45%] -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />
              <div className="absolute top-[60%] left-[60%] -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none animate-pulse" style={{ animationDelay: '1s' }} />
              
              {/* Simulated Map Markers */}
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.5 }} className="absolute top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-primary rounded-full border-2 border-background shadow-[0_0_10px_rgba(59,130,246,0.5)]" />
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.6 }} className="absolute top-[42%] left-[46%] -translate-x-1/2 -translate-y-1/2 w-3 h-3 bg-primary rounded-full border-2 border-background shadow-[0_0_8px_rgba(59,130,246,0.3)]" />
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.7 }} className="absolute top-[58%] left-[55%] -translate-x-1/2 -translate-y-1/2 w-3 h-3 bg-primary rounded-full border-2 border-background shadow-[0_0_8px_rgba(59,130,246,0.3)]" />
            </Map>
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
