import { motion } from "framer-motion"

export function CareerReadiness() {
  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-1">Readiness Score</h1>
        <p className="text-muted-foreground">Comprehensive analysis of your alignment with target roles.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="p-8 rounded-2xl border border-border bg-card flex flex-col items-center justify-center min-h-[400px]">
          {/* Conceptual Radial Score */}
          <div className="relative w-64 h-64 mb-6">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="8" className="text-muted/20" />
              <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="8" className="text-primary" strokeDasharray="282.7" strokeDashoffset="45.2" strokeLinecap="round" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-5xl font-black tracking-tighter">84</span>
              <span className="text-sm font-medium text-muted-foreground uppercase tracking-widest mt-1">Score</span>
            </div>
          </div>
          <p className="text-center text-muted-foreground max-w-sm">
            Your profile strongly aligns with <strong className="text-foreground">Frontend Engineer</strong>. Address 2 skill gaps to reach 90%+.
          </p>
        </div>

        <div className="space-y-6">
          <h2 className="text-xl font-semibold">Score Dimensions</h2>
          
          <DimensionBar label="Technical Skills" score={88} />
          <DimensionBar label="Domain Knowledge" score={92} />
          <DimensionBar label="Experience" score={75} />
          <DimensionBar label="Communication" score={95} />
          <DimensionBar label="Market Alignment" score={80} />
          <DimensionBar label="Project Readiness" score={70} />
        </div>
      </div>
    </div>
  )
}

function DimensionBar({ label, score }: { label: string, score: number }) {
  return (
    <div>
      <div className="flex justify-between text-sm font-medium mb-1">
        <span>{label}</span>
        <span>{score}%</span>
      </div>
      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 1, delay: 0.2 }}
          className="h-full bg-primary rounded-full"
        />
      </div>
    </div>
  )
}
