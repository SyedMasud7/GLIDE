import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Activity } from "lucide-react"
import { Reveal, RevealUp, RevealLeft, ScaleReveal } from "../../../components/motion/Reveal"

export function IntelligenceCenterpiece() {
  return (
    <div className="relative w-full h-full max-w-[600px] flex items-center justify-center">
      {/* Background glow specific to the centerpiece */}
      <Reveal delay={0.6} duration={1.5} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-primary/5 rounded-full pointer-events-none" style={{ filter: 'blur(80px)' }}>
         <div />
      </Reveal>

      {/* Main floating card */}
      <motion.div 
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="level-2 rounded-2xl p-8 w-full max-w-md shadow-2xl border border-border/50 relative z-10 backdrop-blur-xl"
      >
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-border/50">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-primary/10 rounded-lg">
               <Activity className="w-5 h-5 text-primary" />
             </div>
             <div>
               <h3 className="font-semibold text-sm">Predictive Target</h3>
               <p className="text-xs text-muted-foreground">Senior AI Engineer</p>
             </div>
          </div>
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
        </div>

        <div className="space-y-6">
          <AnimatedMetric label="Readiness Score" targetValue={87} suffix="%" color="text-foreground" />
          <AnimatedMetric label="AI/ML Match" targetValue={94} suffix="%" color="text-emerald-500" />
          <AnimatedMetric label="Demand Forecast" targetValue={18.4} prefix="+" suffix="%" color="text-primary" isFloat />
        </div>

        <div className="mt-8 pt-6 border-t border-border/50 flex gap-2">
          <div className="flex-1 bg-secondary rounded-lg p-3">
             <div className="text-[10px] text-muted-foreground uppercase mb-1 font-semibold">Missing Skill</div>
             <div className="text-sm font-medium">TensorFlow</div>
          </div>
          <div className="flex-1 bg-secondary rounded-lg p-3">
             <div className="text-[10px] text-muted-foreground uppercase mb-1 font-semibold">Action</div>
             <div className="text-sm font-medium text-primary hover:text-primary/80 transition-colors cursor-pointer group">
               View Path <span className="inline-block group-hover:translate-x-1 transition-transform">&rarr;</span>
             </div>
          </div>
        </div>
      </motion.div>

      {/* Floating secondary elements */}
      <RevealUp delay={1} className="absolute -right-8 top-12 level-3 rounded-xl p-4 shadow-xl border border-border/50 w-48 z-20 backdrop-blur-md hidden md:block">
        <motion.div animate={{ y: [0, 15, 0] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}>
          <div className="text-xs text-muted-foreground mb-1">Market Pulse</div>
          <div className="text-sm font-semibold flex items-center gap-2">
            New York <span className="text-emerald-500 text-xs">+12%</span>
          </div>
        </motion.div>
      </RevealUp>

      <RevealUp delay={1.2} className="absolute -left-12 bottom-20 level-3 rounded-xl p-4 shadow-xl border border-border/50 w-48 z-20 backdrop-blur-md hidden md:block">
        <motion.div animate={{ y: [0, -15, 0] }} transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}>
          <div className="text-xs text-muted-foreground mb-2">Resume Extracted</div>
          <div className="flex gap-1 flex-wrap">
            <span className="px-2 py-1 bg-primary/10 text-primary text-[10px] rounded-md hover:bg-primary/20 transition-colors cursor-pointer">Python</span>
            <span className="px-2 py-1 bg-primary/10 text-primary text-[10px] rounded-md hover:bg-primary/20 transition-colors cursor-pointer">React</span>
            <span className="px-2 py-1 bg-secondary text-[10px] rounded-md">AWS</span>
          </div>
        </motion.div>
      </RevealUp>

    </div>
  )
}

export function AnimatedMetric({ label, targetValue, prefix = "", suffix = "", color = "text-foreground", isFloat = false }: { label: string, targetValue: number, prefix?: string, suffix?: string, color?: string, isFloat?: boolean }) {
  const [value, setValue] = useState(0)
  
  useEffect(() => {
    const duration = 2000 // ms
    const steps = 60
    const stepTime = duration / steps
    let current = 0
    
    const timer = setInterval(() => {
      current += 1
      const progress = current / steps
      const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress)
      
      setValue(targetValue * ease)
      
      if (current >= steps) clearInterval(timer)
    }, stepTime)
    
    return () => clearInterval(timer)
  }, [targetValue])

  return (
    <div className="flex justify-between items-end">
      <span className="text-sm text-muted-foreground font-medium">{label}</span>
      <span className={`text-3xl font-semibold tracking-tight ${color}`}>
        {prefix}{isFloat ? value.toFixed(1) : Math.round(value)}{suffix}
      </span>
    </div>
  )
}

export function StorySection({ num, title, desc, align, icon }: { num: string, title: string, desc: string, align: 'left' | 'right', icon: React.ReactNode }) {
  const isLeft = align === 'left'
  
  return (
    <div className={`flex flex-col md:flex-row items-center gap-12 w-full ${isLeft ? '' : 'md:flex-row-reverse'}`}>
      <RevealLeft 
        duration={0.6}
        className={`flex-1 text-center md:text-left ${!isLeft && 'md:text-right'}`}
      >
        <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-primary/5 border border-primary/10 mb-6 text-primary">
          {icon}
        </div>
        <div className="text-primary font-mono text-sm mb-4 font-semibold">{num}</div>
        <h3 className="text-3xl md:text-4xl font-bold mb-4 tracking-tight">{title}</h3>
        <p className="text-muted-foreground text-lg max-w-lg leading-relaxed mx-auto md:mx-0">{desc}</p>
      </RevealLeft>
      
      <ScaleReveal 
        duration={0.7}
        delay={0.1}
        className="flex-1 w-full max-w-md aspect-square level-2 rounded-3xl relative overflow-hidden flex items-center justify-center group hover:border-primary/20 transition-colors"
      >
        <div className="w-32 h-32 rounded-full border border-border flex items-center justify-center relative">
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 rounded-full border border-transparent border-t-primary/30 opacity-50 group-hover:opacity-100 transition-opacity"
          />
          <div className="w-16 h-16 bg-primary/5 rounded-full flex items-center justify-center text-primary group-hover:scale-110 transition-transform duration-500 ease-out">
            {icon}
          </div>
        </div>
      </ScaleReveal>
    </div>
  )
}
