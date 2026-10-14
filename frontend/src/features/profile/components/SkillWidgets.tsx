import { motion, AnimatePresence } from "framer-motion"
import { CheckCircle2 } from "lucide-react"
import { formatPercent } from "../../../lib/format"

export function LegendBadge({ color, label }: { color: string, label: string }) {
  return (
    <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-widest uppercase text-muted-foreground bg-card/50 backdrop-blur-md px-3 py-1.5 rounded-full border border-border">
      <div className={`w-2 h-2 rounded-full ${color}`} /> {label}
    </div>
  )
}

export function ConstellationNode({ x, y, label, level, delay, size, type, isActive, isHovered, onHover, onLeave }: any) {
  const sizeMap = {
    lg: "w-24 h-24 text-base",
    md: "w-20 h-20 text-sm",
    sm: "w-16 h-16 text-xs"
  }
  
  const colorMap: Record<string, string> = {
    core: "var(--primary)",
    ui: "#10b981",
    state: "#8b5cf6",
    gap: "#f59e0b"
  }
  
  const ringColor = colorMap[type] || colorMap.core
  const isGap = type === 'gap'

  return (
    <motion.div 
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: isActive ? (isHovered ? 1.05 : 1) : 0.9, opacity: isActive ? 1 : 0.2 }}
      transition={{ type: "spring", delay: delay ? delay : 0, stiffness: 300, damping: 20 }}
      className={`absolute flex flex-col items-center justify-center z-10 ${isActive ? 'z-20' : 'z-10'}`}
      style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%, -50%)" }}
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
    >
      <div className={`${sizeMap[size as keyof typeof sizeMap]} rounded-full bg-card shadow-sm flex items-center justify-center cursor-pointer relative transition-all duration-300 border ${isHovered ? 'border-transparent shadow-lg' : 'border-border/50'}`}
           style={{ boxShadow: isHovered ? `0 0 0 2px ${ringColor}, 0 10px 30px -10px ${ringColor}80` : undefined }}>
        
        {/* Animated ring for proficiency */}
        <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none rounded-full" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="47" fill="none" stroke="transparent" strokeWidth="2" />
          <motion.circle 
            cx="50" cy="50" r="47" 
            fill="none" 
            stroke={ringColor} 
            strokeWidth="3" 
            strokeLinecap="round"
            strokeDasharray="295"
            initial={{ strokeDashoffset: 295 }}
            animate={{ strokeDashoffset: 295 - (295 * (level / 100)) }}
            transition={{ duration: 1.5, delay: delay + 0.5, ease: "easeOut" }}
          />
        </svg>

        <span className={`font-semibold z-10 transition-colors ${isHovered ? 'text-foreground' : 'text-foreground/80'}`}>{label}</span>
      </div>
      
      <AnimatePresence>
        {isHovered && (
          <motion.div 
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9 }}
            className="absolute -bottom-12 whitespace-nowrap text-xs font-mono font-bold bg-foreground text-background px-3 py-1.5 rounded-lg z-30 shadow-xl"
          >
            {isGap ? 'GAP IDENTIFIED' : `PROFICIENCY: ${level}%`}
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 border-x-4 border-b-4 border-x-transparent border-b-foreground" />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export function ProficiencyBar({ label, value, delay, evidence }: { label: string, value: number, delay: number, evidence?: string[] }) {
  return (
    <div className="group">
      <div className="flex justify-between text-sm mb-2.5">
        <span className="font-medium text-foreground/80 group-hover:text-foreground transition-colors">{label}</span>
        <span className="font-mono font-bold text-primary">{formatPercent(value)}</span>
      </div>
      <div className="h-2 w-full bg-muted/50 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          whileInView={{ width: `${value}%` }}
          viewport={{ once: true }}
          transition={{ duration: 1.5, delay, ease: "easeOut" }}
          className="h-full bg-primary relative"
        >
          <div className="absolute inset-0 bg-white/20 w-full" style={{ maskImage: 'linear-gradient(to right, transparent, black)' }} />
        </motion.div>
      </div>
      {evidence && evidence.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          transition={{ delay: delay + 0.5 }}
          className="mt-2 flex flex-wrap gap-2"
        >
          {evidence.map((ev, idx) => (
            <span key={idx} className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded border border-primary/20 flex items-center gap-1 font-medium">
              <CheckCircle2 className="w-3 h-3" /> {ev}
            </span>
          ))}
        </motion.div>
      )}
    </div>
  )
}
