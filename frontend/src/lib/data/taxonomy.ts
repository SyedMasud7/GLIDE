export const DEMO_CREDENTIALS: Record<string, string> = {
  "student": "glide123",
  "finance": "finance123",
  "marketing": "market123",
  "engineer": "eng123",
  "designer": "design123",
  "data": "data123",
  "demo": "demo123"
}

export const DOMAINS = [
  "Technology",
  "AI & Data",
  "Finance & Accounting",
  "Marketing & Sales",
  "Engineering",
  "Design & Creative",
  "Human Resources",
  "Healthcare",
  "Operations & Supply Chain",
  "Other"
]

export const DOMAIN_CAREERS: Record<string, any[]> = {
  "Technology": [
    { id: "frontend", title: "Frontend Engineer", demand: "+18.4%" },
    { id: "backend", title: "Backend Engineer", demand: "+12.1%" },
    { id: "fullstack", title: "Full Stack Developer", demand: "+15.2%" },
    { id: "devops", title: "DevOps Engineer", demand: "+22.5%" }
  ],
  "AI & Data": [
    { id: "data_scientist", title: "Data Scientist", demand: "+28.4%" },
    { id: "data_analyst", title: "Data Analyst", demand: "+14.2%" },
    { id: "ml_engineer", title: "Machine Learning Engineer", demand: "+35.1%" },
    { id: "data_engineer", title: "Data Engineer", demand: "+21.0%" }
  ],
  "Finance & Accounting": [
    { id: "financial_analyst", title: "Financial Analyst", demand: "+8.4%" },
    { id: "investment_analyst", title: "Investment Analyst", demand: "+5.2%" },
    { id: "risk_analyst", title: "Risk Analyst", demand: "+11.1%" },
    { id: "accountant", title: "Accountant", demand: "+4.2%" }
  ],
  "Marketing & Sales": [
    { id: "digital_marketing", title: "Digital Marketing Specialist", demand: "+10.4%" },
    { id: "seo_specialist", title: "SEO Specialist", demand: "+8.2%" },
    { id: "brand_manager", title: "Brand Manager", demand: "+6.1%" },
    { id: "growth_marketing", title: "Growth Marketer", demand: "+14.5%" }
  ],
  "Engineering": [
    { id: "mechanical", title: "Mechanical Engineer", demand: "+6.4%" },
    { id: "civil", title: "Civil Engineer", demand: "+7.2%" },
    { id: "electrical", title: "Electrical Engineer", demand: "+8.1%" },
    { id: "industrial", title: "Industrial Engineer", demand: "+9.0%" }
  ],
  "Design & Creative": [
    { id: "ui_ux", title: "UI/UX Designer", demand: "+12.4%" },
    { id: "product_designer", title: "Product Designer", demand: "+14.2%" },
    { id: "graphic_designer", title: "Graphic Designer", demand: "+4.1%" },
    { id: "motion_designer", title: "Motion Designer", demand: "+9.5%" }
  ]
}

export const DOMAIN_SKILLS: Record<string, string[]> = {
  "Technology": ["React", "Node.js", "TypeScript", "AWS", "Docker", "System Design", "CI/CD", "GraphQL"],
  "AI & Data": ["Python", "SQL", "Machine Learning", "PyTorch", "TensorFlow", "Statistics", "Data Visualization"],
  "Finance & Accounting": ["Excel", "Financial Modeling", "Accounting", "Risk Analysis", "Valuation", "Power BI", "Corporate Finance"],
  "Marketing & Sales": ["SEO", "Google Analytics", "Content Strategy", "Market Research", "Copywriting", "CRM", "Paid Social"],
  "Engineering": ["AutoCAD", "SolidWorks", "Thermodynamics", "Manufacturing", "Finite Element Analysis", "Project Management", "Matlab"],
  "Design & Creative": ["Figma", "Typography", "User Research", "Wireframing", "Prototyping", "Adobe Creative Suite", "Design Systems"],
  "Default": ["Communication", "Problem Solving", "Project Management", "Leadership", "Data Analysis", "Presentation", "Collaboration"]
}

