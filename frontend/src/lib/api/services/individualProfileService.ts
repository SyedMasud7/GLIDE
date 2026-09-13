import type { UserProfile } from '../../../types/auth';

export const individualProfileService = {
  getProfileKey(accountId: string) {
    return `glide_individual_profile_${accountId}`;
  },

  getProfile(accountId: string): { profile: UserProfile, onboardingComplete: boolean } | null {
    try {
      const stored = localStorage.getItem(this.getProfileKey(accountId));
      if (stored) {
        return JSON.parse(stored);
      }
      
      // Fallback to legacy profile key for migration
      const legacyStored = localStorage.getItem(`glide_profile_${accountId}`);
      if (legacyStored) {
        const parsed = JSON.parse(legacyStored);
        // Save to new key
        this.saveProfile(accountId, parsed.profile || {}, parsed.onboardingComplete || false);
        return parsed;
      }
    } catch (e) {
      console.error('Failed to parse individual profile', e);
    }
    return null;
  },

  saveProfile(accountId: string, profile: UserProfile, onboardingComplete: boolean) {
    localStorage.setItem(this.getProfileKey(accountId), JSON.stringify({ profile, onboardingComplete }));
  },

  updateProfile(accountId: string, updates: Partial<UserProfile>) {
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
