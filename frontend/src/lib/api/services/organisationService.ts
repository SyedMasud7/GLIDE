import { apiClient } from "../client";

const get = <T>(path: string) =>
  apiClient.get<T>(path, { authContext: "organisation" }).then((response) => response.data);
export const organisationService = {
  getCommandCenter: () => get<any>("/api/v1/organisation/command-center"),
  getTalentIntelligence: () => get<any>("/api/v1/organisation/talent-intelligence"),
  getRoleDemand: () => get<any>("/api/v1/organisation/role-demand"),
  getWorkforceInsights: () => get<any>("/api/v1/organisation/workforce-insights"),
  getFutureSkills: () => get<any>("/api/v1/organisation/future-skills"),
  getTalentGapRadar: () => get<any>("/api/v1/organisation/talent-gap-radar"),
};
