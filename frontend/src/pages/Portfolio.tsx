import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Briefcase, LayoutTemplate, Link as LinkIcon, Plus, Eye, Code, ExternalLink } from "lucide-react"
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "../lib/auth"
import type { UserProfile } from "../lib/auth"
import { loadProjects, createProject } from "../lib/data/portfolio"
import type { Project } from "../lib/data/portfolio"

export function Portfolio() {
  const { profile, individualSession } = useAuth()
  const userProfile = profile as UserProfile
  const accountId = individualSession?.accountId || 'default';
  const navigate = useNavigate();
  
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    setProjects(loadProjects(accountId, userProfile));
  }, [accountId, userProfile]);

  const handleCreateNew = () => {
    const newProj = createProject(accountId, userProfile, 'blueprint');
    navigate(`/portfolio/edit?id=${newProj.id}`);
  };

  const readinessScore = projects.length === 0 ? 0 : Math.min(100, Math.round(
    (projects.length * 15) + 
    projects.reduce((acc, p) => acc + (p.status === 'Published' ? 10 : 0) + (p.content.length > 50 ? 10 : 0) + (p.tech.length > 2 ? 5 : 0) + (p.outcomes ? 5 : 0), 0)
  ));

  return (
    <div className="p-6 md:p-8 max-w-[1400px] mx-auto min-h-full relative z-0">
      
      {/* Background Depth */}
      <div className="absolute top-0 right-1/4 w-[400px] h-[400px] bg-primary/5 blur-[120px] rounded-full pointer-events-none -z-10" />

      <header className="mb-10 flex flex-col md:flex-row justify-between items-end gap-6">
        <div>
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 text-primary font-mono text-xs tracking-widest font-semibold mb-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 w-max"
          >
            <Briefcase className="w-3.5 h-3.5" /> PORTFOLIO STUDIO
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-4xl font-bold tracking-tight mb-2"
          >
            Your Portfolio
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-muted-foreground max-w-xl text-sm"
          >
            Manage your projects, generated case studies, and live portfolio site. All connected to your GLIDE skill matrix.
          </motion.p>
        </div>
        <div className="flex gap-3">
          <Link to="/portfolio/preview" className="px-4 py-2 bg-muted text-foreground border border-border rounded-xl text-sm font-medium hover:bg-muted/80 transition-colors flex items-center gap-2">
            <Eye className="w-4 h-4" /> Preview Site
          </Link>
          <button onClick={handleCreateNew} className="px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-bold hover:bg-primary/90 transition-colors flex items-center gap-2 shadow-sm shadow-primary/20">
            <Plus className="w-4 h-4" /> New Item
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        
        {/* Left Col: Projects */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-8 flex flex-col gap-6"
        >
          {projects.map((project) => (
            <div key={project.id} className="level-3 rounded-2xl p-6 border border-border hover:border-border/80 transition-colors relative group">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <h2 className="text-xl font-bold">{project.title}</h2>
                    <span className={`px-2 py-0.5 text-[10px] font-bold tracking-widest uppercase rounded ${
                      project.status === 'Published' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-muted text-muted-foreground border border-border'
                    }`}>
                      {project.status}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{project.description}</p>
                </div>
                <button className="w-8 h-8 flex items-center justify-center rounded-lg bg-background border border-border hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
                  <Code className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-2 mb-6">
                {project.tech.map(t => (
                  <span key={t} className="px-2.5 py-1 text-xs font-semibold rounded-md bg-muted text-muted-foreground border border-border">
                    {t}
                  </span>
                ))}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-border">
                <div className="text-xs text-muted-foreground flex items-center gap-2">
                  <Eye className="w-3.5 h-3.5" /> {project.views} Views
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                   <button onClick={() => navigate(`/portfolio/edit?id=${project.id}`)} className="text-xs font-semibold text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-lg hover:bg-muted transition-colors">
                     Edit Item
                   </button>
                </div>
              </div>
            </div>
          ))}
        </motion.div>
        
        {/* Right Col: Site Settings */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-4 flex flex-col gap-6"
        >
          {/* Readiness Indicator */}
          <div className="level-3 rounded-[2rem] p-6 border border-border">
            <h2 className="text-sm font-bold tracking-widest text-muted-foreground mb-4 uppercase flex items-center gap-2">
              <Briefcase className="w-4 h-4" /> Portfolio Readiness
            </h2>
            <div className="flex items-end gap-2 mb-2">
              <div className="text-4xl font-black">{readinessScore}%</div>
            </div>
            <div className="w-full h-2 bg-muted rounded-full overflow-hidden mb-4">
              <div className="h-full bg-primary rounded-full transition-all duration-1000" style={{ width: `${readinessScore}%` }} />
            </div>
            <p className="text-xs text-muted-foreground">
              Simulated readiness based on item completeness, skills evidence, and status.
            </p>
          </div>

          <div className="level-3 rounded-[2rem] p-6 border border-border sticky top-6">
            <h2 className="text-sm font-bold tracking-widest text-muted-foreground mb-6 uppercase flex items-center gap-2">
              <LayoutTemplate className="w-4 h-4" /> Public Site
            </h2>
            
            <div className="p-4 rounded-xl bg-background border border-border mb-6">
              <div className="text-xs text-muted-foreground mb-1">Live URL</div>
              <a href="#" className="text-sm font-medium text-primary hover:underline flex items-center gap-2">
                masud.glide.page <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="space-y-4 mb-8">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-foreground/80">Theme</span>
                <span className="text-xs font-mono bg-muted px-2 py-1 rounded">Minimal Dark</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-foreground/80">Custom Domain</span>
                <button className="text-xs font-semibold text-primary">Connect</button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-foreground/80">Analytics</span>
                <span className="text-xs font-mono bg-emerald-500/10 text-emerald-500 px-2 py-1 rounded">Active</span>
              </div>
            </div>

            <button className="w-full py-2.5 bg-background border border-border hover:bg-muted text-foreground rounded-xl font-medium transition-colors flex items-center justify-center gap-2 text-sm">
              <LinkIcon className="w-4 h-4" /> Copy Link
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
