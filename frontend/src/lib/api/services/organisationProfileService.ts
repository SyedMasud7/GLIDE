import type { OrganisationProfile } from '../../../types/auth';

export const organisationProfileService = {
  getProfileKey(accountId: string) {
    return `glide_org_profile_${accountId}`;
  },

  getProfile(accountId: string): { profile: OrganisationProfile, onboardingComplete: boolean } | null {
    try {
      const stored = localStorage.getItem(this.getProfileKey(accountId));
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error('Failed to parse organisation profile', e);
    }
    return null;
  },

  saveProfile(accountId: string, profile: OrganisationProfile, onboardingComplete: boolean) {
    localStorage.setItem(this.getProfileKey(accountId), JSON.stringify({ profile, onboardingComplete }));
  },

  updateProfile(accountId: string, updates: Partial<OrganisationProfile>) {
    const data = this.getProfile(accountId) || { profile: {}, onboardingComplete: false };
    const newProfile = { ...data.profile, ...updates };
    this.saveProfile(accountId, newProfile, data.onboardingComplete);
    return newProfile;
  },

  completeOnboarding(accountId: string) {
    const data = this.getProfile(accountId) || { profile: {}, onboardingComplete: false };
    this.saveProfile(accountId, data.profile, true);
  }
};
