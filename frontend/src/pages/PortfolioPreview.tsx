import { motion } from "framer-motion"
import { ArrowLeft, ExternalLink, Monitor, Smartphone } from "lucide-react"
import { Link, useSearchParams } from "react-router-dom"
import { useState, useEffect } from "react"
import { useAuth } from "../lib/auth"
import type { UserProfile } from "../lib/auth"
import { loadProjects } from "../lib/data/portfolio"
import type { Project } from "../lib/data/portfolio"

export function PortfolioPreview() {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop')
  const { profile, individualSession } = useAuth()
  const userProfile = profile as UserProfile
  const accountId = individualSession?.accountId || 'default';
  
  const [searchParams] = useSearchParams()
  const projectId = searchParams.get('id')

  const [projects, setProjects] = useState<Project[]>([])

  useEffect(() => {
    setProjects(loadProjects(accountId, userProfile))
  }, [accountId, userProfile])

  return (
    <div className="flex flex-col h-full bg-background relative z-0">
      
      {/* Header */}
      <header className="flex-none px-6 py-4 border-b border-border bg-card flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <Link to="/portfolio" className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-muted transition-colors text-muted-foreground">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="text-xs font-bold tracking-widest text-muted-foreground uppercase mb-0.5">Preview Mode</div>
            <h1 className="text-sm font-bold flex items-center gap-2">masud.glide.page <ExternalLink className="w-3 h-3 text-muted-foreground" /></h1>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-muted p-1 rounded-xl">
          <button 
            onClick={() => setDevice('desktop')}
            className={`p-2 rounded-lg transition-colors ${device === 'desktop' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            <Monitor className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setDevice('mobile')}
            className={`p-2 rounded-lg transition-colors ${device === 'mobile' ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            <Smartphone className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <Link to={`/portfolio/edit${projectId ? `?id=${projectId}` : ''}`} className="px-4 py-2 bg-muted text-foreground rounded-lg text-sm font-semibold hover:bg-muted/80 transition-colors">
            Edit
          </Link>
          <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-bold hover:bg-primary/90 transition-colors shadow-sm shadow-primary/20">
            Publish Changes
          </button>
        </div>
      </header>

      {/* Main Content - iframe simulator */}
      <div className="flex-1 overflow-y-auto bg-muted/30 p-8 flex justify-center">
        <motion.div 
          layout
          className={`bg-background border border-border shadow-2xl rounded-b-lg overflow-hidden transition-all duration-500 ease-in-out ${
            device === 'desktop' ? 'w-full max-w-[1200px] h-[800px] rounded-t-xl' : 'w-[375px] h-[812px] rounded-t-[3rem] border-8 border-foreground/10'
          }`}
        >
          {/* Simulated Site Header */}
          <div className="p-6 border-b border-border flex justify-between items-center">
            <div className="font-black text-xl tracking-tighter">{userProfile.name}</div>
            <nav className="flex gap-6 text-sm font-medium text-muted-foreground">
              <a href="#" className="text-foreground">Work</a>
              <a href="#" className="hover:text-foreground">About</a>
              <a href="#" className="hover:text-foreground">Resume</a>
            </nav>
          </div>

          {/* Simulated Site Content */}
          <div className="p-12 md:p-20 max-w-4xl mx-auto overflow-y-auto h-full pb-32">
            <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight">
              {userProfile.targetCareer || "Professional"} specializing in {userProfile.careerDomain || "their field"}.
            </h1>
            <p className="text-xl text-muted-foreground mb-12 max-w-2xl">
              I build high-performance solutions and deliver results.
            </p>

            <div className="grid md:grid-cols-2 gap-8">
              {projects.map((p, idx) => (
                <div key={p.id} className="group cursor-pointer flex flex-col h-full">
                  <div className="aspect-video bg-muted rounded-2xl mb-4 border border-border overflow-hidden relative shrink-0">
                    <div className={`absolute inset-0 bg-gradient-to-br ${idx % 2 === 0 ? 'from-primary/20' : 'from-emerald-500/20'} to-transparent mix-blend-overlay`} />
                    <div className="absolute bottom-4 right-4 w-10 h-10 bg-background rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg">
                       <ExternalLink className="w-4 h-4" />
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap gap-2 mb-3">
                    {p.category && (
                      <span className="text-[10px] font-bold tracking-widest uppercase text-primary bg-primary/10 px-2 py-1 rounded">
                        {p.category}
                      </span>
                    )}
                    {p.date && (
                      <span className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground bg-muted px-2 py-1 rounded">
                        {p.date}
                      </span>
                    )}
                  </div>
                  
                  <h3 className="text-xl font-bold mb-1">{p.title}</h3>
                  
                  {p.role && (
                    <div className="text-sm font-semibold text-foreground/80 mb-2">
                      Role: {p.role}
                    </div>
                  )}
                  
                  <p className="text-muted-foreground text-sm mb-4 flex-grow">{p.description}</p>
                  
                  {p.outcomes && (
                    <div className="bg-muted/50 rounded-xl p-4 mb-4">
                      <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-1">Key Outcomes</div>
                      <div className="text-sm text-foreground/90">{p.outcomes}</div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 mt-auto">
                    {p.tech.map((t) => (
                      <span key={t} className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground bg-muted border border-border px-2 py-1 rounded">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
