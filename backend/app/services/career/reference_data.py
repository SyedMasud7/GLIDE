"""Small, maintainable, multi-domain career reference dataset."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class SkillSeed:
    name: str
    category: str


@dataclass(frozen=True)
class RequirementSeed:
    skill: str
    requirement_type: str = "required"
    importance: str = "high"
    target_level: str = "proficient"
    priority: int = 1


@dataclass(frozen=True)
class CareerSeed:
    domain: str
    domain_slug: str
    name: str
    slug: str
    subdomain: str
    description: str
    typical_experience_level: str
    education_signals: dict
    requirements: tuple[RequirementSeed, ...]


REFERENCE_DOMAINS = (
    ("Technology & Data", "technology-data", "Technology, data, and information systems careers."),
    ("Finance & Accounting", "finance-accounting", "Finance, accounting, audit, and planning careers."),
    ("Marketing & Sales", "marketing-sales", "Customer, marketing, sales, and growth careers."),
    ("Human Resources", "human-resources", "People operations, recruiting, and workplace careers."),
    ("Engineering", "engineering", "Engineering and applied technical careers."),
    ("Design", "design", "Product, user experience, and visual design careers."),
    ("Healthcare", "healthcare", "Clinical, care, and healthcare support careers."),
    ("Education", "education", "Teaching, learning, and education program careers."),
    ("Research", "research", "Academic, applied, and scientific research careers."),
    ("Operations", "operations", "Business operations, supply chain, and delivery careers."),
    ("Management", "management", "Coordination, leadership, and delivery careers."),
)


REFERENCE_SKILLS = (
    SkillSeed("Python", "Technology"),
    SkillSeed("SQL", "Data & Analytics"),
    SkillSeed("Git", "Technology"),
    SkillSeed("Excel", "Data & Analytics"),
    SkillSeed("Statistics", "Data & Analytics"),
    SkillSeed("Data Analysis", "Data & Analytics"),
    SkillSeed("Power BI", "Data & Analytics"),
    SkillSeed("Tableau", "Data & Analytics"),
    SkillSeed("Data Science", "Data & Analytics"),
    SkillSeed("Artificial Intelligence", "Technology"),
    SkillSeed("Machine Learning", "Data & Analytics"),
    SkillSeed("Deep Learning", "Data & Analytics"),
    SkillSeed("Neural Networks", "Data & Analytics"),
    SkillSeed("NLP", "Data & Analytics"),
    SkillSeed("Computer Vision", "Data & Analytics"),
    SkillSeed("Generative AI", "Technology"),
    SkillSeed("Prompt Engineering", "Technology"),
    SkillSeed("Automation", "Technology"),
    SkillSeed("MLOps", "Technology"),
    SkillSeed("Cloud Computing", "Technology"),
    SkillSeed("Jupyter Notebook", "Technology"),
    SkillSeed("LLMs", "Technology"),
    SkillSeed("Communication", "Communication"),
    SkillSeed("Problem Solving", "Management"),
    SkillSeed("Accounting", "Accounting"),
    SkillSeed("Auditing", "Accounting"),
    SkillSeed("Financial Analysis", "Finance"),
    SkillSeed("Budgeting", "Finance"),
    SkillSeed("Marketing", "Marketing"),
    SkillSeed("Digital Marketing", "Marketing"),
    SkillSeed("Content Strategy", "Marketing"),
    SkillSeed("Sales", "Sales"),
    SkillSeed("Customer Relationship Management", "Sales",),
    SkillSeed("Recruiting", "Human Resources"),
    SkillSeed("Human Resources", "Human Resources"),
    SkillSeed("People Operations", "Human Resources"),
    SkillSeed("Mechanical Engineering", "Engineering"),
    SkillSeed("Civil Engineering", "Engineering"),
    SkillSeed("Electrical Engineering", "Engineering"),
    SkillSeed("CAD", "Engineering"),
    SkillSeed("Project Management", "Management"),
    SkillSeed("Team Leadership", "Management"),
    SkillSeed("Operations Management", "Operations"),
    SkillSeed("Supply Chain", "Operations"),
    SkillSeed("Product Design", "Design"),
    SkillSeed("UX Design", "Design"),
    SkillSeed("User Research", "Research"),
    SkillSeed("Figma", "Design"),
    SkillSeed("Graphic Design", "Design"),
    SkillSeed("Adobe Creative Suite", "Design"),
    SkillSeed("Patient Care", "Healthcare"),
    SkillSeed("Clinical Documentation", "Healthcare"),
    SkillSeed("Healthcare Administration", "Healthcare"),
    SkillSeed("Teaching", "Education"),
    SkillSeed("Curriculum Development", "Education"),
    SkillSeed("Classroom Management", "Education"),
    SkillSeed("Research Methods", "Research"),
    SkillSeed("Experimental Design", "Research"),
    SkillSeed("Technical Writing", "Communication"),
)


def _req(skill: str, kind: str = "required", importance: str = "high", level: str = "proficient", priority: int = 1) -> RequirementSeed:
    return RequirementSeed(skill, kind, importance, level, priority)


REFERENCE_CAREERS = (
    CareerSeed("Technology & Data", "technology-data", "Data Analyst", "data-analyst", "Analytics", "Analyzes operational and business data to support decisions.", "entry", {"fields": ["data", "statistics", "economics", "business", "mathematics"]}, (_req("SQL"), _req("Excel"), _req("Data Analysis"), _req("Statistics"), _req("Power BI", "preferred", "medium", "working", 2), _req("Communication", "preferred", "medium", "working", 2))),
    CareerSeed("Technology & Data", "technology-data", "Software Developer", "software-developer", "Application Development", "Builds and maintains software products and services.", "entry", {"fields": ["computer science", "software", "information systems", "engineering"]}, (_req("Python"), _req("Git"), _req("Problem Solving"), _req("Communication", "preferred", "medium", "working", 2), _req("SQL", "preferred", "medium", "working", 2))),
    CareerSeed("Technology & Data", "technology-data", "AI/ML Engineer", "ai-ml-engineer", "Artificial Intelligence & Machine Learning", "Designs and applies machine-learning systems and AI solutions to real-world problems.", "entry", {"fields": ["artificial intelligence", "machine learning", "computer science", "data science", "engineering"]}, (_req("Python"), _req("Artificial Intelligence"), _req("Machine Learning"), _req("Deep Learning"), _req("Statistics"), _req("NLP", "preferred", "medium", "working", 2), _req("SQL", "preferred", "medium", "working", 2), _req("Prompt Engineering", "preferred", "medium", "working", 2), _req("Cloud Computing", "preferred", "medium", "working", 2), _req("Problem Solving", "preferred", "medium", "working", 2))),
    CareerSeed("Technology & Data", "technology-data", "Machine Learning Engineer", "machine-learning-engineer", "Machine Learning Engineering", "Builds, evaluates, and deploys reliable machine-learning models and pipelines.", "entry", {"fields": ["machine learning", "computer science", "artificial intelligence", "data science", "engineering"]}, (_req("Python"), _req("Machine Learning"), _req("Statistics"), _req("SQL"), _req("Deep Learning", "preferred", "medium", "working", 2), _req("Cloud Computing", "preferred", "medium", "working", 2), _req("MLOps", "preferred", "medium", "working", 2), _req("Git", "preferred", "medium", "working", 2), _req("Communication", "preferred", "medium", "working", 2))),
    CareerSeed("Technology & Data", "technology-data", "Data Scientist", "data-scientist", "Data Science", "Uses statistical analysis, machine learning, and experimentation to generate actionable insights.", "entry", {"fields": ["data science", "statistics", "mathematics", "computer science", "artificial intelligence", "engineering"]}, (_req("Python"), _req("Statistics"), _req("SQL"), _req("Data Analysis"), _req("Machine Learning"), _req("Tableau", "preferred", "medium", "working", 2), _req("NLP", "preferred", "medium", "working", 2), _req("Cloud Computing", "preferred", "medium", "working", 2), _req("Communication", "preferred", "medium", "working", 2))),
    CareerSeed("Technology & Data", "technology-data", "Generative AI Engineer", "generative-ai-engineer", "Generative AI", "Builds generative AI applications using language models, prompt design, and evaluation practices.", "entry", {"fields": ["artificial intelligence", "computer science", "data science", "machine learning", "engineering"]}, (_req("Python"), _req("Artificial Intelligence"), _req("Machine Learning"), _req("Prompt Engineering"), _req("Generative AI"), _req("NLP", "preferred", "medium", "working", 2), _req("Deep Learning", "preferred", "medium", "working", 2), _req("LLMs", "preferred", "medium", "working", 2), _req("Cloud Computing", "preferred", "medium", "working", 2), _req("Communication", "preferred", "medium", "working", 2))),
    CareerSeed("Technology & Data", "technology-data", "AI Automation Engineer", "ai-automation-engineer", "AI Automation", "Applies AI and workflow automation to improve business processes and product operations.", "entry", {"fields": ["artificial intelligence", "computer science", "data science", "engineering", "information systems"]}, (_req("Python"), _req("Artificial Intelligence"), _req("Automation"), _req("Prompt Engineering"), _req("Machine Learning", "preferred", "medium", "working", 2), _req("NLP", "preferred", "medium", "working", 2), _req("Cloud Computing", "preferred", "medium", "working", 2), _req("SQL", "preferred", "medium", "working", 2), _req("Problem Solving", "preferred", "medium", "working", 2))),
    CareerSeed("Technology & Data", "technology-data", "NLP Engineer", "nlp-engineer", "Natural Language Processing", "Develops systems that understand, classify, generate, and retrieve human language.", "entry", {"fields": ["artificial intelligence", "computer science", "data science", "linguistics", "machine learning"]}, (_req("Python"), _req("NLP"), _req("Machine Learning"), _req("Statistics"), _req("Deep Learning", "preferred", "medium", "working", 2), _req("Prompt Engineering", "preferred", "medium", "working", 2), _req("SQL", "preferred", "medium", "working", 2), _req("Cloud Computing", "preferred", "medium", "working", 2), _req("Communication", "preferred", "medium", "working", 2))),
    CareerSeed("Technology & Data", "technology-data", "Computer Vision Engineer", "computer-vision-engineer", "Computer Vision", "Builds computer-vision systems for image and video understanding and automation.", "entry", {"fields": ["computer vision", "artificial intelligence", "computer science", "data science", "engineering"]}, (_req("Python"), _req("Artificial Intelligence"), _req("Machine Learning"), _req("Deep Learning"), _req("Computer Vision"), _req("Neural Networks", "preferred", "medium", "working", 2), _req("Statistics", "preferred", "medium", "working", 2), _req("Cloud Computing", "preferred", "medium", "working", 2))),
    CareerSeed("Technology & Data", "technology-data", "AI Content Creator", "ai-content-creator", "AI Content & Media", "Creates useful, responsible content with generative AI, prompt design, and communication skills.", "entry", {"fields": ["artificial intelligence", "communications", "media", "marketing", "computer science"]}, (_req("Artificial Intelligence"), _req("Prompt Engineering"), _req("Content Strategy"), _req("Communication"), _req("Generative AI", "preferred", "medium", "working", 2), _req("NLP", "preferred", "medium", "working", 2), _req("Tableau", "preferred", "low", "working", 3), _req("Problem Solving", "preferred", "medium", "working", 2))),
    CareerSeed("Finance & Accounting", "finance-accounting", "Accountant", "accountant", "Accounting", "Maintains financial records and supports reporting, controls, and audit work.", "entry", {"fields": ["accounting", "commerce", "finance"]}, (_req("Accounting"), _req("Excel"), _req("Auditing"), _req("Communication", "preferred", "medium", "working", 2), _req("Financial Analysis", "preferred", "medium", "working", 2))),
    CareerSeed("Finance & Accounting", "finance-accounting", "Financial Analyst", "financial-analyst", "Financial Planning", "Evaluates financial information for planning, performance, and investment decisions.", "entry", {"fields": ["finance", "economics", "accounting", "commerce"]}, (_req("Financial Analysis"), _req("Excel"), _req("Budgeting"), _req("Statistics", "preferred", "medium", "working", 2), _req("Communication", "preferred", "medium", "working", 2))),
    CareerSeed("Marketing & Sales", "marketing-sales", "Marketing Specialist", "marketing-specialist", "Marketing", "Plans and measures campaigns, content, and customer communications.", "entry", {"fields": ["marketing", "communications", "business"]}, (_req("Marketing"), _req("Digital Marketing"), _req("Content Strategy"), _req("Communication"), _req("Data Analysis", "preferred", "medium", "working", 2))),
    CareerSeed("Marketing & Sales", "marketing-sales", "Sales Operations Analyst", "sales-operations-analyst", "Sales Operations", "Improves sales processes, reporting, and customer operations.", "entry", {"fields": ["business", "sales", "marketing", "analytics"]}, (_req("Sales"), _req("Excel"), _req("Data Analysis"), _req("Communication"), _req("Customer Relationship Management", "preferred", "medium", "working", 2))),
    CareerSeed("Human Resources", "human-resources", "HR Specialist", "hr-specialist", "People Operations", "Supports recruiting, employee operations, and workplace programs.", "entry", {"fields": ["human resources", "psychology", "business", "management"]}, (_req("Human Resources"), _req("Recruiting"), _req("Communication"), _req("People Operations", "preferred", "medium", "working", 2), _req("Project Management", "preferred", "medium", "working", 2))),
    CareerSeed("Engineering", "engineering", "Mechanical Engineer", "mechanical-engineer", "Mechanical Systems", "Designs, tests, and improves mechanical systems and products.", "entry", {"fields": ["mechanical engineering", "engineering", "physics"]}, (_req("Mechanical Engineering"), _req("CAD"), _req("Problem Solving"), _req("Project Management", "preferred", "medium", "working", 2), _req("Excel", "preferred", "low", "working", 3))),
    CareerSeed("Engineering", "engineering", "Civil Engineer", "civil-engineer", "Civil Infrastructure", "Plans and supports construction, infrastructure, and civil works.", "entry", {"fields": ["civil engineering", "engineering", "construction"]}, (_req("Civil Engineering"), _req("CAD"), _req("Project Management"), _req("Problem Solving"), _req("Communication", "preferred", "medium", "working", 2))),
    CareerSeed("Engineering", "engineering", "Electrical Engineer", "electrical-engineer", "Electrical Systems", "Designs and evaluates electrical and electronic systems.", "entry", {"fields": ["electrical engineering", "electronics", "engineering", "physics"]}, (_req("Electrical Engineering"), _req("Problem Solving"), _req("Project Management"), _req("Data Analysis", "preferred", "medium", "working", 2), _req("Communication", "preferred", "medium", "working", 2))),
    CareerSeed("Design", "design", "UX Designer", "ux-designer", "Product Design", "Researches user needs and designs usable digital or physical experiences.", "entry", {"fields": ["design", "interaction design", "human computer interaction", "psychology"]}, (_req("UX Design"), _req("Figma"), _req("User Research"), _req("Product Design"), _req("Communication"))),
    CareerSeed("Design", "design", "Graphic Designer", "graphic-designer", "Visual Design", "Creates visual communication assets and brand or editorial design systems.", "entry", {"fields": ["graphic design", "visual communication", "design", "fine arts"]}, (_req("Graphic Design"), _req("Adobe Creative Suite"), _req("Communication"), _req("Product Design", "preferred", "medium", "working", 2))),
    CareerSeed("Healthcare", "healthcare", "Registered Nurse", "registered-nurse", "Clinical Care", "Provides safe patient care and maintains clinical documentation.", "entry", {"fields": ["nursing", "healthcare", "clinical science"]}, (_req("Patient Care"), _req("Clinical Documentation"), _req("Communication"), _req("Healthcare Administration", "preferred", "medium", "working", 2))),
    CareerSeed("Education", "education", "Teacher", "teacher", "Teaching", "Plans learning experiences and supports student development.", "entry", {"fields": ["education", "teaching", "subject studies"]}, (_req("Teaching"), _req("Curriculum Development"), _req("Classroom Management"), _req("Communication"))),
    CareerSeed("Research", "research", "Research Assistant", "research-assistant", "Applied Research", "Supports study design, evidence collection, analysis, and reporting.", "entry", {"fields": ["research", "science", "social science", "engineering", "economics"]}, (_req("Research Methods"), _req("Statistics"), _req("Experimental Design"), _req("Technical Writing"), _req("Communication", "preferred", "medium", "working", 2))),
    CareerSeed("Operations", "operations", "Operations Coordinator", "operations-coordinator", "Business Operations", "Coordinates processes, suppliers, reporting, and day-to-day delivery.", "entry", {"fields": ["business", "operations", "supply chain", "management"]}, (_req("Operations Management"), _req("Excel"), _req("Project Management"), _req("Communication"), _req("Supply Chain", "preferred", "medium", "working", 2))),
    CareerSeed("Management", "management", "Project Manager", "project-manager", "Delivery Management", "Plans and coordinates cross-functional work toward defined outcomes.", "mid", {"fields": ["management", "business", "engineering", "operations"]}, (_req("Project Management"), _req("Communication"), _req("Team Leadership"), _req("Operations Management", "preferred", "medium", "working", 2), _req("Budgeting", "preferred", "medium", "working", 2))),
)
