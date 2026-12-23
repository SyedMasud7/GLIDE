import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  X,
  Briefcase,
  Map,
  Target,
  Zap,
  LayoutDashboard,
  ChevronRight,
  Flag,
  TrendingUp,
  FileText,
  BarChart,
  Award,
  Activity,
  Route,
  BookOpen,
  LayoutTemplate,
  Sparkles,
  Settings,
  Users,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { organisationPages } from "../../lib/data/organisationPages";
import { useAuth } from "../../lib/useAuth";

export function GlobalSearch({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { activePortal, organisationProfile } = useAuth();
  const pages = organisationPages(organisationProfile);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const individualResults = [
    {
      title: "Command Center",
      url: "/dashboard",
      icon: <LayoutDashboard className="w-4 h-4" />,
      category: "Core",
    },
    { title: "Goals", url: "/goals", icon: <Flag className="w-4 h-4" />, category: "Core" },
    { title: "Analytics", url: "/analytics", icon: <TrendingUp className="w-4 h-4" />, category: "Core" },
    {
      title: "Resume Intelligence",
      url: "/resume",
      icon: <FileText className="w-4 h-4" />,
      category: "Core",
    },
    {
      title: "Career Explorer",
      url: "/career",
      icon: <Briefcase className="w-4 h-4" />,
      category: "Intelligence",
    },
    { title: "Skill Matrix", url: "/skills", icon: <Zap className="w-4 h-4" />, category: "Intelligence" },
    {
      title: "Readiness Score",
      url: "/readiness",
      icon: <Activity className="w-4 h-4" />,
      category: "Intelligence",
    },
    {
      title: "Market Pulse",
      url: "/market",
      icon: <BarChart className="w-4 h-4" />,
      category: "Intelligence",
    },
    {
      title: "Certifications",
      url: "/certifications",
      icon: <Award className="w-4 h-4" />,
      category: "Intelligence",
    },
    {
      title: "Career Simulator",
      url: "/simulator",
      icon: <Activity className="w-4 h-4" />,
      category: "Intelligence",
    },
    { title: "Course Map", url: "/recommendations", icon: <Map className="w-4 h-4" />, category: "Actions" },
    {
      title: "Next Best Move",
      url: "/next-best-move",
      icon: <Target className="w-4 h-4" />,
      category: "Actions",
    },
    { title: "Career Pathways", url: "/pathways", icon: <Route className="w-4 h-4" />, category: "Actions" },
    {
      title: "Learning Roadmap",
      url: "/roadmap",
      icon: <BookOpen className="w-4 h-4" />,
      category: "Actions",
    },
    {
      title: "Portfolio Studio",
      url: "/portfolio",
      icon: <LayoutTemplate className="w-4 h-4" />,
      category: "Actions",
    },
    { title: "AI Copilot", url: "/copilot", icon: <Sparkles className="w-4 h-4" />, category: "Actions" },
    { title: "Settings", url: "/settings", icon: <Settings className="w-4 h-4" />, category: "Account" },
  ];

  const orgResults = [
    {
      title: "Command Center",
      url: "/organisation-portal",
      icon: <LayoutDashboard className="w-4 h-4" />,
      category: "Core",
    },
    {
      title: pages.talent,
      url: "/organisation-portal/talent",
      icon: <Briefcase className="w-4 h-4" />,
      category: "Intelligence",
    },
    {
      title: pages.demand,
      url: "/organisation-portal/demand",
      icon: <Activity className="w-4 h-4" />,
      category: "Intelligence",
    },
    {
      title: pages.workforce,
      url: "/organisation-portal/workforce",
      icon: <Users className="w-4 h-4" />,
      category: "Intelligence",
    },
    {
      title: pages.market,
      url: "/organisation-portal/market",
      icon: <Target className="w-4 h-4" />,
      category: "Intelligence",
    },
    {
      title: pages.radar,
      url: "/organisation-portal/radar",
      icon: <Map className="w-4 h-4" />,
      category: "Strategy",
    },
    {
      title: pages.signals,
      url: "/organisation-portal/signals",
      icon: <Zap className="w-4 h-4" />,
      category: "Strategy",
    },
    {
      title: "AI Copilot",
      url: "/organisation-portal/copilot",
      icon: <Sparkles className="w-4 h-4" />,
      category: "Strategy",
    },
    {
      title: pages.settings,
      url: "/organisation-portal/settings",
      icon: <Settings className="w-4 h-4" />,
      category: "Account",
    },
  ];

  const results = activePortal === "organisation" ? orgResults : individualResults;
  const filteredResults = query
    ? results.filter((r) => r.title.toLowerCase().includes(query.toLowerCase()))
    : results;

  const handleSelect = (url: string) => {
    navigate(url);
    setQuery("");
    setActiveIndex(0);
    onClose();
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || !filteredResults.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((filteredResults.length + activeIndex + step) % filteredResults.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      handleSelect((filteredResults[activeIndex] || filteredResults[0]).url);
    }
  };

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
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={handleInputKeyDown}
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
                        key={result.url}
                        ref={
                          i === activeIndex
                            ? (element) => element?.scrollIntoView({ block: "nearest" })
                            : undefined
                        }
                        onClick={() => handleSelect(result.url)}
                        className={`w-full flex items-center justify-between p-3 rounded-xl hover:bg-muted/50 transition-colors group text-left ${i === activeIndex ? "bg-black/5" : ""}`}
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
                  <span className="flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 rounded border border-border bg-background font-mono">
                      ↑
                    </kbd>{" "}
                    <kbd className="px-1.5 py-0.5 rounded border border-border bg-background font-mono">
                      ↓
                    </kbd>{" "}
                    to navigate
                  </span>
                  <span className="flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 rounded border border-border bg-background font-mono">
                      ↵
                    </kbd>{" "}
                    to select
                  </span>
                  <span className="flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 rounded border border-border bg-background font-mono">
                      esc
                    </kbd>{" "}
                    to close
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
