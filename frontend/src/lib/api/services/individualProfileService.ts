import { ApiError, apiClient } from "../client";
import { mapIndividualProfile } from "./authService";
import { normalizeCareerDomain } from "./careerService";
import type { UserProfile } from "../../../types/auth";

export const individualProfileService = {
  async getProfile(): Promise<{ profile: UserProfile; onboardingComplete: boolean } | null> {
    try {
      const profile = (await apiClient.get<any>("/api/v1/individual/profile", { authContext: "individual" }))
        .data;
      return {
        profile: mapIndividualProfile(profile),
        onboardingComplete: Boolean(profile.firstName && profile.lastName),
      };
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },
  async updateProfile(updates: Partial<UserProfile>): Promise<UserProfile> {
    const payload: Record<string, unknown> = {};
    if (updates.firstName !== undefined) payload.firstName = updates.firstName;
    if (updates.lastName !== undefined) payload.lastName = updates.lastName;
    if (updates.name !== undefined && updates.name.trim()) {
      const parts = updates.name.trim().split(/\s+/).filter(Boolean);
      payload.firstName = parts[0] || "GLIDE";
      payload.lastName = parts.slice(1).join(" ") || "User";
    }
    if (updates.interests !== undefined) payload.interests = updates.interests;
    if (updates.phone !== undefined) payload.phone = updates.phone;
    if (updates.headline !== undefined) payload.headline = updates.headline;
    if (updates.careerDomain !== undefined)
      payload.careerDomain = normalizeCareerDomain(updates.careerDomain);
    if (updates.targetCareer !== undefined) payload.targetCareer = updates.targetCareer;

    let updatedProfile: any = null;

    if (updates.major !== undefined && updates.major.trim()) {
      const current = await this.getProfile();
      const education = current?.profile.education?.[0];
      if (education?.id) {
        await apiClient.patch(
          `/api/v1/individual/profile/education/${education.id}`,
          education.fieldOfStudy ? { fieldOfStudy: updates.major.trim() } : { degree: updates.major.trim() },
          { authContext: "individual" },
        );
      } else {
        await apiClient.post(
          "/api/v1/individual/profile/education",
          { institution: "Not provided", degree: updates.major.trim() },
          { authContext: "individual" },
        );
      }
    }

    // Handle location normalization via the dedicated endpoint first
    // (a blank location is not a change; sending it would fail the whole save)
    if (updates.location !== undefined && updates.location.trim()) {
      updatedProfile = await this.updateLocation(updates.location);
    }

    if (Object.keys(payload).length > 0) {
      const response = await apiClient.patch<any>("/api/v1/individual/profile", payload, {
        authContext: "individual",
      });
      updatedProfile = mapIndividualProfile(response.data.profile);
    } else if (!updatedProfile) {
      const current = await this.getProfile();
      updatedProfile = current?.profile || mapIndividualProfile({});
    }

    return updatedProfile;
  },
  async updateLocation(location: string): Promise<UserProfile> {
    const profile = (
      await apiClient.put<any>(
        "/api/v1/individual/profile/location",
        { location: location.trim() },
        { authContext: "individual" },
      )
    ).data.profile;
    return mapIndividualProfile(profile);
  },
};
