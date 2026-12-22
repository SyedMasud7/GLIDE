import { Outlet, Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Compass,
  Briefcase,
  BarChart,
  Settings,
  Search,
  FileText,
  Activity,
  Map,
  Sparkles,
  Menu,
  X,
  Award,
  Target,
  LayoutTemplate,
  User,
  Building2,
  LogOut,
  ChevronDown,
  Flag,
  TrendingUp,
  Route,
  BookOpen,
} from "lucide-react";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LiveStatusTicker } from "../components/LiveStatusTicker";
import { AmbientBackground } from "../components/effects/AmbientBackground";
import { GlobalSearch } from "../components/ui/GlobalSearch";
import { useAuth } from "../lib/useAuth";
import { useNavigate } from "react-router-dom";

function ProfileSwitcher() {
  const [isOpen, setIsOpen] = useState(false);
  const { activePortal, switchPortal, logout, profile, individualSession, organisationSession } = useAuth();
  const navigate = useNavigate();

  const handleSwitch = (newPortal: "individual" | "organisation") => {
    setIsOpen(false);
    if (newPortal === "organisation") {
      if (!organisationSession.isAuthenticated || !organisationSession.accountId) {
        navigate("/login?context=organisation");
      } else {
        switchPortal(newPortal);
        navigate("/organisation-portal");
      }
    } else {
      if (!individualSession.isAuthenticated || !individualSession.accountId) {
        navigate("/login?context=individual");
      } else {
        switchPortal(newPortal);
        navigate("/dashboard");
      }
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 hover:bg-muted p-1 pr-3 rounded-full transition-colors border border-transparent hover:border-border"
      >
        <div className="w-9 h-9 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-sm font-semibold text-primary">
          {profile?.name ? profile.name.charAt(0) : "U"}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 mt-2 w-64 bg-card border border-border rounded-xl shadow-xl z-50 overflow-hidden"
            >
              <div className="p-4 border-b border-border bg-muted/30">
                <p className="text-sm font-medium">{profile?.name || "User"}</p>
                <p className="text-xs text-muted-foreground mt-1 capitalize">{activePortal} Portal</p>
              </div>

              <div className="p-2">
                <button
                  onClick={() => {
                    setIsOpen(false);
                    navigate("/dashboard");
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors hover:bg-muted text-muted-foreground hover:text-foreground"
                >
                  <Activity className="w-4 h-4" />
                  My Progress
                </button>
                <button
                  onClick={() => {
                    setIsOpen(false);
                    navigate("/settings");
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors mt-1 hover:bg-muted text-muted-foreground hover:text-foreground"
                >
                  <User className="w-4 h-4" />
                  Profile
                </button>
                <button
                  onClick={() => {
                    setIsOpen(false);
                    navigate("/settings");
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors mt-1 hover:bg-muted text-muted-foreground hover:text-foreground"
                >
                  <Settings className="w-4 h-4" />
                  Settings
                </button>

                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-3 py-2 mt-2 border-t border-border pt-3">
                  Switch Portal
                </div>

                <button
                  onClick={() => handleSwitch("individual")}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${activePortal === "individual" ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted text-muted-foreground hover:text-foreground"}`}
                >
                  <User className="w-4 h-4" />
                  Individual
                </button>

                <button
                  onClick={() => handleSwitch("organisation")}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors mt-1 ${activePortal === "organisation" ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted text-muted-foreground hover:text-foreground"}`}
                >
                  <Building2 className="w-4 h-4" />
                  Organisation
                </button>
              </div>

              <div className="p-2 border-t border-border">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-red-500 hover:bg-red-500/10 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

export function AppLayout() {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [prevPath, setPrevPath] = useState(location.pathname);
  const [searchOpen, setSearchOpen] = useState(false);

  // Close mobile menu on route change
  if (location.pathname !== prevPath) {
    setPrevPath(location.pathname);
    setMobileMenuOpen(false);
  }

  // Keyboard shortcut for search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden text-foreground relative light-mode-forced">
      <AmbientBackground />

      {/* Mobile Menu Toggle */}
      <div className="md:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-xl bg-card/80 backdrop-blur-md border border-border"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <AnimatePresence>
        {(mobileMenuOpen || window.innerWidth >= 768) && (
          <motion.aside
            initial={{ x: -300 }}
            animate={{ x: 0 }}
            exit={{ x: -300 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className={`fixed md:static inset-y-0 left-0 w-72 border-r border-border bg-card/40 backdrop-blur-xl flex flex-col z-40`}
          >
            <div className="h-20 flex items-center px-8 border-b border-border">
              <Link
                to="/"
                className="font-sans font-bold text-2xl tracking-tighter flex items-center gap-3 group"
              >
                <span className="h-8 w-8 rounded-xl bg-primary/10 flex items-center justify-center relative border border-primary/20 group-hover:bg-primary/20 transition-all">
                  <span className="w-2.5 h-2.5 bg-primary rounded-full relative z-10" />
                </span>
                GLIDE
              </Link>
            </div>

            <div className="flex-1 overflow-y-auto py-6 flex flex-col gap-1.5 px-4 no-scrollbar">
              <NavSection label="Core" />
              <NavItem
                to="/dashboard"
                icon={<LayoutDashboard className="w-4 h-4" />}
                label="Command Center"
                isActive={location.pathname === "/dashboard"}
              />
              <NavItem
                to="/goals"
                icon={<Flag className="w-4 h-4" />}
                label="Goals"
                isActive={location.pathname === "/goals"}
              />
              <NavItem
                to="/analytics"
                icon={<TrendingUp className="w-4 h-4" />}
                label="Analytics"
                isActive={location.pathname === "/analytics"}
              />
              <NavItem
                to="/resume"
                icon={<FileText className="w-4 h-4" />}
                label="Resume Intelligence"
                isActive={location.pathname === "/resume"}
              />

              <NavSection label="Intelligence" />
              <NavItem
                to="/career"
                icon={<Compass className="w-4 h-4" />}
                label="Career Explorer"
                isActive={location.pathname === "/career"}
              />
              <NavItem
                to="/skills"
                icon={<Briefcase className="w-4 h-4" />}
                label="Skill Matrix"
                isActive={location.pathname === "/skills"}
              />
              <NavItem
                to="/market"
                icon={<BarChart className="w-4 h-4" />}
                label="Market Pulse"
                isActive={location.pathname === "/market"}
              />
              <NavItem
                to="/certifications"
                icon={<Award className="w-4 h-4" />}
                label="Certifications"
                isActive={location.pathname === "/certifications"}
              />
              <NavItem
                to="/simulator"
                icon={<Activity className="w-4 h-4" />}
                label="Career Simulator"
                isActive={location.pathname === "/simulator"}
              />

              <NavSection label="Actions" />
              <NavItem
                to="/next-best-move"
                icon={<Target className="w-4 h-4" />}
                label="Next Best Move"
                isActive={location.pathname === "/next-best-move"}
              />
              <NavItem
                to="/pathways"
                icon={<Route className="w-4 h-4" />}
                label="Career Pathways"
                isActive={location.pathname === "/pathways"}
              />
              <NavItem
                to="/roadmap"
                icon={<BookOpen className="w-4 h-4" />}
                label="Learning Roadmap"
                isActive={location.pathname === "/roadmap"}
              />
              <NavItem
                to="/recommendations"
                icon={<Map className="w-4 h-4" />}
                label="Course Map"
                isActive={location.pathname === "/recommendations"}
              />
              <NavItem
                to="/portfolio"
                icon={<LayoutTemplate className="w-4 h-4" />}
                label="Portfolio Studio"
                isActive={location.pathname.startsWith("/portfolio")}
              />
              <NavItem
                to="/copilot"
                icon={<Sparkles className="w-4 h-4" />}
                label="AI Copilot"
                isActive={location.pathname === "/copilot"}
              />
            </div>

            <div className="p-6 border-t border-border mt-auto">
              <NavItem
                to="/settings"
                icon={<Settings className="w-4 h-4" />}
                label="Settings"
                isActive={location.pathname === "/settings"}
              />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative z-0">
        {/* Top Navbar */}
        <header className="h-20 border-b border-border bg-background/40 backdrop-blur-xl flex items-center justify-between px-6 md:px-10 shrink-0 z-20">
          <div className="flex items-center gap-4 flex-1 md:pl-0 pl-12">
            <div className="relative max-w-md w-full group">
              <button
                onClick={() => setSearchOpen(true)}
                className="relative flex items-center gap-3 text-sm text-muted-foreground bg-muted hover:bg-muted/80 transition-colors rounded-full px-5 py-2.5 border border-border w-full justify-between"
              >
                <span className="flex items-center gap-2">
                  <Search className="w-4 h-4" /> Search intelligence...
                </span>
                <kbd className="hidden sm:inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[10px] font-bold tracking-widest text-muted-foreground">
                  ⌘K
                </kbd>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden lg:block">
              <LiveStatusTicker />
            </div>
            {/* Profile */}
            <ProfileSwitcher />
          </div>
        </header>

        {/* Content Scrollable Area */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden relative">
          <Outlet />
        </div>
      </main>

      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden fixed inset-0 bg-background/80 backdrop-blur-sm z-30"
          />
        )}
      </AnimatePresence>

      <GlobalSearch isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

function NavSection({ label }: { label: string }) {
  return (
    <div className="text-[10px] font-semibold text-muted-foreground mb-2 px-4 tracking-widest uppercase mt-6">
      {label}
    </div>
  );
}

function NavItem({
  to,
  icon,
  label,
  isActive,
}: {
  to: string;
  icon: React.ReactNode;
  label: string;
  isActive?: boolean;
}) {
  return (
    <Link
      to={to}
      className={`relative flex items-center gap-3 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-300 group
        ${isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
    >
      {isActive && (
        <motion.div
          layoutId="sidebar-active"
          className="absolute inset-0 bg-primary/10 rounded-lg"
          initial={false}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
        />
      )}
      <div
        className={`relative z-10 flex items-center gap-3 ${isActive ? "text-primary" : "group-hover:text-foreground transition-colors"}`}
      >
        {icon}
      </div>
      <div className="relative z-10 flex items-center gap-3">{label}</div>
    </Link>
  );
}
