import { apiClient } from "../client";

const PORTFOLIO_API = "/api/v1/individual/portfolio";
const INDIVIDUAL = { authContext: "individual" } as const;

export interface PortfolioSection {
  title: string;
  body: string;
}

export interface PublicProject {
  id: string;
  title: string;
  description: string | null;
  content: string | null;
  outcomes: string | null;
  category: string | null;
  role: string | null;
  dateLabel: string | null;
  url: string | null;
  repositoryUrl: string | null;
  skills: string[];
  imageUrls: string[];
  extraSections: PortfolioSection[];
}

export interface PortfolioProject extends PublicProject {
  /** Shown on the public page; drafts stay private and do not count as evidence. */
  isPublic: boolean;
}

export type PortfolioProjectInput = Partial<Omit<PortfolioProject, "id">>;

export interface PublicPortfolio {
  name: string;
  headline: string | null;
  bio: string | null;
  skills: string[];
  certifications: Array<{ name: string; issuer: string }>;
  projects: PublicProject[];
}

export interface Portfolio {
  slug: string;
  headline: string | null;
  bio: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  projects: PortfolioProject[];
  preview: PublicPortfolio;
}

export type PortfolioDetails = Partial<Pick<Portfolio, "slug" | "headline" | "bio">>;

export const portfolioService = {
  get: async () => (await apiClient.get<Portfolio>(PORTFOLIO_API, INDIVIDUAL)).data,
  updateDetails: async (details: PortfolioDetails) =>
    (await apiClient.patch<Portfolio>(PORTFOLIO_API, details, INDIVIDUAL)).data,
  setPublished: async (published: boolean) =>
    (
      await apiClient.post<Portfolio>(
        `${PORTFOLIO_API}/${published ? "publish" : "unpublish"}`,
        undefined,
        INDIVIDUAL,
      )
    ).data,
  createProject: async (project: PortfolioProjectInput & { title: string }) =>
    (await apiClient.post<PortfolioProject>(`${PORTFOLIO_API}/projects`, project, INDIVIDUAL)).data,
  updateProject: async (id: string, project: PortfolioProjectInput) =>
    (await apiClient.patch<PortfolioProject>(`${PORTFOLIO_API}/projects/${id}`, project, INDIVIDUAL)).data,
  deleteProject: async (id: string) => {
    await apiClient.delete(`${PORTFOLIO_API}/projects/${id}`, INDIVIDUAL);
  },
  getPublic: async (slug: string) =>
    (await apiClient.get<PublicPortfolio>(`/api/v1/public/portfolios/${encodeURIComponent(slug)}`)).data,
};
