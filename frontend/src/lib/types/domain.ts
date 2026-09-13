export interface CareerContext {
  targetCareer?: string;
  careerDomain?: string;
  location?: string;
  experienceLevel?: string;
  skills: string[];
  education?: string;
  certifications?: string[];
  interests?: string[];
}

export interface Career {
  id: string;
  title?: string; // Standardized vs role
  role?: string;  // Kept for backward compatibility
  domain?: string;
  description?: string;
  requiredSkills?: string[];
  
  // existing CareerExplorer UI requirements:
  matchScore?: number;
  demand?: string;
  growth?: string;
  missingSkills?: string[];
  matchedSkills?: string[];
  openings?: string;
  confidence?: string;
  whyMatch?: string;
  pathway?: any[];
}

export interface Skill {
  id: string;
  name: string;
  category?: string;
  proficiency?: number;
}

export interface Recommendation {
  id: string;
  type: string;
  title: string;
  description: string;
  priority?: string;
  reason?: string;
  targetCareer?: string;
  status?: string;
  
  // existing UI attributes (like in Next Best Move)
  effort?: string;
  impact?: string;
  metric?: string;
  metricLabel?: string;
  action?: string;
}

export interface Certification {
  id: string;
  name: string;
  provider: string;
  skills: string[];
  targetCareers?: string[];
  level: string;
  duration: string;
  status?: string;
  
  // existing UI attributes
  relevance?: number;
  salaryBoost?: string;
  trending?: boolean;
}

export interface SkillGap {
  skill: string;
  currentLevel?: number;
  requiredLevel?: number;
  gap?: number;
  importance: string;
  
  // existing UI attributes
  category?: string;
  status?: "missing" | "learning" | "acquired";
  trend?: "up" | "down" | "stable";
}
