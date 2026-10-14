import { motion } from "framer-motion"
import { Sparkles, Globe, ChevronRight } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../lib/useAuth"
import type { UserProfile } from "../lib/auth"
import { createProject } from "../lib/data/portfolio"

export function PortfolioStudio() {
  const { profile, individualSession } = useAuth()
  const userProfile = profile as UserProfile
  const domainSkills = userProfile.skills?.length ? userProfile.skills : ["core", "systems"]
  const navigate = useNavigate()

  const handleCreate = (type: 'blueprint' | 'import') => {
    const accountId = individualSession?.accountId || 'default';
    const newProject = createProject(accountId, userProfile, type);
    navigate(`/portfolio/edit?id=${newProject.id}`);
  };

  return (
    <div className="p-6 md:p-8 max-w-[1200px] mx-auto min-h-full">
      <header className="mb-10 text-center">
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-bold tracking-widest border border-primary/20 mb-6 uppercase"
        >
          <Sparkles className="w-4 h-4" /> AI Project Generation
        </motion.div>
        <motion.h1 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-4xl md:text-5xl font-black mb-4"
        >
          Start a New Project
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-muted-foreground max-w-xl mx-auto"
        >
          Generate a tailored case study from an existing repository, or let GLIDE create a project blueprint to fill your skill gaps.
        </motion.p>
      </header>

      <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto mt-12">
        <motion.button 
          onClick={() => handleCreate('import')}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="level-3 p-8 rounded-[2rem] border border-border hover:border-primary/50 text-left transition-all group flex flex-col h-[300px]"
        >
          <div className="w-16 h-16 rounded-2xl bg-foreground text-background flex items-center justify-center mb-6 shadow-lg">
            <Globe className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold mb-3">Import Repository</h2>
          <p className="text-muted-foreground text-sm flex-1">
            Connect a GitHub repository. GLIDE will analyze the code, extract the tech stack, and auto-generate a compelling case study.
          </p>
          <div className="flex items-center gap-2 text-primary font-bold text-sm mt-4 group-hover:translate-x-2 transition-transform">
            Connect GitHub <ChevronRight className="w-4 h-4" />
          </div>
        </motion.button>

        <motion.button 
          onClick={() => handleCreate('blueprint')}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="level-3 p-8 rounded-[2rem] border border-primary/30 bg-primary/5 hover:bg-primary/10 text-left transition-all group flex flex-col h-[300px] shadow-[0_0_40px_rgba(59,130,246,0.1)] relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-48 h-48 bg-primary/20 blur-[50px] rounded-full pointer-events-none" />
          
          <div className="w-16 h-16 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center mb-6 shadow-lg relative z-10">
            <Sparkles className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold mb-3 relative z-10">Generate Blueprint</h2>
          <p className="text-primary/80 text-sm flex-1 relative z-10">
            Based on your <strong>{domainSkills[0] || "core"}</strong> and <strong>{domainSkills[2] || "systems"}</strong> gaps, GLIDE will design a custom project blueprint for you to build and showcase.
          </p>
          <div className="flex items-center gap-2 text-primary font-bold text-sm mt-4 group-hover:translate-x-2 transition-transform relative z-10">
            Start Generation <ChevronRight className="w-4 h-4" />
          </div>
        </motion.button>
      </div>
    </div>
  )
}
