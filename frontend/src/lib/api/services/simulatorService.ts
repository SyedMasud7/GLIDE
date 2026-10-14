import { apiClient } from '../client';

export interface SimulatorSkillOption {
  id: string;
  name: string;
  category: string;
  evidencePresent: boolean;
  currentLevel: string | null;
  targetRequirement: boolean;
}

export interface SimulatorScenario {
  id: string;
  name: string;
  targetCareer: string;
  targetCareerId: string;
  hypotheticalSkills: string[];
  hypotheticalSkillLevels: Record<string, string>;
  horizonMonths: number;
  createdAt: string;
  updatedAt: string;
}

export interface SimulatorOptions {
  targetCareer: string;
  targetCareerId: string;
  skills: SimulatorSkillOption[];
}

export interface SimulatorInput {
  targetCareer: string;
  hypotheticalSkills: string[];
  hypotheticalSkillLevels?: Record<string, string>;
  horizonMonths: number;
  location?: string;
}

export const simulatorService = {
  async getOptions(): Promise<SimulatorOptions> {
    return (await apiClient.get<SimulatorOptions>('/api/v1/simulator/options', { authContext: 'individual' })).data;
  },
  async run(input: SimulatorInput) {
    return (await apiClient.post<any>('/api/v1/simulator/run', input, { authContext: 'individual' })).data;
  },
  async listScenarios(): Promise<SimulatorScenario[]> {
    return (await apiClient.get<{ scenarios: SimulatorScenario[] }>('/api/v1/simulator/scenarios', { authContext: 'individual' })).data.scenarios;
  },
  async saveScenario(input: { name: string; targetCareer: string; hypotheticalSkills: string[]; hypotheticalSkillLevels: Record<string, string>; horizonMonths: number }): Promise<SimulatorScenario> {
    return (await apiClient.post<SimulatorScenario>('/api/v1/simulator/scenarios', input, { authContext: 'individual' })).data;
  },
  async deleteScenario(id: string): Promise<void> {
    await apiClient.delete(`/api/v1/simulator/scenarios/${id}`, { authContext: 'individual' });
  },
};
