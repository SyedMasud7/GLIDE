import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { AppLayout } from "./layouts/AppLayout"
import { LandingPage } from "./pages/LandingPage"
import { Login } from "./pages/Login"
import { OrgAppLayout } from "./layouts/OrgAppLayout"
import { OrgDashboard } from "./pages/org/OrgDashboard"
import { TalentIntelligence } from "./pages/org/TalentIntelligence"
import { RoleDemand } from "./pages/org/RoleDemand"
import { WorkforceInsights } from "./pages/org/WorkforceInsights"
import { OrgMarketIntelligence } from "./pages/org/OrgMarketIntelligence"
import { FutureSkillSignals } from "./pages/org/FutureSkillSignals"
import { TalentGapRadar } from "./pages/org/TalentGapRadar"
import { OrgSettings } from "./pages/org/OrgSettings"
import { OrgOnboarding } from "./pages/org/OrgOnboarding"
import { Dashboard } from "./pages/Dashboard"
import { Onboarding } from "./pages/Onboarding"
import { ResumeIntelligence } from "./pages/ResumeIntelligence"
import { CareerExplorer } from "./pages/CareerExplorer"
import { CareerReadiness } from "./pages/CareerReadiness"
import { SkillIntelligence } from "./pages/SkillIntelligence"
import { MarketIntelligence } from "./pages/MarketIntelligence"
import { Recommendations } from "./pages/Recommendations"
import { AICopilot } from "./pages/AICopilot"
import { CareerSimulator } from "./pages/CareerSimulator"
import { CertificationIntelligence } from "./pages/CertificationIntelligence"
import { NextBestMove } from "./pages/NextBestMove"
import { Portfolio } from "./pages/Portfolio"
import { PortfolioStudio } from "./pages/PortfolioStudio"
import { PortfolioEdit } from "./pages/PortfolioEdit"
import { PortfolioPreview } from "./pages/PortfolioPreview"
import { Settings } from "./pages/Settings"
import { Goals } from "./pages/Goals"
import { Analytics } from "./pages/Analytics"
import { CareerPathways } from "./pages/CareerPathways"
import { LearningRoadmap } from "./pages/LearningRoadmap"
import { AuthProvider } from "./lib/auth"
import { useAuth } from "./lib/useAuth"

const queryClient = new QueryClient()

function RequireAuth({ children, requirePortal }: { children: React.ReactNode, requirePortal?: 'individual' | 'organisation' }) {
  const { individualSession, organisationSession } = useAuth();
  const location = useLocation();

  if (requirePortal === 'individual') {
    if (!individualSession.isAuthenticated || !individualSession.accountId) {
      return <Navigate to="/login?context=individual" state={{ from: location }} replace />;
    }
  } else if (requirePortal === 'organisation') {
    if (!organisationSession.isAuthenticated || !organisationSession.accountId) {
      return <Navigate to="/login?context=organisation" state={{ from: location }} replace />;
    }
  } else {
    if (!individualSession.isAuthenticated && !organisationSession.isAuthenticated) {
      return <Navigate to="/login" state={{ from: location }} replace />;
    }
  }

  return <>{children}</>;
}

function RequireOnboarding({ children }: { children: React.ReactNode }) {
  const { individualOnboardingComplete } = useAuth();
  
  if (!individualOnboardingComplete) {
    return <Navigate to="/onboarding" replace />;
  }
  
  return <>{children}</>;
}

function RequireOrgOnboarding({ children }: { children: React.ReactNode }) {
  const { orgOnboardingComplete } = useAuth();
  
  if (!orgOnboardingComplete) {
    return <Navigate to="/organisation-portal/onboarding" replace />;
  }
  
  return <>{children}</>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/auth" element={<Navigate to="/login" replace />} />
            
            <Route path="/onboarding" element={
              <RequireAuth requirePortal="individual">
                <Onboarding />
              </RequireAuth>
            } />
            <Route path="/organisation-portal/onboarding" element={
              <RequireAuth requirePortal="organisation">
                <OrgOnboarding />
              </RequireAuth>
            } />
            <Route path="/organisation-portal" element={
              <RequireAuth requirePortal="organisation">
                <RequireOrgOnboarding>
                  <OrgAppLayout />
                </RequireOrgOnboarding>
              </RequireAuth>
            }>
              <Route index element={<OrgDashboard />} />
              <Route path="talent" element={<TalentIntelligence />} />
              <Route path="demand" element={<RoleDemand />} />
              <Route path="workforce" element={<WorkforceInsights />} />
              <Route path="market" element={<OrgMarketIntelligence />} />
              <Route path="signals" element={<FutureSkillSignals />} />
              <Route path="radar" element={<TalentGapRadar />} />
              <Route path="settings" element={<OrgSettings />} />
            </Route>
            
            <Route element={
              <RequireAuth requirePortal="individual">
                <RequireOnboarding>
                  <AppLayout />
                </RequireOnboarding>
              </RequireAuth>
            }>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/resume" element={<ResumeIntelligence />} />
              <Route path="/career" element={<CareerExplorer />} />
              <Route path="/readiness" element={<CareerReadiness />} />
              <Route path="/skills" element={<SkillIntelligence />} />
              <Route path="/market" element={<MarketIntelligence />} />
              <Route path="/recommendations" element={<Recommendations />} />
              <Route path="/copilot" element={<AICopilot />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/goals" element={<Goals />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/pathways" element={<CareerPathways />} />
              <Route path="/roadmap" element={<LearningRoadmap />} />
              
              {/* Extended Intelligence & Tools */}
              <Route path="/simulator" element={<CareerSimulator />} />
              <Route path="/certifications" element={<CertificationIntelligence />} />
              <Route path="/next-best-move" element={<NextBestMove />} />
              
              {/* Portfolio Studio */}
              <Route path="/portfolio" element={<Portfolio />} />
              <Route path="/portfolio/studio" element={<PortfolioStudio />} />
              <Route path="/portfolio/edit" element={<PortfolioEdit />} />
              <Route path="/portfolio/preview" element={<PortfolioPreview />} />
            </Route>
            
            {/* Catch-all for unknown routes */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}

export default App
