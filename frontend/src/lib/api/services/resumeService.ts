import { apiClient } from "../client";

export interface ResumeRecord {
  resumeId: string;
  fileName: string;
  status: string;
  analysisStatus: string;
  parsedData?: {
    skills: Array<{ canonicalSkill: string }>;
    education: unknown[];
    experience: unknown[];
    summary: Record<string, unknown>;
  } | null;
}

export const resumeService = {
  async list(): Promise<ResumeRecord[]> {
    return (
      await apiClient.get<ResumeRecord[]>("/api/v1/intelligence/resume/", { authContext: "individual" })
    ).data;
  },
  async upload(file: File): Promise<ResumeRecord> {
    const body = new FormData();
    body.append("file", file);
    return (
      await apiClient.post<ResumeRecord>("/api/v1/intelligence/resume/upload", body, {
        authContext: "individual",
      })
    ).data;
  },
  async analyze(resumeId: string): Promise<any> {
    return (
      await apiClient.post(`/api/v1/intelligence/resume/${resumeId}/analyze`, undefined, {
        authContext: "individual",
      })
    ).data;
  },
};
