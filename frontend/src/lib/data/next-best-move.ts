export type RecommendationType = "Course" | "Project" | "Portfolio" | "Certification" | "Resume" | "Practice" | "Career" | "Goal";

export type RecommendationStatus = "pending" | "started" | "completed" | "dismissed";

export interface Recommendation {
  id: string;
  type: RecommendationType;
  title: string;
  description: string;
  whyItMatters: string;
  relatedSkill: string;
  gapOrOpportunity: string;
  effort: string;
  impactScore: number; // 0-100, determines rank
  suggestedTiming: string;
  status: RecommendationStatus;
  marketRelevance?: string; // e.g. "+24% demand"
}

// Simulated data generation to support multi-domain careers
export function generateRecommendations(domain: string, targetCareer: string): Recommendation[] {
  const recs: Recommendation[] = [];
  
  const domainLower = (domain || "technology").toLowerCase();
  
  // High-leverage portfolio move
  recs.push({
    id: `rec_port_${domainLower}`,
    type: "Portfolio",
    title: `Deploy a domain-specific portfolio project for ${targetCareer}`,
    description: "Build an end-to-end artifact demonstrating applied skills in a realistic scenario.",
    whyItMatters: `Closes the applied experience gap identified in your target ${targetCareer} roles. Provides a tangible artifact to add to your Portfolio Studio.`,
    relatedSkill: "Applied Integration",
    gapOrOpportunity: "Needs practical evidence",
    effort: "2 Weeks",
    impactScore: 95,
    suggestedTiming: "This week",
    status: "pending",
    marketRelevance: "Capitalizes on a +24% surge in local market demand for this competency."
  });

  // Skill learning move
  let skill = "System Design";
  if (domainLower.includes("data") || domainLower.includes("ai")) skill = "Applied ML Architecture";
  if (domainLower.includes("finance")) skill = "Advanced DCF Valuation";
  if (domainLower.includes("design")) skill = "Design Systems at Scale";
  if (domainLower.includes("marketing")) skill = "Multi-touch Attribution";
  if (domainLower.includes("hr") || domainLower.includes("human")) skill = "People Analytics";

  recs.push({
    id: `rec_skill_${domainLower}`,
    type: "Course",
    title: `Master ${skill} Principles`,
    description: `Take a focused deep-dive module to rapidly acquire ${skill} capability.`,
    whyItMatters: `This is a highly requested core requirement for senior ${targetCareer} positions.`,
    relatedSkill: skill,
    gapOrOpportunity: "Missing theoretical foundation",
    effort: "4 Days",
    impactScore: 88,
    suggestedTiming: "Next 14 days",
    status: "pending",
    marketRelevance: "Mentioned in 68% of relevant job postings."
  });

  // Career / Goal Move
  recs.push({
    id: `rec_career_${domainLower}`,
    type: "Career",
    title: `Schedule 2 Informational Interviews`,
    description: `Connect with current professionals in ${targetCareer} roles to validate your assumptions.`,
    whyItMatters: "Networking provides unwritten contextual insights into what hiring managers actually want right now.",
    relatedSkill: "Networking",
    gapOrOpportunity: "Low industry network density",
    effort: "4 Hours",
    impactScore: 75,
    suggestedTiming: "This month",
    status: "pending"
  });

  // Resume Update
  recs.push({
    id: `rec_resume_${domainLower}`,
    type: "Resume",
    title: `Quantify 3 Recent Achievements`,
    description: "Update your CV to focus on outcomes and metrics rather than just responsibilities.",
    whyItMatters: "Recruiters spend an average of 6 seconds scanning a resume; hard numbers stand out immediately.",
    relatedSkill: "Self-Advocacy",
    gapOrOpportunity: "Resume reads as a job description",
    effort: "1 Hour",
    impactScore: 82,
    suggestedTiming: "Immediately",
    status: "pending"
  });

  return recs.sort((a, b) => b.impactScore - a.impactScore);
}

export interface NBMState {
  recommendations: Recommendation[];
}

export function loadNBMState(accountId: string, domain: string, targetCareer: string): NBMState {
  const key = `glide_nbm_${accountId}`;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as NBMState;
      // Simple merge: ensure we still have fresh ones if some were lost, but keep states of existing
      const fresh = generateRecommendations(domain, targetCareer);
      const mergedRecs = fresh.map(f => {
        const existing = parsed.recommendations.find(r => r.id === f.id);
        return existing ? { ...f, status: existing.status } : f;
      });
      return { recommendations: mergedRecs };
    }
  } catch (e) {
    console.warn("Failed to load NBM state", e);
  }
  
  // Default fresh
  return { recommendations: generateRecommendations(domain, targetCareer) };
}

export function saveNBMState(accountId: string, state: NBMState) {
  const key = `glide_nbm_${accountId}`;
  localStorage.setItem(key, JSON.stringify(state));
}
