export type PortalContext = 'individual' | 'organisation';

export interface Account {
  id: string;
  username: string;
  passwordHash?: string;
  createdAt: string;
  accountType: 'individual' | 'organisation';
}

export interface UserProfile {
  id?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  journey?: string;
  major?: string;
  interests?: string[];
  careerDomain?: string;
  targetCareer?: string;
  headline?: string;
  phone?: string;
  resumeProcessed?: boolean;
  projects?: string[];
  location?: string;
  skills?: string[];
  education?: Array<Record<string, unknown>>;
  experience?: Array<Record<string, unknown>>;
  certifications?: Array<Record<string, unknown>>;
}

export interface OrganisationProfile {
  id?: string;
  companyName?: string;
  name?: string;
  type?: 'Business' | 'Employer' | 'Institution';
  industry?: string;
  size?: string;
  location?: string;
  goals?: string[];
}
