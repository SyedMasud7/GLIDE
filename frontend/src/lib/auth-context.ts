import { createContext } from "react";
import type { SessionData } from "./api/services/authService";
import type { UserProfile, OrganisationProfile, PortalContext } from "../types/auth";

export interface AuthContextType extends SessionData {
  isLoading: boolean;
  individualOnboardingComplete: boolean;
  orgOnboardingComplete: boolean;
  individualProfile: UserProfile | null;
  organisationProfile: OrganisationProfile | null;
  login: (
    email: string,
    password: string,
    context: PortalContext,
  ) => Promise<{ success: boolean; error?: string; accountId?: string }>;
  createAccount: (
    email: string,
    password: string,
    context: PortalContext,
  ) => Promise<{ success: boolean; error?: string; accountId?: string }>;
  logout: () => Promise<void>;
  updateIndividualProfile: (updates: Partial<UserProfile>) => Promise<void>;
  updateOrganisationProfile: (updates: Partial<OrganisationProfile>) => Promise<void>;
  refreshProfiles: () => Promise<void>;
  completeIndividualOnboarding: () => void;
  completeOrgOnboarding: () => void;
  switchPortal: (portal: PortalContext) => void;
  profile: UserProfile | OrganisationProfile | null;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
