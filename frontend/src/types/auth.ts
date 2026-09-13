export type PortalContext = 'individual' | 'organisation';

export interface Account {
  id: string;
  username: string;
  passwordHash: string;
  createdAt: string;
  accountType: 'individual' | 'organisation';
}

export interface UserProfile {
  name?: string;
  journey?: string;
  major?: string;
  interests?: string[];
  careerDomain?: string;
  targetCareer?: string;
  resumeProcessed?: boolean;
  projects?: string[];
  location?: string;
  skills?: string[];
}

export interface OrganisationProfile {
  name?: string;
  type?: 'Business' | 'Employer' | 'Institution';
  industry?: string;
  size?: string;
  location?: string;
  goals?: string[];
}
