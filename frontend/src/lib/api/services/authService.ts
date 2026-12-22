import {
  ApiError,
  apiClient,
  clearAccessToken,
  getAccessToken,
  getPersistentValue,
  removePersistentValue,
  setAccessToken,
  setPersistentValue,
  type AuthContext,
} from "../client";
import type { Account, OrganisationProfile, PortalContext, UserProfile } from "../../../types/auth";

export interface AccountSession {
  isAuthenticated: boolean;
  accountId: string | null;
}
export interface SessionData {
  activePortal: PortalContext;
  individualSession: AccountSession;
  organisationSession: AccountSession;
}
type AuthUser = {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  companyName?: string | null;
  accountType?: string;
  organisationType?: string;
  profile?: unknown;
};
type AuthResponse = { token: string; user?: AuthUser; organisation?: AuthUser };

const SESSION_KEY = "glide_session";
const emptySession = (): SessionData => ({
  activePortal: "individual",
  individualSession: { isAuthenticated: false, accountId: null },
  organisationSession: { isAuthenticated: false, accountId: null },
});

function contextUser(context: PortalContext, response: AuthResponse): AuthUser | undefined {
  return context === "organisation" ? response.organisation : response.user;
}
function accountFromUser(user: AuthUser, context: PortalContext): Account {
  return { id: user.id, username: user.email, passwordHash: "", createdAt: "", accountType: context };
}

export function mapIndividualProfile(value: any): UserProfile {
  const education = value?.education || [];
  return {
    id: value?.id,
    firstName: value?.firstName,
    lastName: value?.lastName,
    name: [value?.firstName, value?.lastName].filter(Boolean).join(" "),
    interests: value?.interests || [],
    careerDomain: value?.careerDomain,
    targetCareer: value?.targetCareer,
    headline: value?.headline,
    phone: value?.phone,
    location: value?.location,
    major: education[0]?.fieldOfStudy || education[0]?.degree,
    skills: (value?.skills || []).map((skill: any) => skill.name || skill),
    skillLevels: Object.fromEntries(
      (value?.skills || [])
        .filter((skill: any) => skill.proficiencyLevel)
        .map((skill: any) => [skill.name, skill.proficiencyLevel]),
    ),
    skillRecords: (value?.skills || []).map((skill: any) => ({
      id: skill.id,
      name: skill.name,
      level: skill.proficiencyLevel ?? null,
    })),
    education,
    experience: value?.experience || [],
    certifications: value?.certifications || [],
    resumeProcessed: Boolean(value?.resumeProcessed),
  };
}
const ORGANISATION_TYPES = ["Business", "Employer", "Institution"] as const;

/** The API stores the type in lower case; the forms use the capitalised name. */
function organisationTypeLabel(value?: string): OrganisationProfile["type"] {
  const label = ORGANISATION_TYPES.find((type) => type.toLowerCase() === value?.toLowerCase());
  return label ?? "Business";
}

export function mapOrganisationProfile(value: any): OrganisationProfile {
  return {
    id: value?.id,
    name: value?.companyName,
    companyName: value?.companyName,
    type: organisationTypeLabel(value?.organisationType),
    industry: value?.industry,
    size: value?.size,
    location: value?.location,
    goals: value?.settings?.goals || [],
  };
}

export const authService = {
  getSession(): SessionData | null {
    try {
      const parsed = JSON.parse(getPersistentValue(SESSION_KEY) || "null");
      if (!parsed || typeof parsed !== "object") return null;
      const initial = emptySession();
      return {
        activePortal: parsed.activePortal === "organisation" ? "organisation" : "individual",
        individualSession: { ...initial.individualSession, ...(parsed.individualSession || {}) },
        organisationSession: { ...initial.organisationSession, ...(parsed.organisationSession || {}) },
      };
    } catch {
      return null;
    }
  },
  saveSession(session: SessionData) {
    setPersistentValue(SESSION_KEY, JSON.stringify(session));
  },
  clearSession() {
    removePersistentValue(SESSION_KEY);
    clearAccessToken("individual");
    clearAccessToken("organisation");
  },
  async login(email: string, password: string, context: PortalContext) {
    try {
      const response = (
        await apiClient.post<AuthResponse>(
          `/api/v1/auth/${context}/login`,
          { email, password },
          { authContext: context },
        )
      ).data;
      const user = contextUser(context, response);
      if (!user) return { success: false, error: "The API returned an invalid session." };
      setAccessToken(context, response.token);
      return { success: true, accountId: user.id, account: accountFromUser(user, context), user };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : "Unable to sign in." };
    }
  },
  async createAccount(email: string, password: string, context: PortalContext) {
    const local = email
      .trim()
      .split("@")[0]
      .replace(/[._-]+/g, " ")
      .trim();
    const words = local.split(/\s+/).filter(Boolean);
    try {
      const body =
        context === "individual"
          ? {
              email,
              password,
              accountType: "professional",
              firstName: words[0] || "GLIDE",
              lastName: words.slice(1).join(" ") || "User",
            }
          : {
              email,
              password,
              organisationType: "business",
              companyName:
                words.map((word) => word[0]?.toUpperCase() + word.slice(1)).join(" ") || "New Organisation",
            };
      const response = (
        await apiClient.post<AuthResponse>(`/api/v1/auth/${context}/register`, body, { authContext: context })
      ).data;
      const user = contextUser(context, response);
      if (!user) return { success: false, error: "The API returned an invalid session." };
      setAccessToken(context, response.token);
      return { success: true, accountId: user.id, account: accountFromUser(user, context), user };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unable to create the account.",
      };
    }
  },
  async restore(context: PortalContext) {
    if (!getAccessToken(context)) return null;
    try {
      const response = (await apiClient.get<any>(`/api/v1/auth/${context}/session`, { authContext: context }))
        .data;
      const user = context === "organisation" ? response.organisation : response.user;
      return user ? { accountId: user.id, user } : null;
    } catch (error) {
      // Only a rejected token ends the session; an unreachable or failing API must not sign the user out.
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        clearAccessToken(context);
        return null;
      }
      throw error;
    }
  },
  async logout(context: PortalContext) {
    try {
      if (getAccessToken(context))
        await apiClient.post(`/api/v1/auth/${context}/logout`, undefined, { authContext: context });
    } finally {
      clearAccessToken(context);
    }
  },
};

export type { Account, AuthContext, OrganisationProfile, PortalContext, UserProfile };
