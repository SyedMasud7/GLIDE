import { motion } from "framer-motion"
import { CheckCircle2, AlertCircle, FileText, UploadCloud, RefreshCw, Layers } from "lucide-react"

export function ResumeIntelligence() {
  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto min-h-full relative z-0">
      <header className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 text-primary font-mono text-xs tracking-widest font-semibold mb-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 w-max"
          >
            <FileText className="w-3.5 h-3.5" /> NLP PARSING ENGINE
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-4xl font-bold tracking-tight mb-2"
          >
            Resume Intelligence
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-muted-foreground max-w-xl text-sm"
          >
            Semantic analysis of your uploaded profile. We extract hidden context and map it against live market demands.
          </motion.p>
        </div>
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
        >
          <button className="px-6 py-2.5 bg-background hover:bg-muted text-foreground border border-border rounded-full font-bold transition-all shadow-sm flex items-center gap-2">
            <UploadCloud className="w-4 h-4" /> Re-Scan Document
          </button>
        </motion.div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8">
        
        {/* Left: Document Parsing Vis */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="md:col-span-8 space-y-6"
        >
          <div className="level-3 rounded-2xl overflow-hidden relative shadow-sm h-full p-8 border border-border">
            
            <div className="flex items-center justify-between mb-8">
               <h2 className="text-sm font-semibold tracking-wide uppercase flex items-center gap-2">
                <Layers className="w-4 h-4 text-primary" /> Extracted Entities
              </h2>
              <div className="flex items-center gap-2 text-xs font-mono text-emerald-500 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                <RefreshCw className="w-3 h-3 animate-spin" /> Parsed Successfully
              </div>
            </div>

            <div className="space-y-10 relative">
              {/* Connecting Line for Timeline */}
              <div className="absolute left-6 top-8 bottom-0 w-px bg-border -z-10" />

              <div className="relative">
                <div className="absolute -left-[5px] top-1.5 w-3 h-3 rounded-full bg-primary" />
                <div className="pl-12">
                  <h3 className="text-xs font-bold text-muted-foreground tracking-widest uppercase mb-4">Inferred Roles</h3>
                  <div className="flex flex-wrap gap-3">
                    <span className="px-4 py-2 rounded-xl bg-primary/10 border border-primary/20 text-primary text-sm font-bold">Software Engineer</span>
                    <span className="px-4 py-2 rounded-xl bg-primary/10 border border-primary/20 text-primary text-sm font-bold">Frontend Developer</span>
                  </div>
                </div>
              </div>
              
              <div className="relative">
                <div className="absolute -left-[5px] top-1.5 w-3 h-3 rounded-full bg-muted border-2 border-primary" />
                <div className="pl-12">
                  <h3 className="text-xs font-bold text-muted-foreground tracking-widest uppercase mb-4">Identified Technical Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {["React", "TypeScript", "Node.js", "Python", "Data Analysis", "Communication"].map((skill, i) => (
                      <motion.span 
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.5 + (i * 0.1) }}
                        key={skill} 
                        className="px-3 py-1.5 rounded-lg border border-border bg-card text-sm text-foreground hover:bg-muted transition-colors cursor-default"
                      >
                        {skill}
                      </motion.span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="relative">
                <div className="absolute -left-[5px] top-1.5 w-3 h-3 rounded-full bg-muted border-2 border-primary" />
                <div className="pl-12">
                  <h3 className="text-xs font-bold text-muted-foreground tracking-widest uppercase mb-4">Experience Timeline</h3>
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl border border-border bg-card">
                      <div className="font-bold mb-1">Software Engineering Intern</div>
                      <div className="text-xs text-muted-foreground font-mono">TechCorp Inc. • Summer 2025</div>
                    </div>
                    <div className="p-4 rounded-xl border border-border bg-card">
                      <div className="font-bold mb-1">Computer Science B.S.</div>
                      <div className="text-xs text-muted-foreground font-mono">University • 2022 - 2026</div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </motion.div>

        {/* Right: Insights */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="md:col-span-4 space-y-6 flex flex-col"
        >
          <div className="level-3 rounded-2xl p-6 border border-emerald-500/20 bg-emerald-500/5 shadow-sm relative overflow-hidden">
            <h3 className="text-sm font-bold tracking-widest text-emerald-500 uppercase mb-5 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" /> Structural Strengths
            </h3>
            <ul className="text-sm space-y-3">
              <li className="flex items-start gap-2 text-foreground/90">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                Strong frontend technology stack alignment.
              </li>
              <li className="flex items-start gap-2 text-foreground/90">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                Clear chronological internship progression.
              </li>
              <li className="flex items-start gap-2 text-foreground/90">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                Action-oriented bullet points detected.
              </li>
            </ul>
          </div>

          <div className="level-3 rounded-2xl p-6 border border-amber-500/20 bg-amber-500/5 shadow-sm relative overflow-hidden flex-1 flex flex-col">
            <h3 className="text-sm font-bold tracking-widest text-amber-500 uppercase mb-5 flex items-center gap-2">
              <AlertCircle className="w-4 h-4" /> Keyword Gaps
            </h3>
            <ul className="text-sm space-y-3 flex-1">
              <li className="flex items-start gap-2 text-foreground/90">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                No mention of Cloud Infrastructure (AWS/GCP).
              </li>
              <li className="flex items-start gap-2 text-foreground/90">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                Testing frameworks (Jest/Cypress) absent.
              </li>
              <li className="flex items-start gap-2 text-foreground/90">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                CI/CD pipeline terminology missing.
              </li>
            </ul>
            <button className="mt-8 text-xs font-bold uppercase tracking-widest bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-500 px-4 py-3 rounded-xl hover:bg-amber-500/20 transition-colors w-full">
              Generate ATS Optimized Version
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
