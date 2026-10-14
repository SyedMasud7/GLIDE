import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { authService } from './api/services/authService';
import type { SessionData } from './api/services/authService';
import { individualProfileService } from './api/services/individualProfileService';
import { organisationProfileService } from './api/services/organisationProfileService';
import type { UserProfile, OrganisationProfile, PortalContext } from '../types/auth';
import { AuthContext } from './auth-context';
export type { UserProfile, OrganisationProfile, PortalContext } from '../types/auth';

interface ProfileState { individualOnboardingComplete: boolean; orgOnboardingComplete: boolean; individualProfile: UserProfile | null; organisationProfile: OrganisationProfile | null }
const emptySession = (): SessionData => ({ activePortal: 'individual', individualSession: { isAuthenticated: false, accountId: null }, organisationSession: { isAuthenticated: false, accountId: null } });
const emptyProfiles = (): ProfileState => ({ individualOnboardingComplete: false, orgOnboardingComplete: false, individualProfile: null, organisationProfile: null });
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionData>(() => authService.getSession() || emptySession());
  const [profileState, setProfileState] = useState<ProfileState>(emptyProfiles);
  const [isLoading, setIsLoading] = useState(true);

  const save = (next: SessionData) => { authService.saveSession(next); setSession(next); };
  const loadProfiles = async (next: SessionData) => {
    const [individualResult, organisationResult] = await Promise.allSettled([
      next.individualSession.isAuthenticated ? individualProfileService.getProfile() : Promise.resolve(null),
      next.organisationSession.isAuthenticated ? organisationProfileService.getProfile() : Promise.resolve(null),
    ]);
    const individual = individualResult.status === 'fulfilled' ? individualResult.value : null;
    const organisation = organisationResult.status === 'fulfilled' ? organisationResult.value : null;
    setProfileState({
      individualOnboardingComplete: individual?.onboardingComplete || false,
      orgOnboardingComplete: organisation?.onboardingComplete || false,
      individualProfile: individual?.profile || null,
      organisationProfile: organisation?.profile || null,
    });
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stored = authService.getSession() || emptySession();
        const [individual, organisation] = await Promise.all([authService.restore('individual'), authService.restore('organisation')]);
        if (cancelled) return;
        const next: SessionData = {
          activePortal: stored.activePortal,
          individualSession: individual ? { isAuthenticated: true, accountId: individual.accountId } : { isAuthenticated: false, accountId: null },
          organisationSession: organisation ? { isAuthenticated: true, accountId: organisation.accountId } : { isAuthenticated: false, accountId: null },
        };
        if (next.activePortal === 'individual' && !next.individualSession.isAuthenticated && next.organisationSession.isAuthenticated) next.activePortal = 'organisation';
        if (next.activePortal === 'organisation' && !next.organisationSession.isAuthenticated && next.individualSession.isAuthenticated) next.activePortal = 'individual';
        save(next);
        await loadProfiles(next);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const login = async (email: string, password: string, context: PortalContext) => {
    const result = await authService.login(email, password, context);
    if (!result.success || !result.accountId) return { success: false, error: result.error };
    const next = { ...session, activePortal: context, [context === 'individual' ? 'individualSession' : 'organisationSession']: { isAuthenticated: true, accountId: result.accountId } } as SessionData;
    save(next); await loadProfiles(next); return { success: true, accountId: result.accountId };
  };

  const createAccount = async (email: string, password: string, context: PortalContext) => {
    const result = await authService.createAccount(email, password, context);
    if (!result.success || !result.accountId) return { success: false, error: result.error };
    const next = { ...session, activePortal: context, [context === 'individual' ? 'individualSession' : 'organisationSession']: { isAuthenticated: true, accountId: result.accountId } } as SessionData;
    save(next); await loadProfiles(next); return { success: true, accountId: result.accountId };
  };

  const logout = async () => {
    await Promise.all([authService.logout('individual'), authService.logout('organisation')]);
    authService.clearSession(); setSession(emptySession()); setProfileState(emptyProfiles());
  };
  const updateIndividualProfile = async (updates: Partial<UserProfile>) => { const profile = await individualProfileService.updateProfile(updates); setProfileState((prev) => ({ ...prev, individualProfile: profile })); };
  const updateOrganisationProfile = async (updates: Partial<OrganisationProfile>) => { const profile = await organisationProfileService.updateProfile(updates); setProfileState((prev) => ({ ...prev, organisationProfile: profile })); };
  const refreshProfiles = async () => { await loadProfiles(session); };
  const completeIndividualOnboarding = () => setProfileState((prev) => ({ ...prev, individualOnboardingComplete: true }));
  const completeOrgOnboarding = () => setProfileState((prev) => ({ ...prev, orgOnboardingComplete: true }));
  const switchPortal = (portal: PortalContext) => { const target = portal === 'individual' ? session.individualSession : session.organisationSession; if (target.isAuthenticated) save({ ...session, activePortal: portal }); };
  const activeProfile = session.activePortal === 'individual' ? profileState.individualProfile : profileState.organisationProfile;
  const value = { ...session, ...profileState, isLoading, profile: activeProfile, login, createAccount, logout, updateIndividualProfile, updateOrganisationProfile, refreshProfiles, completeIndividualOnboarding, completeOrgOnboarding, switchPortal };
  if (isLoading) return <div className="min-h-screen bg-slate-50" aria-label="Loading GLIDE" />;
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
