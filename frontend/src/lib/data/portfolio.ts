import type { UserProfile } from "../auth";

export interface Project {
  id: string;
  title: string;
  description: string;
  content: string;
  tech: string[]; // Keep as tech internally, display as Skills/Tools
  status: "Draft" | "Published";
  views: number;
  category?: string;
  role?: string;
  date?: string;
  outcomes?: string;
}

export function getInitialProjects(profile: UserProfile): Project[] {
  const domainSkills = profile.skills || ["Strategy", "Analysis", "Execution", "Planning", "Communication", "Delivery"];
  
  return [
    {
      id: "1",
      title: "Core Capability Case Study",
      description: `A comprehensive portfolio item demonstrating proficiency in ${domainSkills[0] || "core skills"} and ${domainSkills[2] || "systems"}.`,
      content: "This work was designed to address the growing need in the market...",
      tech: [domainSkills[0] || "Strategy", domainSkills[1] || "Analysis", domainSkills[2] || "Execution"],
      status: "Published",
      views: 124,
      category: "Case Study",
      role: "Lead",
      date: "2023",
      outcomes: "Achieved significant measurable results."
    },
    {
      id: "2",
      title: "Impact Initiative",
      description: `Detailed analysis and outcomes with modern methodologies.`,
      content: "A detailed dive into the challenges and solutions...",
      tech: [domainSkills[3] || "Planning", domainSkills[4] || "Communication", "Delivery"],
      status: "Draft",
      views: 0,
      category: "Initiative",
      role: "Contributor"
    }
  ];
}

export function loadProjects(accountId: string, profile: UserProfile): Project[] {
  const saved = localStorage.getItem(`glide_portfolio_${accountId}`);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      // fallback
    }
  }
  return getInitialProjects(profile);
}

export function saveProjects(accountId: string, projects: Project[]) {
  localStorage.setItem(`glide_portfolio_${accountId}`, JSON.stringify(projects));
}

export function createProject(accountId: string, profile: UserProfile, type: 'blueprint' | 'import'): Project {
  const domainSkills = profile.skills || ["Core Skill"];
  
  const newProject: Project = {
    id: Date.now().toString(),
    title: type === 'blueprint' ? `New ${profile.careerDomain || 'Domain'} Item` : "Imported Case Study",
    description: "A newly created portfolio item.",
    content: "Start writing your case study or project details here...",
    tech: [domainSkills[0] || "Core Skill"],
    status: "Draft",
    views: 0,
    category: "Case Study"
  };
  
  const existing = loadProjects(accountId, profile);
  saveProjects(accountId, [newProject, ...existing]);
  return newProject;
}
