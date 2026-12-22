import { ApiError, apiClient } from "../client";
import { mapOrganisationProfile } from "./authService";
import type { OrganisationProfile } from "../../../types/auth";

export const organisationProfileService = {
  async getProfile(): Promise<{ profile: OrganisationProfile; onboardingComplete: boolean } | null> {
    try {
      const profile = (
        await apiClient.get<any>("/api/v1/organisation/profile", { authContext: "organisation" })
      ).data;
      return {
        profile: mapOrganisationProfile(profile),
        onboardingComplete: Boolean(
          profile.companyName && profile.industry && profile.size && profile.location,
        ),
      };
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },
  async updateProfile(updates: Partial<OrganisationProfile>): Promise<OrganisationProfile> {
    const payload: Record<string, unknown> = {};
    if (updates.type !== undefined) payload.organisationType = updates.type.toLowerCase();
    if (updates.companyName !== undefined || updates.name !== undefined)
      payload.companyName = updates.companyName || updates.name;
    if (updates.industry !== undefined) payload.industry = updates.industry;
    if (updates.size !== undefined) payload.size = updates.size;
    if (updates.location !== undefined) payload.location = updates.location;
    if (updates.goals !== undefined) payload.settings = { goals: updates.goals };
    const profile = (
      await apiClient.patch<any>("/api/v1/organisation/profile", payload, { authContext: "organisation" })
    ).data;
    return mapOrganisationProfile(profile);
  },
};
