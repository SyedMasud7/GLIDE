import { apiClient } from "../client";

const GOALS_API = "/api/v1/individual/goals";
const INDIVIDUAL = { authContext: "individual" } as const;

export interface Milestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface GoalInput {
  title: string;
  description: string;
  targetDate: string;
  status: "active" | "completed";
  milestones: Milestone[];
}

export interface Goal extends GoalInput {
  id: string;
}

export const goalService = {
  list: async () => (await apiClient.get<Goal[]>(GOALS_API, INDIVIDUAL)).data,
  create: async (goal: GoalInput) => (await apiClient.post<Goal>(GOALS_API, goal, INDIVIDUAL)).data,
  update: async ({ id, ...goal }: Goal) =>
    (await apiClient.put<Goal>(`${GOALS_API}/${id}`, goal, INDIVIDUAL)).data,
  remove: async (id: string) => {
    await apiClient.delete(`${GOALS_API}/${id}`, INDIVIDUAL);
  },
};
