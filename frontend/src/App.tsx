import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppLayout } from "./layouts/AppLayout";
import { LandingPage } from "./pages/public/LandingPage";
import { Login } from "./pages/public/Login";
import { PublicPortfolio } from "./pages/public/PublicPortfolio";
import { OrgAppLayout } from "./layouts/OrgAppLayout";
import { OrgDashboard } from "./pages/organisation/OrgDashboard";
import { TalentIntelligence } from "./pages/organisation/TalentIntelligence";
import { RoleDemand } from "./pages/organisation/RoleDemand";
import { WorkforceInsights } from "./pages/organisation/WorkforceInsights";
import { InstitutionMarket } from "./features/institution/InstitutionMarket";
import { OrgMarketIntelligence } from "./pages/organisation/OrgMarketIntelligence";
import { FutureSkillSignals } from "./pages/organisation/FutureSkillSignals";
import { TalentGapRadar } from "./pages/organisation/TalentGapRadar";
import { OrgSettings } from "./pages/organisation/OrgSettings";
import { OrgCopilot } from "./pages/organisation/OrgCopilot";
import { OrgOnboarding } from "./pages/organisation/OrgOnboarding";
import {
  InstitutionCohorts,
  InstitutionGapRadar,
  InstitutionOverview,
  InstitutionRoles,
  InstitutionSignals,
  InstitutionTalent,
} from "./features/institution/InstitutionPages";
import { Dashboard } from "./pages/individual/Dashboard";
import { Onboarding } from "./pages/individual/Onboarding";
import { ResumeIntelligence } from "./pages/individual/ResumeIntelligence";
import { CareerExplorer } from "./pages/individual/CareerExplorer";
import { CareerReadiness } from "./pages/individual/CareerReadiness";
import { SkillIntelligence } from "./pages/individual/SkillIntelligence";
import { MarketIntelligence } from "./pages/individual/MarketIntelligence";
import { Recommendations } from "./pages/individual/Recommendations";
import { AICopilot } from "./pages/individual/AICopilot";
import { CareerSimulator } from "./pages/individual/CareerSimulator";
import { CertificationIntelligence } from "./pages/individual/CertificationIntelligence";
import { NextBestMove } from "./pages/individual/NextBestMove";
import { Portfolio } from "./pages/individual/Portfolio";
import { PortfolioStudio } from "./pages/individual/PortfolioStudio";
import { PortfolioEdit } from "./pages/individual/PortfolioEdit";
import { PortfolioPreview } from "./pages/individual/PortfolioPreview";
import { Settings } from "./pages/individual/Settings";
import { Goals } from "./pages/individual/Goals";
import { Analytics } from "./pages/individual/Analytics";
import { CareerPathways } from "./pages/individual/CareerPathways";
import { LearningRoadmap } from "./pages/individual/LearningRoadmap";
import { AuthProvider } from "./lib/auth";
import { useAuth } from "./lib/useAuth";

const queryClient = new QueryClient();

function RequireAuth({
  children,
  requirePortal,
}: {
  children: React.ReactNode;
  requirePortal?: "individual" | "organisation";
}) {
  const { individualSession, organisationSession, activePortal, switchPortal } = useAuth();
  const location = useLocation();
  const session = requirePortal === "organisation" ? organisationSession : individualSession;
  // Pages read the active portal's profile, so a direct link must activate the portal it belongs to.
  const needsSwitch = Boolean(requirePortal) && activePortal !== requirePortal && session.isAuthenticated;
  useEffect(() => {
    if (needsSwitch && requirePortal) switchPortal(requirePortal);
  }, [needsSwitch, requirePortal, switchPortal]);

  if (requirePortal === "individual") {
    if (!individualSession.isAuthenticated || !individualSession.accountId) {
      return <Navigate to="/login?context=individual" state={{ from: location }} replace />;
    }
  } else if (requirePortal === "organisation") {
    if (!organisationSession.isAuthenticated || !organisationSession.accountId) {
      return <Navigate to="/login?context=organisation" state={{ from: location }} replace />;
    }
  } else {
    if (!individualSession.isAuthenticated && !organisationSession.isAuthenticated) {
      return <Navigate to="/login" state={{ from: location }} replace />;
    }
  }

  if (needsSwitch) return null;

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

/** Institutions analyse students by programme and year; other organisations keep the workforce pages. */
function ByOrganisationType({
  business,
  institution,
}: {
  business: React.ReactNode;
  institution: React.ReactNode;
}) {
  const { organisationProfile } = useAuth();
  return organisationProfile?.type === "Institution" ? institution : business;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/p/:slug" element={<PublicPortfolio />} />
            <Route path="/auth" element={<Navigate to="/login" replace />} />

            <Route
              path="/onboarding"
              element={
                <RequireAuth requirePortal="individual">
                  <Onboarding />
                </RequireAuth>
              }
            />
            <Route
              path="/organisation-portal/onboarding"
              element={
                <RequireAuth requirePortal="organisation">
                  <OrgOnboarding />
                </RequireAuth>
              }
            />
            <Route
              path="/organisation-portal"
              element={
                <RequireAuth requirePortal="organisation">
                  <RequireOrgOnboarding>
                    <OrgAppLayout />
                  </RequireOrgOnboarding>
                </RequireAuth>
              }
            >
              <Route
                index
                element={
                  <ByOrganisationType business={<OrgDashboard />} institution={<InstitutionOverview />} />
                }
              />
              <Route
                path="talent"
                element={
                  <ByOrganisationType business={<TalentIntelligence />} institution={<InstitutionTalent />} />
                }
              />
              <Route
                path="demand"
                element={<ByOrganisationType business={<RoleDemand />} institution={<InstitutionRoles />} />}
              />
              <Route
                path="workforce"
                element={
                  <ByOrganisationType business={<WorkforceInsights />} institution={<InstitutionCohorts />} />
                }
              />
              <Route
                path="market"
                element={
                  <ByOrganisationType
                    business={<OrgMarketIntelligence />}
                    institution={<InstitutionMarket />}
                  />
                }
              />
              <Route
                path="signals"
                element={
                  <ByOrganisationType
                    business={<FutureSkillSignals />}
                    institution={<InstitutionSignals />}
                  />
                }
              />
              <Route
                path="radar"
                element={
                  <ByOrganisationType business={<TalentGapRadar />} institution={<InstitutionGapRadar />} />
                }
              />
              <Route path="copilot" element={<OrgCopilot />} />
              <Route path="settings" element={<OrgSettings />} />
            </Route>

            <Route
              element={
                <RequireAuth requirePortal="individual">
                  <RequireOnboarding>
                    <AppLayout />
                  </RequireOnboarding>
                </RequireAuth>
              }
            >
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
  );
}

export default App;
