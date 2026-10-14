import { useState, useEffect, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Search, X, Briefcase, Map, Target, Zap, LayoutDashboard, ChevronRight } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../../lib/useAuth"

export function GlobalSearch({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) {
  const [query, setQuery] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const { activePortal } = useAuth()

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus()
      }, 100)
    }
  }, [isOpen])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [onClose])

  const individualResults = [
    { title: "Command Center", url: "/dashboard", icon: <LayoutDashboard className="w-4 h-4" />, category: "Core" },
    { title: "Career Explorer", url: "/career", icon: <Briefcase className="w-4 h-4" />, category: "Intelligence" },
    { title: "Skill Matrix", url: "/skills", icon: <Zap className="w-4 h-4" />, category: "Intelligence" },
    { title: "Course Map", url: "/recommendations", icon: <Map className="w-4 h-4" />, category: "Actions" },
    { title: "Next Best Move", url: "/next-best-move", icon: <Target className="w-4 h-4" />, category: "Actions" },
  ]

  const orgResults = [
    { title: "Command Center", url: "/organisation-portal", icon: <LayoutDashboard className="w-4 h-4" />, category: "Core" },
    { title: "Talent Intelligence", url: "/organisation-portal/talent", icon: <Briefcase className="w-4 h-4" />, category: "Intelligence" },
    { title: "Market Intelligence", url: "/organisation-portal/market", icon: <Target className="w-4 h-4" />, category: "Intelligence" },
    { title: "Talent Gap Radar", url: "/organisation-portal/radar", icon: <Map className="w-4 h-4" />, category: "Strategy" },
    { title: "Future Skill Signals", url: "/organisation-portal/signals", icon: <Zap className="w-4 h-4" />, category: "Strategy" },
  ]

  const results = activePortal === 'organisation' ? orgResults : individualResults
  const filteredResults = query ? results.filter(r => r.title.toLowerCase().includes(query.toLowerCase())) : results

  const handleSelect = (url: string) => {
    navigate(url)
    setQuery("")
    onClose()
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ duration: 0.15 }}
            className="fixed top-[15%] left-1/2 -translate-x-1/2 w-full max-w-2xl z-50 p-4"
          >
            <div className="bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col">
              <div className="flex items-center px-4 py-3 border-b border-border bg-background">
                <Search className="w-5 h-5 text-muted-foreground mr-3" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Search intelligence, pages, tools..."
                  className="flex-1 bg-transparent outline-none border-none text-base placeholder:text-muted-foreground"
                />
                <button onClick={onClose} className="p-1 hover:bg-muted rounded-md text-muted-foreground">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="max-h-[60vh] overflow-y-auto p-2">
                {filteredResults.length > 0 ? (
                  <div className="space-y-1">
                    {filteredResults.map((result, i) => (
                      <button
                        key={i}
                        onClick={() => handleSelect(result.url)}
                        className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-muted/50 transition-colors group text-left"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                            {result.icon}
                          </div>
                          <div>
                            <div className="font-medium text-sm text-foreground">{result.title}</div>
                            <div className="text-xs text-muted-foreground">{result.category}</div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center text-muted-foreground">
                    <Search className="w-8 h-8 mx-auto mb-3 opacity-20" />
                    <p className="text-sm">No results found for "{query}"</p>
                  </div>
                )}
              </div>
              
              <div className="px-4 py-2 border-t border-border bg-muted/20 text-xs text-muted-foreground flex items-center justify-between">
                <div>Navigation shortcuts</div>
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 rounded border border-border bg-background font-mono">↑</kbd> <kbd className="px-1.5 py-0.5 rounded border border-border bg-background font-mono">↓</kbd> to navigate</span>
                  <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 rounded border border-border bg-background font-mono">↵</kbd> to select</span>
                  <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 rounded border border-border bg-background font-mono">esc</kbd> to close</span>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
