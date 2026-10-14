import { apiClient } from '../client';
import type { CareerContext, Career, Certification, Recommendation, SkillGap } from '../../types/domain';

const CAREER_DOMAIN_ALIASES: Record<string, string> = {
  'technology & engineering': 'Technology & Data',
  'data & ai': 'Technology & Data',
  'design & user experience': 'Design',
  'product management': 'Management',
  'marketing & growth': 'Marketing & Sales',
  'sales & revenue': 'Marketing & Sales',
  'operations & strategy': 'Operations',
};

export function normalizeCareerDomain(value?: string): string | undefined {
  const cleaned = value?.trim();
  return cleaned ? CAREER_DOMAIN_ALIASES[cleaned.toLowerCase()] || cleaned : undefined;
}

const query = (context: CareerContext) => {
  const domain = normalizeCareerDomain(context.careerDomain);
  return new URLSearchParams({ ...(domain ? { domain } : {}), ...(context.targetCareer ? { targetCareer: context.targetCareer } : {}) }).toString();
};
const recommendationQuery = (context: CareerContext) => new URLSearchParams({ ...(context.targetCareer ? { targetCareer: context.targetCareer } : {}) }).toString();

function mapCareer(item: any): Career {
  return { id: item.id, role: item.role, title: item.role, domain: item.domain, matchScore: item.matchScore, matchedSkills: item.matchedSkills, missingSkills: item.missingSkills, confidence: item.matchScore >= 80 ? 'High' : item.matchScore >= 60 ? 'Medium' : 'Developing', whyMatch: item.explanation, demand: 'Reference signal', growth: undefined, openings: undefined };
}
function mapRecommendation(item: any): Recommendation {
  return { id: item.id, type: item.type, title: item.title, description: item.description, priority: item.priority, reason: item.reason, targetCareer: item.targetCareer, status: item.status, effort: item.estimatedHours ? `${item.estimatedHours} hours` : undefined, impact: item.impact, action: 'View details', relatedSkills: item.relatedSkills, expectedOutcome: item.expectedOutcome, difficulty: item.difficulty, estimatedHours: item.estimatedHours };
}

