import { apiClient } from "../client";

export interface AtsContact {
  name: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  links: string[];
}

export interface AtsEntry {
  heading: string;
  details: string;
  bullets: string[];
}

export const ATS_ENTRY_SECTIONS = [
  { key: "experience", title: "Work Experience" },
  { key: "internships", title: "Internships" },
  { key: "projects", title: "Projects" },
  { key: "education", title: "Education" },
  { key: "certifications", title: "Certifications" },
  { key: "achievements", title: "Achievements" },
] as const;

export type AtsEntrySection = (typeof ATS_ENTRY_SECTIONS)[number]["key"];

export type AtsResume = {
  contact: AtsContact;
  summary: string;
  skills: string[];
} & Record<AtsEntrySection, AtsEntry[]>;

export interface AtsDraft {
  resumeId: string;
  fileName: string;
  resume: AtsResume;
  sources: Record<string, "resume" | "profile" | "resume_and_profile">;
  strengths: string[];
  missing: Array<{ section: string; message: string }>;
  keywords: { targetCareer: string | null; found: string[]; notFound: string[] };
  unplaced: string[];
}

export type AtsExportFormat = "docx" | "pdf";

const RESUME_API = "/api/v1/intelligence/resume";

export const atsResumeService = {
  async getDraft(resumeId: string, signal?: AbortSignal): Promise<AtsDraft> {
    const response = await apiClient.get<AtsDraft>(`${RESUME_API}/${resumeId}/ats-draft`, {
      authContext: "individual",
      signal,
    });
    return response.data;
  },
  async exportFile(resume: AtsResume, format: AtsExportFormat): Promise<Blob> {
    const response = await apiClient.postForFile(`${RESUME_API}/ats-export?format=${format}`, resume, {
      authContext: "individual",
    });
    return response.data;
  },
};