export const DOMAIN_RECOMMENDATIONS: Record<string, any> = {
  "Technology": {
    course: { title: "Advanced Architecture Patterns", provider: "Frontend Masters", gap: "System Design" },
    project: { title: "Build a CI/CD Pipeline", provider: "Self-guided", gap: "DevOps" },
    cert: { title: "AWS Solutions Architect", provider: "Amazon Web Services", gap: "Cloud Architecture" },
    action: "Build a full-stack web application"
  },
  "AI & Data": {
    course: { title: "Deep Learning Specialization", provider: "Coursera", gap: "Neural Networks" },
    project: { title: "Predictive Customer Churn Model", provider: "Self-guided", gap: "Applied ML" },
    cert: { title: "Google Professional Data Engineer", provider: "Google Cloud", gap: "Data Pipelines" },
    action: "Deploy a machine learning model to production"
  },
  "Finance & Accounting": {
    course: { title: "Advanced Financial Modeling", provider: "Corporate Finance Institute", gap: "Valuation" },
    project: { title: "DCF Valuation Case Study", provider: "Self-guided", gap: "Financial Analysis" },
    cert: { title: "CFA Level I Preparation", provider: "CFA Institute", gap: "Investment Analysis" },
    action: "Build a comprehensive financial forecasting model"
  },
  "Marketing & Sales": {
    course: { title: "Advanced Marketing Analytics", provider: "Google", gap: "Data-driven Marketing" },
    project: { title: "SEO Audit & Strategy Plan", provider: "Self-guided", gap: "Search Engine Optimization" },
    cert: { title: "Google Analytics Certification", provider: "Google", gap: "Analytics" },
    action: "Run and analyze a simulated ad campaign"
  },
  "Engineering": {
    course: { title: "Advanced CAD & Simulation", provider: "edX", gap: "FEA Modeling" },
    project: { title: "Manufacturing Optimization Case Study", provider: "Self-guided", gap: "Process Engineering" },
    cert: { title: "Six Sigma Green Belt", provider: "ASQ", gap: "Quality Control" },
    action: "Complete a reverse engineering and CAD design project"
  },
  "Design & Creative": {
    course: { title: "Advanced UX Research Methods", provider: "Interaction Design Foundation", gap: "User Testing" },
    project: { title: "End-to-End App Redesign", provider: "Self-guided", gap: "Product Design" },
    cert: { title: "Nielsen Norman UX Certification", provider: "NN/g", gap: "Usability" },
    action: "Publish a detailed UX case study to your portfolio"
  },
  "Default": {
    course: { title: "Strategic Problem Solving", provider: "LinkedIn Learning", gap: "Critical Thinking" },
    project: { title: "Cross-functional Case Study", provider: "Self-guided", gap: "Project Management" },
    cert: { title: "PMP Certification", provider: "PMI", gap: "Leadership" },
    action: "Complete a professional portfolio review"
  }
}

export function getSkillsForDomain(domain?: string) {
  if (!domain || !DOMAIN_SKILLS[domain]) return DOMAIN_SKILLS["Default"]
  return DOMAIN_SKILLS[domain]
}

export function getCareersForDomain(domain?: string) {
  if (!domain || !DOMAIN_CAREERS[domain]) {
    // Return a mix if none selected
    return [
      ...DOMAIN_CAREERS["Technology"].slice(0, 1),
      ...DOMAIN_CAREERS["Finance & Accounting"].slice(0, 1),
      ...DOMAIN_CAREERS["Marketing & Sales"].slice(0, 1),
      ...DOMAIN_CAREERS["Design & Creative"].slice(0, 1)
    ]
  }
  return DOMAIN_CAREERS[domain]
}

export function getRecommendationsForDomain(domain?: string) {
  if (!domain || !DOMAIN_RECOMMENDATIONS[domain]) return DOMAIN_RECOMMENDATIONS["Default"]
  return DOMAIN_RECOMMENDATIONS[domain]
}
