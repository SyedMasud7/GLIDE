import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Save, ArrowLeft, Image as ImageIcon, AlignLeft, Type, Link as LinkIcon, Eye, Plus, Trash2 } from "lucide-react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { useAuth } from "../lib/auth"
import type { UserProfile } from "../lib/auth"
import { loadProjects, saveProjects } from "../lib/data/portfolio"
import type { Project } from "../lib/data/portfolio"

export function PortfolioEdit() {
  const { profile, individualSession } = useAuth()
  const userProfile = profile as UserProfile
  const accountId = individualSession?.accountId || 'default';
  
  const [searchParams] = useSearchParams()
  const projectId = searchParams.get('id')
  const navigate = useNavigate()

  const [projects, setProjects] = useState<Project[]>([])
  const [project, setProject] = useState<Project | null>(null)
  
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [content, setContent] = useState("")
  const [tech, setTech] = useState<string[]>([])
  
  // New flexible fields
  const [category, setCategory] = useState("Case Study")
  const [role, setRole] = useState("")
  const [date, setDate] = useState("")
  const [outcomes, setOutcomes] = useState("")
  const [status, setStatus] = useState<"Draft" | "Published">("Draft")
  
  const [isSaved, setIsSaved] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    const allProjects = loadProjects(accountId, userProfile)
    setProjects(allProjects)
    
    if (projectId) {
      const p = allProjects.find(x => x.id === projectId)
      if (p) {
        setProject(p)
        setTitle(p.title || "")
        setDescription(p.description || "")
        setContent(p.content || "")
        setTech(p.tech || [])
        setCategory(p.category || "Case Study")
        setRole(p.role || "")
        setDate(p.date || "")
        setOutcomes(p.outcomes || "")
        setStatus(p.status || "Draft")
      }
    } else if (allProjects.length > 0) {
      navigate(`/portfolio/edit?id=${allProjects[0].id}`)
    }
  }, [projectId, accountId, userProfile, navigate])

  const handleSave = () => {
    if (!project) return;
    
    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    
    setError("");
    setIsSaving(true);
    
    const updatedProject: Project = { 
      ...project, 
      title, 
      description, 
      content, 
      tech,
      category,
      role,
      date,
      outcomes,
      status
    };
    
    const updatedProjects = projects.map(p => p.id === project.id ? updatedProject : p);
    saveProjects(accountId, updatedProjects);
    setProject(updatedProject);
    setProjects(updatedProjects);
    
    // Simulate network delay for realistic feel
    setTimeout(() => {
      setIsSaving(false);
      setIsSaved(true);
    }, 600)
  }

  const handleDelete = () => {
    if (!project) return;
    if (window.confirm(`Are you sure you want to delete "${project.title}"?`)) {
      const updatedProjects = projects.filter(p => p.id !== project.id);
      saveProjects(accountId, updatedProjects);
      navigate('/portfolio');
    }
  }

  const addTech = () => {
    const newTech = prompt("Enter new skill/tech:");
    if (newTech && newTech.trim()) {
      setTech([...tech, newTech.trim()]);
      setIsSaved(false);
    }
  }

  const removeTech = (t: string) => {
    setTech(tech.filter(x => x !== t));
    setIsSaved(false);
  }

  if (!project) return <div className="p-8 text-center text-muted-foreground">Loading...</div>

  return (
    <div className="flex flex-col h-full bg-background relative z-0">
      
      {/* Header */}
      <header className="flex-none px-6 py-4 border-b border-border bg-card flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <Link to="/portfolio" className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-muted transition-colors text-muted-foreground">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="text-xs font-bold tracking-widest text-muted-foreground uppercase mb-0.5">Editing Case Study</div>
            <h1 className="text-sm font-bold truncate max-w-[200px]">{title || 'Untitled'}</h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {error && <span className="text-destructive text-sm font-medium mr-2">{error}</span>}
          <Link to={`/portfolio/preview?id=${project.id}`} className="px-4 py-2 bg-muted text-foreground rounded-lg text-sm font-semibold hover:bg-muted/80 transition-colors flex items-center gap-2">
            <Eye className="w-4 h-4" /> Preview
          </Link>
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-2 ${isSaved ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-foreground text-background hover:bg-foreground/90'} ${isSaving ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <Save className="w-4 h-4" /> {isSaving ? "Saving..." : (isSaved ? "Saved" : "Save Changes")}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
        
        {/* Editor sidebar */}
        <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-border bg-card/50 overflow-y-auto p-4 flex flex-row md:flex-col gap-2 overflow-x-auto shrink-0">
          <div className="text-xs font-bold tracking-widest text-muted-foreground uppercase mb-2 px-2 hidden md:block">Blocks</div>
          
          <button className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors text-sm font-medium text-foreground/80 hover:text-foreground text-left whitespace-nowrap">
            <Type className="w-4 h-4 text-primary" /> Title & Meta
          </button>
          <button className="flex items-center gap-3 p-3 rounded-xl bg-muted transition-colors text-sm font-medium text-foreground text-left whitespace-nowrap">
            <AlignLeft className="w-4 h-4 text-emerald-500" /> Summary Text
          </button>
          <button className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors text-sm font-medium text-foreground/80 hover:text-foreground text-left whitespace-nowrap">
            <ImageIcon className="w-4 h-4 text-amber-500" /> Image Gallery
          </button>
          <button className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors text-sm font-medium text-foreground/80 hover:text-foreground text-left whitespace-nowrap">
            <LinkIcon className="w-4 h-4 text-blue-500" /> External Links
          </button>
        </div>

        {/* Canvas */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-12 bg-muted/30">
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-3xl mx-auto space-y-6"
          >
            <div className="level-3 p-6 md:p-8 rounded-2xl border border-border shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <input 
                  type="text" 
                  value={title}
                  onChange={e => { setTitle(e.target.value); setIsSaved(false); }}
                  placeholder="Portfolio Item Title *" 
                  className="w-full text-3xl md:text-4xl font-black bg-transparent border-none outline-none placeholder:text-muted-foreground/30"
                />
              </div>
              <input 
                type="text" 
                value={description}
                onChange={e => { setDescription(e.target.value); setIsSaved(false); }}
                placeholder="Short Description" 
                className="w-full text-base md:text-lg text-muted-foreground bg-transparent border-none outline-none placeholder:text-muted-foreground/30 mb-6"
              />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest block mb-1">Category / Type</label>
                  <input 
                    type="text" 
                    value={category}
                    onChange={e => { setCategory(e.target.value); setIsSaved(false); }}
                    placeholder="e.g. Case Study, Initiative..."
                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest block mb-1">Role</label>
                  <input 
                    type="text" 
                    value={role}
                    onChange={e => { setRole(e.target.value); setIsSaved(false); }}
                    placeholder="e.g. Lead, Contributor..."
                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest block mb-1">Date / Duration</label>
                  <input 
                    type="text" 
                    value={date}
                    onChange={e => { setDate(e.target.value); setIsSaved(false); }}
                    placeholder="e.g. Q3 2023..."
                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest block mb-1">Status</label>
                  <select 
                    value={status}
                    onChange={e => { setStatus(e.target.value as "Draft" | "Published"); setIsSaved(false); }}
                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Published">Published</option>
                  </select>
                </div>
              </div>
              
              <div className="mb-6">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest block mb-2">Skills / Tools</label>
                <div className="flex flex-wrap gap-2">
                {tech.map((t, idx) => (
                  <span key={idx} className="px-3 py-1 bg-muted rounded-full text-xs font-semibold text-muted-foreground border border-border flex items-center gap-2 group cursor-pointer" onClick={() => removeTech(t)}>
                    {t}
                    <span className="opacity-0 group-hover:opacity-100">&times;</span>
                  </span>
                ))}
                <button onClick={addTech} className="px-3 py-1 bg-background rounded-full text-xs font-semibold text-primary border border-primary/30 border-dashed hover:bg-primary/5 transition-colors">
                  + Add Tag
                </button>
                </div>
              </div>
            </div>

            <div className="level-3 p-6 md:p-8 rounded-2xl border border-border shadow-sm">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest block mb-2">Key Outcomes</label>
              <textarea 
                rows={3}
                value={outcomes}
                onChange={e => { setOutcomes(e.target.value); setIsSaved(false); }}
                placeholder="What were the measurable results or key takeaways?"
                className="w-full text-base leading-relaxed text-foreground bg-background border border-border rounded-xl p-4 outline-none resize-y"
              />
            </div>

            <div className="level-3 p-6 md:p-8 rounded-2xl border border-primary/30 shadow-[0_0_20px_rgba(59,130,246,0.05)] relative">
              <div className="absolute -left-3 top-8 w-1 h-8 bg-primary rounded-r-full" />
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-widest block mb-2">Detailed Content</label>
              <textarea 
                rows={8}
                value={content}
                onChange={e => { setContent(e.target.value); setIsSaved(false); }}
                placeholder="Write your detailed case study, analysis, or project specifics here..."
                className="w-full text-base leading-relaxed text-foreground bg-transparent border-none outline-none resize-y min-h-[200px]"
              />
            </div>
            
            <div className="flex gap-4">
              <button className="flex-1 py-4 md:py-6 rounded-2xl border-2 border-dashed border-border text-muted-foreground hover:bg-muted hover:text-foreground hover:border-border/80 transition-all flex flex-col items-center justify-center gap-2">
                <Plus className="w-5 h-5 md:w-6 md:h-6" />
                <span className="font-semibold text-sm md:text-base">Add New Block</span>
              </button>
              <button onClick={handleDelete} className="w-16 md:w-24 rounded-2xl border border-destructive/30 text-destructive hover:bg-destructive/10 transition-colors flex flex-col items-center justify-center gap-2">
                <Trash2 className="w-5 h-5 md:w-6 md:h-6" />
                <span className="font-semibold text-xs md:text-sm">Delete</span>
              </button>
            </div>
          </motion.div>
        </div>

      </div>
    </div>
  )
}
