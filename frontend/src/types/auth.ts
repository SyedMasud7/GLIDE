export type PortalContext = "individual" | "organisation";

export interface Account {
  id: string;
  username: string;
  passwordHash?: string;
  createdAt: string;
  accountType: "individual" | "organisation";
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
  /** Recorded proficiency by skill name; skills without a recorded level are absent. */
  skillLevels?: Record<string, string>;
  /** Every skill with the id needed to change it. */
  skillRecords?: Array<{ id: string; name: string; level: string | null }>;
  education?: Array<Record<string, unknown>>;
  experience?: Array<Record<string, unknown>>;
  certifications?: Array<Record<string, unknown>>;
}

export interface OrganisationProfile {
  id?: string;
  companyName?: string;
  name?: string;
  type?: "Business" | "Employer" | "Institution";
  industry?: string;
  size?: string;
  location?: string;
  goals?: string[];
}
