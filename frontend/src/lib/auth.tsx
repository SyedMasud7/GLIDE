import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { authService } from './api/services/authService';
import type { SessionData } from './api/services/authService';
import { individualProfileService } from './api/services/individualProfileService';
import { organisationProfileService } from './api/services/organisationProfileService';
import type { UserProfile, OrganisationProfile, PortalContext } from '../types/auth';
export type { UserProfile, OrganisationProfile, PortalContext } from '../types/auth';

interface ProfileState {
  individualOnboardingComplete: boolean;
  orgOnboardingComplete: boolean;
  individualProfile: UserProfile | null;
  organisationProfile: OrganisationProfile | null;
}

interface AuthContextType extends SessionData, ProfileState {
  login: (username: string, passwordUnHashed: string, context: PortalContext) => Promise<{ success: boolean; error?: string; accountId?: string }>;
  createAccount: (username: string, passwordUnHashed: string, context: PortalContext) => Promise<{ success: boolean; error?: string; accountId?: string }>;
  logout: () => void;
  updateIndividualProfile: (updates: Partial<UserProfile>) => void;
  updateOrganisationProfile: (updates: Partial<OrganisationProfile>) => void;
  completeIndividualOnboarding: () => void;
  completeOrgOnboarding: () => void;
  switchPortal: (portal: PortalContext) => void;
  profile: UserProfile | OrganisationProfile | null; // The profile of the ACTIVE portal
}


const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const initialSession = authService.getSession();
  
  const [session, setSession] = useState<SessionData>(initialSession || {
    activePortal: 'individual',
    individualSession: { isAuthenticated: false, accountId: null },
    organisationSession: { isAuthenticated: false, accountId: null },
  });

  const [profileState, setProfileState] = useState<ProfileState>(() => {
    const state = {
      individualOnboardingComplete: false,
      orgOnboardingComplete: false,
      individualProfile: null,
      organisationProfile: null,
    };
    if (initialSession) {
      if (initialSession.individualSession.accountId) {
        const individualData = individualProfileService.getProfile(initialSession.individualSession.accountId);
        state.individualOnboardingComplete = individualData?.onboardingComplete || false;
        // @ts-ignore
        state.individualProfile = individualData?.profile || {};
      }
      if (initialSession.organisationSession.accountId) {
        const orgData = organisationProfileService.getProfile(initialSession.organisationSession.accountId);
        state.orgOnboardingComplete = orgData?.onboardingComplete || false;
        // @ts-ignore
        state.organisationProfile = orgData?.profile || {};
      }
    }
    return state;
  });

  const [isLoading] = useState(false);

  useEffect(() => {
    // Initialize demo accounts if missing
    authService.initializeDemoAccounts();
  }, []);

  const loadProfiles = (individualAccountId: string | null, orgAccountId: string | null) => {
    setProfileState(prev => {
      const newState = { ...prev };
      
      if (individualAccountId) {
        const individualData = individualProfileService.getProfile(individualAccountId);
        newState.individualOnboardingComplete = individualData?.onboardingComplete || false;
        // @ts-ignore
        newState.individualProfile = individualData?.profile || {};
      }
      
      if (orgAccountId) {
        const orgData = organisationProfileService.getProfile(orgAccountId);
        newState.orgOnboardingComplete = orgData?.onboardingComplete || false;
        // @ts-ignore
        newState.organisationProfile = orgData?.profile || {};
      }
      
      return newState;
    });
  };

  const login = async (username: string, passwordUnHashed: string, context: PortalContext) => {
    const result = await authService.login(username, passwordUnHashed, context);
    
    if (result.success && result.accountId) {
      const newSession: SessionData = {
        activePortal: context,
        individualSession: context === 'individual' ? { isAuthenticated: true, accountId: result.accountId } : session.individualSession,
        organisationSession: context === 'organisation' ? { isAuthenticated: true, accountId: result.accountId } : session.organisationSession,
      };
      
      authService.saveSession(newSession);
      setSession(newSession);
      loadProfiles(newSession.individualSession.accountId, newSession.organisationSession.accountId);
      return { success: true, accountId: result.accountId };
    }
    
    return { success: false, error: result.error };
  };

  const createAccount = async (username: string, passwordUnHashed: string, context: PortalContext) => {
    const result = await authService.createAccount(username, passwordUnHashed, context);
    
    if (result.success && result.accountId) {
      const newSession: SessionData = {
        activePortal: context,
        individualSession: context === 'individual' ? { isAuthenticated: true, accountId: result.accountId } : session.individualSession,
        organisationSession: context === 'organisation' ? { isAuthenticated: true, accountId: result.accountId } : session.organisationSession,
      };
      
      authService.saveSession(newSession);
      setSession(newSession);
      loadProfiles(newSession.individualSession.accountId, newSession.organisationSession.accountId);
      return { success: true, accountId: result.accountId };
    }
    
    return { success: false, error: result.error };
  };

  const logout = () => {
    // If logout is clicked in a portal, it logs them out of ALL portals for safety
    authService.clearSession();
    
    setSession({
      activePortal: 'individual',
      individualSession: { isAuthenticated: false, accountId: null },
      organisationSession: { isAuthenticated: false, accountId: null },
    });
    setProfileState({
      individualOnboardingComplete: false,
      orgOnboardingComplete: false,
      individualProfile: null,
      organisationProfile: null,
    });
  };

  const switchPortal = (portal: PortalContext) => {
    const newSession = { ...session, activePortal: portal };
    authService.saveSession(newSession);
    setSession(newSession);
  };

  const updateIndividualProfile = (updates: Partial<UserProfile>) => {
    if (session.individualSession.accountId) {
      const newProfile = individualProfileService.updateProfile(session.individualSession.accountId, updates);
      setProfileState(prev => ({ ...prev, individualProfile: newProfile }));
    }
  };

  const updateOrganisationProfile = (updates: Partial<OrganisationProfile>) => {
    if (session.organisationSession.accountId) {
      const newProfile = organisationProfileService.updateProfile(session.organisationSession.accountId, updates);
      setProfileState(prev => ({ ...prev, organisationProfile: newProfile }));
    }
  };

  const completeIndividualOnboarding = () => {
    if (session.individualSession.accountId) {
      individualProfileService.completeOnboarding(session.individualSession.accountId);
      setProfileState(prev => ({ ...prev, individualOnboardingComplete: true }));
    }
  };

  const completeOrgOnboarding = () => {
    if (session.organisationSession.accountId) {
      organisationProfileService.completeOnboarding(session.organisationSession.accountId);
      setProfileState(prev => ({ ...prev, orgOnboardingComplete: true }));
    }
  };

  const activeProfile = session.activePortal === 'individual' 
    ? profileState.individualProfile 
    : profileState.organisationProfile;

  if (isLoading) {
    return null; // or a minimal loading spinner
  }

  return (
    <AuthContext.Provider
      value={{
        ...session,
        ...profileState,
        profile: activeProfile,
        login,
        createAccount,
        logout,
        updateIndividualProfile,
        updateOrganisationProfile,
        completeIndividualOnboarding,
        completeOrgOnboarding,
        switchPortal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
