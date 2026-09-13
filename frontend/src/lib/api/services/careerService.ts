import type { 
  CareerContext, Career, Recommendation, Certification, SkillGap 
} from '../../types/domain';

// TODO: Replace all mocked functions with real API calls to backend intelligence.

export const careerService = {
  getCareerRecommendations: async (_context: CareerContext): Promise<Career[]> => {
    // Current UI mock extracted from CareerExplorer
    return [
      {
        id: "frontend",
        role: "Frontend Engineer",
        title: "Frontend Engineer",
        matchScore: 92,
        demand: "High",
        growth: "+15%",
        missingSkills: ["Testing (Jest/Cypress)", "GraphQL", "Web3 (Optional)"],
        matchedSkills: ["React", "TypeScript", "Next.js", "Tailwind CSS"],
        openings: "4,200",
        confidence: "Very High",
        whyMatch: "Your strong foundation in React and TypeScript directly correlates with 92% of current open frontend requirements in your target market.",
        pathway: [
          { step: 1, title: "Master State Management", description: "Deep dive into Redux Toolkit or Zustand." },
          { step: 2, title: "Testing Mastery", description: "Write comprehensive Jest and Cypress suites." },
          { step: 3, title: "System Design", description: "Learn frontend architecture and Webpack/Vite internals." }
        ]
      },
      {
        id: "fullstack",
        role: "Full Stack Developer",
        title: "Full Stack Developer",
        matchScore: 78,
        demand: "Very High",
        growth: "+22%",
        missingSkills: ["Node.js", "Docker", "AWS/GCP"],
        matchedSkills: ["React", "TypeScript", "SQL"],
        openings: "8,500",
        confidence: "Medium",
        whyMatch: "While you possess the required frontend stack, the gap in cloud deployment and Node.js lowers your immediate readiness score for full-stack.",
        pathway: [
          { step: 1, title: "Backend Basics", description: "Build REST APIs with Node.js and Express." },
          { step: 2, title: "Database Architecture", description: "Master PostgreSQL and Prisma ORM." },
          { step: 3, title: "Cloud Deployment", description: "Deploy full-stack apps on AWS or Vercel." }
        ]
      },
      {
        id: "ux",
        role: "UX Engineer",
        title: "UX Engineer",
        matchScore: 85,
        demand: "Medium",
        growth: "+8%",
        missingSkills: ["Figma Advanced", "User Research"],
        matchedSkills: ["React", "CSS Animation", "Accessibility"],
        openings: "1,200",
        confidence: "High",
        whyMatch: "Your demonstrated experience with advanced CSS and accessibility gives you a strong edge, needing only formal design tool proficiency.",
        pathway: [
          { step: 1, title: "Figma Fundamentals", description: "Learn auto-layout, components, and variables." },
          { step: 2, title: "User Research", description: "Conduct usability studies and A/B testing." },
          { step: 3, title: "Design Systems", description: "Build a complete, accessible design system." }
        ]
      }
    ];
  },

  getCareerPathway: async (context: CareerContext) => {
    // Determine title based on context.careerDomain
    let title = "Software Engineer";
    if (context.careerDomain === 'Data & AI') {
      title = "AI/ML Engineer";
    } else if (context.careerDomain === 'Design') {
      title = "Product Designer";
    }

    // Default mock steps from CareerPathways
    return {
      title,
      steps: [
        {
          id: "step1",
          phase: "Foundation",
          title: "Core Proficiency",
          description: "Establish strong fundamentals in required technical domains.",
          duration: "3-6 Months",
          requirements: ["Data Structures", "System Design Basics"],
          milestones: [
            { label: "Complete foundational certifications", status: "completed" as const },
            { label: "Build initial portfolio projects", status: "current" as const },
            { label: "Master primary programming language", status: "pending" as const }
          ]
        },
        {
          id: "step2",
          phase: "Specialization",
          title: "Domain Expertise",
          description: "Deep dive into specific architectural patterns and advanced tools.",
          duration: "6-12 Months",
          requirements: ["Cloud Infrastructure", "Advanced Architectures"],
          milestones: [
            { label: "Acquire cloud certification (AWS/GCP)", status: "pending" as const },
            { label: "Contribute to complex open-source", status: "pending" as const },
            { label: "Deploy scalable backend services", status: "pending" as const }
          ]
        },
        {
          id: "step3",
          phase: "Leadership",
          title: "Technical Leadership",
          description: "Lead initiatives, design scalable systems, and mentor peers.",
          duration: "1-2 Years",
          requirements: ["System Architecture", "Team Mentorship"],
          milestones: [
            { label: "Lead a major feature deployment", status: "pending" as const },
            { label: "Design cross-service architecture", status: "pending" as const },
            { label: "Present at technical reviews", status: "pending" as const }
          ]
        }
      ]
    };
  },

  getLearningRoadmap: async (context: CareerContext) => {
    // Current UI mock from LearningRoadmap
    return {
      title: context.targetCareer || "Software Engineer",
      milestones: [
        {
          id: "m1",
          title: "Frontend Architecture",
          status: "in-progress",
          progress: 65,
          courses: [
            { id: "c1", title: "Advanced React Patterns", provider: "FrontendMasters", duration: "8h", type: "Course" },
            { id: "c2", title: "State Management at Scale", provider: "Pluralsight", duration: "4h", type: "Course" }
          ]
        },
        {
          id: "m2",
          title: "System Design",
          status: "locked",
          progress: 0,
          courses: [
            { id: "c3", title: "Grokking the System Design", provider: "Educative", duration: "12h", type: "Course" },
            { id: "c4", title: "Microservices Architecture", provider: "O'Reilly", duration: "6h", type: "Book" }
          ]
        }
      ]
    };
  },

  getCertifications: async (_context: CareerContext): Promise<Certification[]> => {
    // Current UI mock from CertificationIntelligence
    return [
      {
        id: "cert1",
        name: "AWS Certified Solutions Architect",
        provider: "Amazon Web Services",
        skills: ["Cloud Architecture", "AWS", "Security"],
        level: "Professional",
        duration: "3-4 Months",
        relevance: 95,
        salaryBoost: "+18%",
        trending: true
      },
      {
        id: "cert2",
        name: "Google Cloud Professional Data Engineer",
        provider: "Google Cloud",
        skills: ["BigQuery", "Data Pipelines", "Machine Learning"],
        level: "Professional",
        duration: "3-5 Months",
        relevance: 88,
        salaryBoost: "+22%",
        trending: true
      },
      {
        id: "cert3",
        name: "Certified Kubernetes Administrator (CKA)",
        provider: "Cloud Native Computing Foundation",
        skills: ["Kubernetes", "Container Orchestration", "DevOps"],
        level: "Advanced",
        duration: "2-3 Months",
        relevance: 85,
        salaryBoost: "+15%",
        trending: false
      }
    ];
  },

  getSkillGaps: async (_context: CareerContext): Promise<SkillGap[]> => {
    // Current UI mock from SkillIntelligence
    return [
      { skill: "System Design", gap: 35, currentLevel: 45, requiredLevel: 80, importance: "Critical", status: "learning", trend: "up" },
      { skill: "Cloud Architecture (AWS)", gap: 20, currentLevel: 60, requiredLevel: 80, importance: "High", status: "missing", trend: "stable" },
      { skill: "GraphQL", gap: 15, currentLevel: 55, requiredLevel: 70, importance: "Medium", status: "missing", trend: "down" },
      { skill: "Next.js", gap: 5, currentLevel: 85, requiredLevel: 90, importance: "High", status: "acquired", trend: "up" }
    ];
  },

  getNextBestMoves: async (_context: CareerContext): Promise<Recommendation[]> => {
    // Current UI mock from next-best-move.ts
    return [
      {
        id: "nbm1",
        type: "certification",
        title: "AWS Certified Developer",
        description: "Your target roles frequently require AWS expertise. Earning this certification will increase your profile match score by 15%.",
        effort: "Medium (40hrs)",
        impact: "High",
        metric: "+15%",
        metricLabel: "Match Score",
        action: "View Certification Path"
      },
      {
        id: "nbm2",
        type: "skill",
        title: "Master System Design",
        description: "You have a 30% gap in System Design compared to peers at your target level. Focus on this to unlock senior roles.",
        effort: "High (60hrs)",
        impact: "Very High",
        metric: "+30%",
        metricLabel: "Skill Gap Closure",
        action: "Start Learning Module"
      },
      {
        id: "nbm3",
        type: "portfolio",
        title: "Deploy a Full-Stack Project",
        description: "Your portfolio lacks a deployed full-stack application. Adding one will prove your end-to-end capabilities.",
        effort: "Medium (25hrs)",
        impact: "Medium",
        metric: "2x",
        metricLabel: "Interview Rate",
        action: "View Project Templates"
      }
    ];
  },

  getProjectTemplates: async (_context: CareerContext) => {
    // Current UI mock from PortfolioStudio
    return [
      {
        id: "p1",
        title: "Real-time Collaboration Workspace",
        difficulty: "Advanced",
        techStack: ["React", "WebSockets", "Node.js", "Redis"],
        skillsDemonstrated: ["System Design", "Real-time Data", "State Management"],
        timeEstimate: "3-4 weeks",
        marketValue: "High Demand",
        description: "Build a Notion-clone with real-time multiplayer editing to demonstrate complex state management and WebSocket proficiency."
      },
      {
        id: "p2",
        title: "AI-Powered Analytics Dashboard",
        difficulty: "Intermediate",
        techStack: ["Next.js", "Tailwind", "OpenAI API", "PostgreSQL"],
        skillsDemonstrated: ["API Integration", "Data Visualization", "Full-stack"],
        timeEstimate: "2-3 weeks",
        marketValue: "Trending",
        description: "Create a SaaS dashboard that ingests data and uses LLMs to generate text insights and charts."
      }
    ];
  },
  
  getCareerReadiness: async (_context: CareerContext) => {
    // Extracted from CareerReadiness
    return {
      overallScore: 78,
      readinessLevel: "Interview Ready",
      metrics: [
        { label: "Technical Skills", score: 85, delta: "+5%" },
        { label: "System Design", score: 62, delta: "+12%" },
        { label: "Soft Skills", score: 90, delta: "0%" },
        { label: "Experience", score: 75, delta: "+2%" }
      ],
      radarData: [
        { subject: 'Frontend', A: 90, fullMark: 100 },
        { subject: 'Backend', A: 65, fullMark: 100 },
        { subject: 'Cloud/DevOps', A: 40, fullMark: 100 },
        { subject: 'System Design', A: 62, fullMark: 100 },
        { subject: 'Architecture', A: 55, fullMark: 100 },
        { subject: 'Testing', A: 80, fullMark: 100 },
      ]
    };
  }
};
