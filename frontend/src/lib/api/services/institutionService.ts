import { apiClient } from "../client";
import type { FreeCourse } from "../../../types/domain";
import type { CareerHiring, HiringSummary } from "../../../types/hiring";

const INSTITUTION_API = "/api/v1/organisation/institution";
const ORGANISATION = { authContext: "organisation" } as const;

export type Severity = "Critical" | "High" | "Moderate" | "Healthy";

export interface CareerOption {
  id: string;
  name: string;
}

/** Published totals for one academic year. Pay is in lakh rupees a year. */
export interface Placement {
  academicYear: string;
  eligible: number;
  placed: number;
  offers: number | null;
  companies: number | null;
  highestLakh: number | null;
  medianLakh: number | null;
}

export interface InstitutionProgramme {
  id: string;
  name: string;
  code: string;
  careers: CareerOption[];
  /** Students in each year, first year first. */
  students: number[];
  countSource: "provided" | "seats" | "demonstration";
  approvedSeats: number | null;
  durationYears: number;
  placements: Placement[];
}

export interface InstitutionSetup {
  configured: boolean;
  shortName: string | null;
  approximateStudents: number | null;
  programmes: InstitutionProgramme[];
  recordedResults: number;
  placementSourceUrl: string | null;
  careerOptions: CareerOption[];
}

export interface InstitutionSetupInput {
  shortName: string | null;
  approximateStudents: number;
  placementSourceUrl: string | null;
  programmes: Array<{
    id?: string;
    name: string;
    code: string;
    careerIds: string[];
    /** Null uses a labelled demonstration share of the approximate total. */
    students: number[] | null;
    approvedSeats: number | null;
    durationYears: number;
    placements: Placement[];
  }>;
}

export interface YearSummary {
  year: number;
  students: number;
  readinessPercent: number | null;
}

export interface ProgrammeSummary {
  id: string;
  name: string;
  code: string;
  students: number;
  readinessPercent: number | null;
  largestGap: string | null;
  years: YearSummary[];
}

export interface SkillSummary {
  skillId: string;
  skill: string;
  category: string;
  programmes: string[];
  students: number;
  evidencePercent: number | null;
  averageLevel: number | null;
  requiredLevel: number | null;
  gap: number | null;
  severity: Severity | null;
  hiringChangePercent: number | null;
  careerCount: number;
}

export interface RoleSummary {
  careerId: string;
  career: string;
  domain: string;
  programmes: string[];
  students: number;
  readinessPercent: number | null;
  hiring: CareerHiring | null;
  skills: Array<{ skill: string; required: boolean; requiredLevel: number; averageLevel: number | null }>;
}

export interface InstitutionAnalytics {
  name: string;
  shortName: string | null;
  location: string | null;
  approximateStudents: number;
  programmeOptions: Array<{ id: string; name: string; code: string; durationYears: number }>;
  resultSource: "recorded" | "demonstration";
  countSource: "provided" | "seats" | "demonstration" | "mixed";
  notice: string;
  totals: {
    students: number;
    studentsWithResults: number;
    readinessPercent: number | null;
    evidencePercent: number | null;
    criticalGaps: number;
    highGaps: number;
    projectPercent: number | null;
    certificationPercent: number | null;
    learningPercent: number | null;
  };
  programmes: ProgrammeSummary[];
  years: YearSummary[];
  skills: SkillSummary[];
  categories: Array<{
    category: string;
    averageLevel: number | null;
    requiredLevel: number | null;
    skillCount: number;
  }>;
  roles: RoleSummary[];
  priorities: Array<SkillSummary & { courses: FreeCourse[] }>;
  emerging: Array<{
    name: string;
    rationale: string;
    skills: Array<{ skill: string; inProgrammes: boolean; averageLevel: number | null }>;
    programmes: string[];
  }>;
  placements: {
    sourceUrl: string | null;
    academicYear: string;
    eligible: number;
    placed: number;
    placedPercent: number | null;
    programmes: Array<
      Placement & {
        programme: string;
        code: string;
        placedPercent: number | null;
        previousYear: string | null;
        previousPlacedPercent: number | null;
      }
    >;
  } | null;
  market: HiringSummary;
}

export interface CohortFilter {
  programmeId?: string;
  year?: string;
}

export const institutionService = {
  getSetup: async () => (await apiClient.get<InstitutionSetup>(INSTITUTION_API, ORGANISATION)).data,
  saveSetup: async (setup: InstitutionSetupInput) =>
    (await apiClient.put<InstitutionSetup>(INSTITUTION_API, setup, ORGANISATION)).data,
  getAnalytics: async ({ programmeId, year }: CohortFilter) => {
    const query = new URLSearchParams();
    if (programmeId) query.set("programmeId", programmeId);
    if (year) query.set("year", year);
    const suffix = query.size ? `?${query}` : "";
    return (await apiClient.get<InstitutionAnalytics>(`${INSTITUTION_API}/analytics${suffix}`, ORGANISATION))
      .data;
  },
  getResultsTemplate: async () =>
    (await apiClient.get<string>(`${INSTITUTION_API}/results/template`, ORGANISATION)).data,
  uploadResults: async (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return (
      await apiClient.post<{ recordedResults: number }>(`${INSTITUTION_API}/results`, form, ORGANISATION)
    ).data;
  },
  deleteResults: async () => {
    await apiClient.delete(`${INSTITUTION_API}/results`, ORGANISATION);
  },
};
