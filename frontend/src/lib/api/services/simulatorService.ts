import { apiClient } from "../client";

export interface SimulatorSkillOption {
  id: string;
  name: string;
  category: string;
  evidencePresent: boolean;
  currentLevel: string | null;
  targetRequirement: boolean;
}

export interface SimulatorMetric {
  baseline: number;
  scenario: number;
  change: number;
  explanation: string;
}

export interface SimulatorResult {
  targetCareer: string;
  horizonMonths: number;
  experienceMonths: number;
  studyPlan: { totalHours: number; hoursPerWeek: number; rating: string; message: string };
  hypotheticalSkills: string[];
  hypotheticalSkillLevels: Record<string, string>;
  baselineReadiness: number;
  projectedReadiness: number;
  readinessImprovement: number;
  evidenceGapReduction: number;
  addressedSkills: string[];
  preservedSkills: string[];
  remainingSkillGaps: Array<{
    skill: string;
    currentLevel: string | null;
    evidencePresent: boolean;
    gap: number | null;
    priority: string;
    rationale: string;
  }>;
  assumptions: string[];
  impactExplanation: string[];
  careerFit: SimulatorMetric;
  compensation: { available: boolean; message: string };
  methodology: string;
}

export interface SimulatorScenario {
  id: string;
  name: string;
  targetCareer: string;
  targetCareerId: string;
  hypotheticalSkills: string[];
  hypotheticalSkillLevels: Record<string, string>;
  horizonMonths: number;
  experienceMonths: number;
  /** Result as calculated when the scenario was saved; older scenarios have none. */
  result: SimulatorResult | null;
  createdAt: string;
  updatedAt: string;
}

export interface SimulatorOptions {
  targetCareer: string;
  targetCareerId: string;
  skills: SimulatorSkillOption[];
  careers: string[];
}

export const simulatorService = {
  async getOptions(targetCareer?: string): Promise<SimulatorOptions> {
    const suffix = targetCareer ? `?${new URLSearchParams({ targetCareer })}` : "";
    return (
      await apiClient.get<SimulatorOptions>(`/api/v1/simulator/options${suffix}`, {
        authContext: "individual",
      })
    ).data;
  },
  async listScenarios(): Promise<SimulatorScenario[]> {
    return (
      await apiClient.get<{ scenarios: SimulatorScenario[] }>("/api/v1/simulator/scenarios", {
        authContext: "individual",
      })
    ).data.scenarios;
  },
  async saveScenario(input: {
    name: string;
    targetCareer: string;
    hypotheticalSkills: string[];
    hypotheticalSkillLevels: Record<string, string>;
    horizonMonths: number;
    experienceMonths: number;
  }): Promise<SimulatorScenario> {
    return (
      await apiClient.post<SimulatorScenario>("/api/v1/simulator/scenarios", input, {
        authContext: "individual",
      })
    ).data;
  },
  async deleteScenario(id: string): Promise<void> {
    await apiClient.delete(`/api/v1/simulator/scenarios/${id}`, { authContext: "individual" });
  },
};
