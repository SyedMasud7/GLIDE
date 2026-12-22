import type { OrganisationProfile } from "../../types/auth";

/** Page names of the Organisation portal. Colleges see names that fit students and programmes. */
const BUSINESS = {
  talent: "Talent Intelligence",
  demand: "Role Demand",
  workforce: "Workforce Insights",
  market: "Market Intelligence",
  radar: "Talent Gap Radar",
  signals: "Future Skill Signals",
  settings: "Org Settings",
  search: "Search talent & skills...",
};
const INSTITUTION: typeof BUSINESS = {
  talent: "Student Skills",
  demand: "Career Outcomes",
  workforce: "Programme Readiness",
  market: "Job Market",
  radar: "Skill Gap Radar",
  signals: "Future Skills",
  settings: "College Settings",
  search: "Search college pages...",
};

export function organisationPages(profile: OrganisationProfile | null | undefined) {
  return profile?.type === "Institution" ? INSTITUTION : BUSINESS;
}
