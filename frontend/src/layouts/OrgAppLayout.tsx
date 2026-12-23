import { Outlet, Link, useLocation } from "react-router-dom";
import {
  Building2,
  Settings,
  Search,
  Users,
  Activity,
  BarChart,
  Target,
  Zap,
  Sparkles,
  ChevronDown,
  Menu,
  X,
  LogOut,
  User,
  Home,
} from "lucide-react";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LiveStatusTicker } from "../components/LiveStatusTicker";
import { AmbientBackground } from "../components/effects/AmbientBackground";
import { GlobalSearch } from "../components/ui/GlobalSearch";
import { organisationPages } from "../lib/data/organisationPages";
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
                    navigate("/organisation-portal/settings");
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors hover:bg-muted text-muted-foreground hover:text-foreground"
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

export function OrgAppLayout() {
  const { organisationProfile } = useAuth();
  const pages = organisationPages(organisationProfile);
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [prevPath, setPrevPath] = useState(location.pathname);
  const [searchOpen, setSearchOpen] = useState(false);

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

      <div className="md:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-xl bg-card/80 backdrop-blur-md border border-border"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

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
                to="/"
                icon={<Home className="w-4 h-4" />}
                label="Home"
                isActive={location.pathname === "/"}
              />
              <NavItem
                to="/organisation-portal"
                icon={<Building2 className="w-4 h-4" />}
                label="Command Center"
                isActive={location.pathname === "/organisation-portal"}
              />

              <NavSection label="Intelligence" />
              <NavItem
                to="/organisation-portal/talent"
                icon={<Users className="w-4 h-4" />}
                label={pages.talent}
                isActive={location.pathname === "/organisation-portal/talent"}
              />
              <NavItem
                to="/organisation-portal/demand"
                icon={<Activity className="w-4 h-4" />}
                label={pages.demand}
                isActive={location.pathname === "/organisation-portal/demand"}
              />
              <NavItem
                to="/organisation-portal/workforce"
                icon={<BarChart className="w-4 h-4" />}
                label={pages.workforce}
                isActive={location.pathname === "/organisation-portal/workforce"}
              />
              <NavItem
                to="/organisation-portal/market"
                icon={<Target className="w-4 h-4" />}
                label={pages.market}
                isActive={location.pathname === "/organisation-portal/market"}
              />

              <NavSection label="Strategy" />
              <NavItem
                to="/organisation-portal/radar"
                icon={<Target className="w-4 h-4" />}
                label={pages.radar}
                isActive={location.pathname === "/organisation-portal/radar"}
              />
              <NavItem
                to="/organisation-portal/signals"
                icon={<Zap className="w-4 h-4" />}
                label={pages.signals}
                isActive={location.pathname === "/organisation-portal/signals"}
              />
              <NavItem
                to="/organisation-portal/copilot"
                icon={<Sparkles className="w-4 h-4" />}
                label="AI Copilot"
                isActive={location.pathname === "/organisation-portal/copilot"}
              />
            </div>

            <div className="p-6 border-t border-border mt-auto">
              <NavItem
                to="/organisation-portal/settings"
                icon={<Settings className="w-4 h-4" />}
                label={pages.settings}
                isActive={location.pathname === "/organisation-portal/settings"}
              />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <main className="flex-1 flex flex-col h-full overflow-hidden relative z-0">
        <header className="h-20 border-b border-border bg-background/40 backdrop-blur-xl flex items-center justify-between px-6 md:px-10 shrink-0 z-20">
          <div className="flex items-center gap-4 flex-1 md:pl-0 pl-12">
            <div className="relative max-w-md w-full group">
              <button
                onClick={() => setSearchOpen(true)}
                className="relative flex items-center gap-3 text-sm text-muted-foreground bg-muted hover:bg-muted/80 transition-colors rounded-full px-5 py-2.5 border border-border w-full justify-between"
              >
                <span className="flex items-center gap-2">
                  <Search className="w-4 h-4" /> {pages.search}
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
            <ProfileSwitcher />
          </div>
        </header>

        <div className="flex-1 overflow-y-auto relative">
          <Outlet />
        </div>
      </main>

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
          layoutId="org-sidebar-active"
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
