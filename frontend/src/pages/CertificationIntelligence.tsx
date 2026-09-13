import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Award, ShieldCheck, ExternalLink, Bookmark, BookmarkCheck, X, Loader2, RefreshCw } from "lucide-react"
import { useAuth } from "../lib/auth"
import { loadCertificationState, saveCertificationState } from "../lib/data/certifications"
import type { Certification, CertificationState } from "../lib/data/certifications"

export function CertificationIntelligence() {
  const { individualProfile, individualSession } = useAuth()
  const accountId = individualSession?.accountId || individualProfile?.name || "demo"
  const domain = individualProfile?.careerDomain || "Technology"
  const targetCareer = individualProfile?.targetCareer || "Frontend Engineer"

  const [state, setState] = useState<CertificationState>({ certifications: [] })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Simulate network delay for demo
    setIsLoading(true)
    const timer = setTimeout(() => {
      setState(loadCertificationState(accountId, domain, targetCareer))
      setIsLoading(false)
    }, 800)
    return () => clearTimeout(timer)
  }, [accountId, domain, targetCareer])

  const handleUpdateStatus = (certId: string, status: Certification["status"]) => {
    setState(prev => {
      const updated = {
        certifications: prev.certifications.map(c => 
          c.id === certId ? { ...c, status } : c
        )
      }
      saveCertificationState(accountId, updated)
      return updated
    })
  }

  const handleReset = () => {
    setIsLoading(true)
    // wipe local storage to get fresh ones
    localStorage.removeItem(`glide_certs_${accountId}`)
    setTimeout(() => {
      setState(loadCertificationState(accountId, domain, targetCareer))
      setIsLoading(false)
    }, 600)
  }

  const visibleCerts = state.certifications.filter(c => c.status !== 'dismissed')

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto min-h-full relative z-0">
      
      {/* Background Depth */}
      <div className="absolute top-1/4 left-0 w-[500px] h-[500px] bg-primary/5 blur-[120px] rounded-full pointer-events-none -z-10" />

      <header className="mb-10 flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 text-primary font-mono text-xs tracking-widest font-semibold mb-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 w-max"
          >
            <ShieldCheck className="w-3.5 h-3.5" /> VERIFIED CREDENTIALS
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-4xl font-bold tracking-tight mb-2"
          >
            Certification Intelligence
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-muted-foreground max-w-xl text-sm"
          >
            Targeted certification recommendations ranked by ROI, market demand, and your specific skill gaps for {targetCareer}.
          </motion.p>
        </div>
        
        {!isLoading && visibleCerts.length === 0 && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium border border-border rounded-lg bg-card hover:bg-muted transition-colors"
          >
            <RefreshCw className="w-4 h-4" /> Reset Recommendations
          </motion.button>
        )}
      </header>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin mb-4 text-primary" />
          <p className="text-sm font-medium">Analyzing certification ROI for {targetCareer}...</p>
          <p className="text-xs opacity-60 mt-1">Simulated Market Intelligence</p>
        </div>
      ) : visibleCerts.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center py-20 text-center border border-border border-dashed rounded-3xl bg-card/50"
        >
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
            <Award className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-bold mb-2">No active recommendations</h3>
          <p className="text-muted-foreground text-sm max-w-md">
            You have dismissed all certification recommendations for {targetCareer}. Check back later or reset your preferences.
          </p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
            {visibleCerts.map((cert) => (
              <motion.div 
                layout
                key={cert.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.2 }}
                className={`level-3 rounded-[2rem] p-6 border relative overflow-hidden flex flex-col
                  ${cert.status === 'highly-recommended' ? 'border-primary/50 bg-primary/5 shadow-[0_0_30px_rgba(59,130,246,0.1)]' : 'border-border bg-card'}
                `}
              >
                {cert.status === 'highly-recommended' && (
                  <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 blur-[40px] rounded-full pointer-events-none" />
                )}
                
                <div className="flex justify-between items-start mb-6 relative z-10">
                  <div className="w-12 h-12 rounded-xl bg-background border border-border flex items-center justify-center shrink-0 shadow-sm">
                    <Award className={`w-6 h-6 ${cert.status === 'highly-recommended' ? 'text-primary' : 'text-foreground'}`} />
                  </div>
                  
                  <div className="flex items-start gap-4">
                    <div className="flex flex-col items-end">
                      <span className="text-2xl font-black font-mono tracking-tighter">{cert.matchScore}%</span>
                      <span className="text-[9px] font-bold tracking-widest text-muted-foreground uppercase">ROI Score</span>
                    </div>
                    
                    <div className="flex flex-col gap-1 -mt-1 -mr-2">
                      <button 
                        onClick={() => handleUpdateStatus(cert.id, 'dismissed')}
                        className="p-2 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                        title="Dismiss recommendation"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mb-4 relative z-10">
                  <div className="text-xs font-bold tracking-widest text-muted-foreground uppercase mb-1">{cert.provider}</div>
                  <h2 className="text-lg font-bold leading-tight">{cert.title}</h2>
                </div>

                <div className="flex flex-wrap gap-2 mb-6 relative z-10">
                  <span className={`px-2.5 py-1 text-xs font-semibold rounded-md border ${
                    cert.status === 'highly-recommended' || cert.status === 'recommended' || cert.status === 'saved'
                      ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                      : 'bg-muted text-muted-foreground border-border'
                  }`}>
                    {cert.impact}
                  </span>
                  <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-muted text-muted-foreground border border-border">
                    {cert.timeEstimate}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-background border border-border mb-6 flex-1 relative z-10 shadow-sm">
                  <div className="text-[10px] font-bold tracking-widest text-primary uppercase mb-2">Why this matters</div>
                  <p className="text-sm text-foreground/80 leading-relaxed">{cert.why}</p>
                </div>

                <div className="flex items-center gap-3 relative z-10 mt-auto">
                  <button 
                    onClick={() => handleUpdateStatus(cert.id, cert.status === 'saved' ? 'highly-recommended' : 'saved')}
                    className={`p-3 rounded-xl border flex items-center justify-center transition-colors ${
                      cert.status === 'saved' 
                        ? 'bg-primary/10 border-primary/30 text-primary' 
                        : 'bg-background border-border text-muted-foreground hover:text-foreground hover:bg-muted'
                    }`}
                    title={cert.status === 'saved' ? "Unsave" : "Save"}
                  >
                    {cert.status === 'saved' ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
                  </button>
                  <button className={`flex-1 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-sm
                    ${cert.status === 'highly-recommended' || cert.status === 'saved'
                      ? 'bg-primary text-primary-foreground hover:bg-primary/90' 
                      : 'bg-foreground text-background hover:bg-foreground/90'}
                  `}>
                    View Details <ExternalLink className="w-4 h-4" />
                  </button>
                </div>
                
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
