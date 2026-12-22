import { apiClient } from "../client";

/** Same scale the backend uses to compare a skill with a career's target level. */
export const SKILL_LEVELS = ["Beginner", "Intermediate", "Advanced", "Expert"] as const;

const PATH = "/api/v1/individual/profile/skills";
const OPTIONS = { authContext: "individual" } as const;

export const skillService = {
  setLevel: (id: string, level: string | null) =>
    apiClient.patch(`${PATH}/${id}`, { proficiencyLevel: level }, OPTIONS),
  add: (skillId: string, level: string | null) =>
    apiClient.post(PATH, { skillId, proficiencyLevel: level, source: "user" }, OPTIONS),
  addByName: (name: string, level: string) =>
    apiClient.post(PATH, { name, proficiencyLevel: level, source: "user" }, OPTIONS),
  remove: (id: string) => apiClient.delete(`${PATH}/${id}`, OPTIONS),
};
