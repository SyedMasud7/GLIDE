import { apiClient } from "../client";
import type { CareerContext, Career, Certification, Recommendation, SkillGap } from "../../../types/domain";

const CAREER_DOMAIN_ALIASES: Record<string, string> = {
  "technology & engineering": "Technology & Data",
  "data & ai": "Technology & Data",
  "design & user experience": "Design",
  "product management": "Management",
  "marketing & growth": "Marketing & Sales",
  "sales & revenue": "Marketing & Sales",
  "operations & strategy": "Operations",
};

export function normalizeCareerDomain(value?: string): string | undefined {
  const cleaned = value?.trim();
  return cleaned ? CAREER_DOMAIN_ALIASES[cleaned.toLowerCase()] || cleaned : undefined;
}

export interface ReadinessPoint {
  capturedAt: string;
  readiness: number;
  skillLevel: number | null;
}

const query = (context: CareerContext) => {
  const domain = normalizeCareerDomain(context.careerDomain);
  return new URLSearchParams({
    ...(domain ? { domain } : {}),
    ...(context.targetCareer ? { targetCareer: context.targetCareer } : {}),
  }).toString();
};
const recommendationQuery = (context: CareerContext) =>
  new URLSearchParams({ ...(context.targetCareer ? { targetCareer: context.targetCareer } : {}) }).toString();

// Same scale the backend career engine uses to compare levels.
const LEVEL_PERCENT: Record<string, number> = {
  beginner: 25,
  novice: 25,
  basic: 35,
  working: 50,
  intermediate: 60,
  proficient: 75,
  advanced: 90,
  expert: 100,
};
export function levelToPercent(level: unknown): number {
  if (typeof level === "number") return level;
  return typeof level === "string" ? (LEVEL_PERCENT[level.trim().toLowerCase()] ?? 0) : 0;
}

export interface SkillStrength {
  skill: string;
  level: string | null;
  percent: number | null;
  evidence: string[];
}

const READINESS_LABELS: Record<string, string> = {
  requiredSkillCoverage: "Required Skill Coverage",
  proficiency: "Proficiency",
  educationAlignment: "Education Alignment",
  experienceAlignment: "Experience Alignment",
  evidence: "Profile Evidence",
};
const readinessLabel = (key: string) => READINESS_LABELS[key] || key;

const isTarget = (career: Career, targetCareer?: string) =>
  Boolean(targetCareer) && career.role?.toLowerCase() === targetCareer?.trim().toLowerCase();

function mapCareer(item: any): Career {
  return {
    id: item.id,
    role: item.role,
    title: item.role,
    domain: item.domain,
    matchScore: item.matchScore,
    matchedSkills: item.matchedSkills,
    missingSkills: item.missingSkills,
    confidence: item.matchScore >= 80 ? "High" : item.matchScore >= 60 ? "Medium" : "Developing",
    whyMatch: item.explanation,
    description: item.careerDescription ?? undefined,
    demand: "Reference signal",
    growth: undefined,
    openings: undefined,
  };
}
function mapRecommendation(item: any): Recommendation {
  return {
    id: item.id,
    type: item.type,
    title: item.title,
    description: item.description,
    priority: item.priority,
    reason: item.reason,
    targetCareer: item.targetCareer,
    status: item.status,
    effort: item.estimatedHours ? `${item.estimatedHours} hours` : undefined,
    impact: item.impact,
    action: "View details",
    relatedSkills: item.relatedSkills,
    expectedOutcome: item.expectedOutcome,
    difficulty: item.difficulty,
    estimatedHours: item.estimatedHours,
    courses: item.courses || [],
  };
}

const careersLoading = new Map<string, Promise<Career[]>>();