export const careerService = {
  async getCareerRecommendations(context: CareerContext): Promise<Career[]> {
    const data = (await apiClient.get<any>(`/api/v1/career/recommendations${query(context) ? `?${query(context)}` : ''}`, { authContext: 'individual' })).data;
    return (data.recommendations || []).map(mapCareer);
  },
  async getCareerPathway(context: CareerContext) {
    const data = (await apiClient.get<any>(`/api/v1/recommendations/pathway${recommendationQuery(context) ? `?${recommendationQuery(context)}` : ''}`, { authContext: 'individual' })).data;
    return { title: data.targetCareer, domain: data.domain, currentReadiness: data.currentReadiness, steps: (data.stages || []).map((stage: any, index: number) => ({ id: stage.key, phase: `Stage ${index + 1}`, title: stage.title, description: stage.objectives?.join(' ') || '', duration: 'Profile-based', requirements: stage.targetSkills || [], milestones: (stage.milestones || []).map((label: string) => ({ label, status: 'pending' as const })) })) };
  },
  async getLearningRoadmap(context: CareerContext) { const data = (await apiClient.get<any>(`/api/v1/recommendations/learning${recommendationQuery(context) ? `?${recommendationQuery(context)}` : ''}`, { authContext: 'individual' })).data; return { title: data.targetCareer, readinessScore: data.readinessScore, recommendations: (data.recommendations || []).map(mapRecommendation), milestones: [{ id: 'learning', title: 'Recommended learning', status: 'in-progress', progress: data.readinessScore ?? 0, courses: (data.recommendations || []).map((item: any) => ({ id: item.id, title: item.title, provider: item.provider || 'GLIDE reference catalog', duration: item.estimatedHours ? `${item.estimatedHours}h` : 'Self-paced', type: item.category || 'Learning', status: item.status })) }] }; },
  async updateLearningStatus(id: string, status: string) { return (await apiClient.patch<any>(`/api/v1/recommendations/learning/${id}`, { status }, { authContext: 'individual' })).data; },
  async getCertifications(context: CareerContext): Promise<Certification[]> { const data = (await apiClient.get<any>(`/api/v1/recommendations/certifications${recommendationQuery(context) ? `?${recommendationQuery(context)}` : ''}`, { authContext: 'individual' })).data; return (data.recommendations || []).map((item: any) => ({ id: item.id, name: item.title, provider: item.provider || 'Official provider', skills: item.relatedSkills || [], level: item.level || 'Recommended', duration: item.estimatedHours ? `${item.estimatedHours} hours` : 'Self-paced', relevance: data.readinessScore, salaryBoost: undefined, trending: item.priority === 'high', officialUrl: item.sourceUrl, verified: Boolean(item.verified), source: item.source, freshness: item.freshness, price: item.price, currency: item.currency, prerequisites: item.prerequisites || [], examStatus: item.examStatus, reason: item.reason } as any)); },
  async updateCertificationStatus(id: string, status: string) { return (await apiClient.patch<any>(`/api/v1/recommendations/certifications/${id}`, { status }, { authContext: 'individual' })).data; },
  async getSkillGaps(context: CareerContext): Promise<SkillGap[]> { const recommendations = (await this.getCareerRecommendations(context)); const target = recommendations.find((item) => context.targetCareer && item.role?.toLowerCase() === context.targetCareer.toLowerCase()) || recommendations[0]; if (!target) return []; const data = (await apiClient.get<any>(`/api/v1/career/${target.id}/skill-gaps`, { authContext: 'individual' })).data; return (data.gaps || []).map((item: any) => ({ skill: item.skill, gap: item.gap ?? 0, currentLevel: item.currentLevel, requiredLevel: item.targetLevel ?? 0, importance: item.importance, evidencePresent: item.evidencePresent, status: item.evidencePresent ? (item.gap == null || item.gap > 0 ? 'learning' : 'acquired') : 'missing', category: item.category, trend: 'stable', rationale: item.rationale })); },
  async getNextBestMoves(context: CareerContext): Promise<Recommendation[]> { const data = (await apiClient.get<any>(`/api/v1/recommendations/next-best-move${recommendationQuery(context) ? `?${recommendationQuery(context)}` : ''}`, { authContext: 'individual' })).data; return (data.moves || []).map(mapRecommendation); },
  async updateNextBestMoveStatus(id: string, status: string) { return (await apiClient.patch<any>(`/api/v1/recommendations/next-best-move/${id}`, { status }, { authContext: 'individual' })).data; },
  async getProjectTemplates(context: CareerContext): Promise<Recommendation[]> { const data = (await apiClient.get<any>(`/api/v1/recommendations/projects${recommendationQuery(context) ? `?${recommendationQuery(context)}` : ''}`, { authContext: 'individual' })).data; return (data.recommendations || []).map(mapRecommendation); },
  async getCareerReadiness(context: CareerContext) { const recommendations = await this.getCareerRecommendations(context); const target = recommendations.find((item) => context.targetCareer && item.role?.toLowerCase() === context.targetCareer.toLowerCase()) || recommendations[0]; if (!target) throw new Error('No career recommendations are available for this profile.'); const data = (await apiClient.get<any>(`/api/v1/career/${target.id}/readiness`, { authContext: 'individual' })).data; return { overallScore: data.overallScore, readinessLevel: data.overallScore >= 75 ? 'Interview Ready' : data.overallScore >= 50 ? 'Building Readiness' : 'Early Stage', metrics: Object.entries(data.components || {}).map(([label, score]) => ({ label, score: Number(score), delta: 'Profile-based' })), radarData: Object.entries(data.components || {}).map(([subject, score]) => ({ subject, A: Number(score), fullMark: 100 })) }; },
};