/** Several parts of one page need this list at the same moment, so they share the request. */
function loadCareers(suffix: string, skills: string): Promise<Career[]> {
  const key = `${localStorage.getItem("glide_access_token_individual")}:${suffix}:${skills}`;
  const running = careersLoading.get(key);
  if (running) return running;
  const request = apiClient
    .get<any>(`/api/v1/career/recommendations${suffix ? `?${suffix}` : ""}`, { authContext: "individual" })
    .then((response): Career[] => (response.data.recommendations || []).map(mapCareer))
    .finally(() => careersLoading.delete(key));
  careersLoading.set(key, request);
  return request;
}

export const careerService = {
  async getCareerRecommendations(context: CareerContext): Promise<Career[]> {
    const load = (suffix: string) => loadCareers(suffix, (context.skills || []).join("|"));
    const careers = await load(query(context));
    if (!context.targetCareer || careers.some((career) => isTarget(career, context.targetCareer)))
      return careers;
    // The target can sit outside the profile's domain; keep it in the list instead of losing it.
    const target = (await load(recommendationQuery(context))).find((career) =>
      isTarget(career, context.targetCareer),
    );
    return target ? [...careers, target].sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0)) : careers;
  },
  async getTargetCareer(context: CareerContext): Promise<Career | undefined> {
    const careers = await this.getCareerRecommendations(context);
    if (!context.targetCareer) return careers[0];
    const target = careers.find((career) => isTarget(career, context.targetCareer));
    if (!target)
      throw new Error(
        `${context.targetCareer} is not available in the GLIDE career catalogue. Choose another target career in Settings.`,
      );
    return target;
  },
  async getCareerPathway(context: CareerContext) {
    const data = (
      await apiClient.get<any>(
        `/api/v1/recommendations/pathway${recommendationQuery(context) ? `?${recommendationQuery(context)}` : ""}`,
        { authContext: "individual" },
      )
    ).data;
    return {
      title: data.targetCareer,
      domain: data.domain,
      currentReadiness: data.currentReadiness,
      steps: (data.stages || []).map((stage: any, index: number) => ({
        id: stage.key,
        phase: `Stage ${index + 1}`,
        title: stage.title,
        description: stage.objectives?.join(" ") || "",
        duration: "Profile-based",
        requirements: stage.targetSkills || [],
        milestones: (stage.milestones || []).map((label: string) => ({ label, status: "pending" as const })),
      })),
    };
  },
  async getLearningRoadmap(context: CareerContext) {
    const data = (
      await apiClient.get<any>(
        `/api/v1/recommendations/learning${recommendationQuery(context) ? `?${recommendationQuery(context)}` : ""}`,
        { authContext: "individual" },
      )
    ).data;
    return {
      title: data.targetCareer,
      readinessScore: data.readinessScore,
      recommendations: (data.recommendations || []).map(mapRecommendation),
      milestones: [
        {
          id: "learning",
          title: "Recommended learning",
          status: "in-progress",
          progress: data.readinessScore ?? 0,
          courses: (data.recommendations || []).map((item: any) => ({
            id: item.id,
            title: item.title,
            provider: item.provider || "GLIDE reference catalog",
            duration: item.estimatedHours ? `${item.estimatedHours}h` : "Self-paced",
            type: item.category || "Learning",
            status: item.status,
          })),
        },
      ],
    };
  },
  async updateLearningStatus(id: string, status: string) {
    return (
      await apiClient.patch<any>(
        `/api/v1/recommendations/learning/${id}`,
        { status },
        { authContext: "individual" },
      )
    ).data;
  },
  async getCertifications(context: CareerContext): Promise<Certification[]> {
    const data = (
      await apiClient.get<any>(
        `/api/v1/recommendations/certifications${recommendationQuery(context) ? `?${recommendationQuery(context)}` : ""}`,
        { authContext: "individual" },
      )
    ).data;
    return (data.recommendations || []).map(
      (item: any) =>
        ({
          id: item.id,
          name: item.title,
          provider: item.provider || "Official provider",
          skills: item.relatedSkills || [],
          level: item.level || "Recommended",
          duration: item.estimatedHours ? `${item.estimatedHours} hours` : "Self-paced",
          relevance: item.matchScore ?? 0,
          salaryBoost: undefined,
          trending: item.priority === "high",
          officialUrl: item.sourceUrl,
          verified: Boolean(item.verified),
          source: item.source,
          freshness: item.freshness,
          price: item.price,
          currency: item.currency,
          prerequisites: item.prerequisites || [],
          examStatus: item.examStatus,
          reason: item.reason,
          status: item.status,
        }) as any,
    );
  },
  async updateCertificationStatus(id: string, status: string) {
    return (
      await apiClient.patch<any>(
        `/api/v1/recommendations/certifications/${id}`,
        { status },
        { authContext: "individual" },
      )
    ).data;
  },
  async getSkillGaps(context: CareerContext): Promise<SkillGap[]> {
    const target = await this.getTargetCareer(context);
    if (!target) return [];
    const data = (
      await apiClient.get<any>(`/api/v1/career/${target.id}/skill-gaps`, { authContext: "individual" })
    ).data;
    return (data.gaps || []).map((item: any) => ({
      skill: item.skill,
      gap: item.gap ?? 0,
      currentLevel: item.currentLevel ?? undefined,
      requiredLevel: item.targetLevel ?? 0,
      importance: item.importance,
      evidencePresent: item.evidencePresent,
      status: item.evidencePresent ? (item.gap == null || item.gap > 0 ? "learning" : "acquired") : "missing",
      category: item.category,
      trend: "stable",
      rationale: item.rationale,
    }));
  },
  async getNextBestMoves(context: CareerContext): Promise<Recommendation[]> {
    const data = (
      await apiClient.get<any>(
        `/api/v1/recommendations/next-best-move${recommendationQuery(context) ? `?${recommendationQuery(context)}` : ""}`,
        { authContext: "individual" },
      )
    ).data;
    return (data.moves || []).map(mapRecommendation);
  },
  async updateNextBestMoveStatus(id: string, status: string) {
    return (
      await apiClient.patch<any>(
        `/api/v1/recommendations/next-best-move/${id}`,
        { status },
        { authContext: "individual" },
      )
    ).data;
  },
  async getProjectTemplates(context: CareerContext): Promise<Recommendation[]> {
    const data = (
      await apiClient.get<any>(
        `/api/v1/recommendations/projects${recommendationQuery(context) ? `?${recommendationQuery(context)}` : ""}`,
        { authContext: "individual" },
      )
    ).data;
    return (data.recommendations || []).map(mapRecommendation);
  },
  /** Each skill's own level, moved within that level by projects and resume evidence. */
  async getSkillStrengths(): Promise<SkillStrength[]> {
    return (
      await apiClient.get<{ skills: SkillStrength[] }>("/api/v1/career/skill-strength", {
        authContext: "individual",
      })
    ).data.skills;
  },
  /** Scores recorded for the main target career, oldest first. */
  async getReadinessHistory(): Promise<ReadinessPoint[]> {
    return (
      await apiClient.get<{ points: ReadinessPoint[] }>("/api/v1/career/readiness-history", {
        authContext: "individual",
      })
    ).data.points;
  },
  async getCareerReadiness(context: CareerContext) {
    const target = await this.getTargetCareer(context);
    if (!target) throw new Error("No career recommendations are available for this profile.");
    const data = (
      await apiClient.get<any>(`/api/v1/career/${target.id}/readiness`, { authContext: "individual" })
    ).data;
    return {
      overallScore: data.overallScore,
      readinessLevel:
        data.overallScore >= 75
          ? "Interview Ready"
          : data.overallScore >= 50
            ? "Building Readiness"
            : "Early Stage",
      metrics: Object.entries(data.components || {}).map(([key, score]) => ({
        label: readinessLabel(key),
        score: Number(score),
        delta: "Profile-based",
      })),
      radarData: Object.entries(data.components || {}).map(([key, score]) => ({
        subject: readinessLabel(key),
        A: Number(score),
        fullMark: 100,
      })),
    };
  },
};
