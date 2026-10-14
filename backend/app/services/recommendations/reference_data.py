"""Controlled local reference data for Pass 7 recommendations.

These entries are product reference/demo data, not verified external course or
certification claims. They are deliberately kept in code until a reviewed,
versioned catalog source is introduced.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class LearningReference:
    title: str
    description: str
    stage: str
    difficulty: str
    estimated_hours: int


@dataclass(frozen=True)
class CertificationReference:
    name: str
    provider: str
    level: str
    skills: tuple[str, ...]
    career_slugs: tuple[str, ...]
    estimated_hours: int


@dataclass(frozen=True)
class ProjectReference:
    title: str
    description: str
    expected_outcome: str
    difficulty: str
    skills: tuple[str, ...]


def _learning(skill: str, stage: str, difficulty: str, hours: int) -> LearningReference:
    return LearningReference(
        title=f"{skill}: applied development plan",
        description=f"Build practical evidence for {skill} through a bounded, career-relevant learning plan.",
        stage=stage,
        difficulty=difficulty,
        estimated_hours=hours,
    )


LEARNING_REFERENCES: dict[str, LearningReference] = {
    "Python": _learning("Python", "Core Skills", "intermediate", 24),
    "SQL": _learning("SQL", "Foundation", "beginner", 18),
    "Git": _learning("Git", "Foundation", "beginner", 10),
    "Excel": _learning("Excel", "Foundation", "beginner", 14),
    "Statistics": _learning("Statistics", "Core Skills", "intermediate", 24),
    "Data Analysis": _learning("Data Analysis", "Core Skills", "intermediate", 28),
    "Power BI": _learning("Power BI", "Applied Skills", "intermediate", 20),
    "Communication": _learning("Communication", "Foundation", "beginner", 12),
    "Problem Solving": _learning("Problem Solving", "Core Skills", "intermediate", 16),
    "Accounting": _learning("Accounting", "Core Skills", "intermediate", 24),
    "Auditing": _learning("Auditing", "Applied Skills", "intermediate", 20),
    "Financial Analysis": _learning("Financial Analysis", "Core Skills", "intermediate", 28),
    "Budgeting": _learning("Budgeting", "Applied Skills", "intermediate", 18),
    "Marketing": _learning("Marketing", "Foundation", "beginner", 16),
    "Digital Marketing": _learning("Digital Marketing", "Core Skills", "intermediate", 22),
    "Content Strategy": _learning("Content Strategy", "Applied Skills", "intermediate", 18),
    "Sales": _learning("Sales", "Core Skills", "intermediate", 20),
    "Customer Relationship Management": _learning("Customer Relationship Management", "Applied Skills", "intermediate", 16),
    "Recruiting": _learning("Recruiting", "Core Skills", "intermediate", 18),
    "Human Resources": _learning("Human Resources", "Foundation", "beginner", 20),
    "People Operations": _learning("People Operations", "Applied Skills", "intermediate", 18),
    "Mechanical Engineering": _learning("Mechanical Engineering", "Core Skills", "intermediate", 32),
    "Civil Engineering": _learning("Civil Engineering", "Core Skills", "intermediate", 32),
    "Electrical Engineering": _learning("Electrical Engineering", "Core Skills", "intermediate", 32),
    "CAD": _learning("CAD", "Applied Skills", "intermediate", 24),
    "Project Management": _learning("Project Management", "Core Skills", "intermediate", 20),
    "Team Leadership": _learning("Team Leadership", "Applied Skills", "advanced", 20),
    "Operations Management": _learning("Operations Management", "Core Skills", "intermediate", 22),
    "Supply Chain": _learning("Supply Chain", "Applied Skills", "intermediate", 24),
    "Product Design": _learning("Product Design", "Core Skills", "intermediate", 24),
    "UX Design": _learning("UX Design", "Core Skills", "intermediate", 24),
    "User Research": _learning("User Research", "Applied Skills", "intermediate", 18),
    "Figma": _learning("Figma", "Foundation", "beginner", 12),
    "Graphic Design": _learning("Graphic Design", "Core Skills", "intermediate", 24),
    "Adobe Creative Suite": _learning("Adobe Creative Suite", "Applied Skills", "intermediate", 24),
    "Patient Care": _learning("Patient Care", "Core Skills", "intermediate", 30),
    "Clinical Documentation": _learning("Clinical Documentation", "Applied Skills", "intermediate", 18),
    "Healthcare Administration": _learning("Healthcare Administration", "Applied Skills", "intermediate", 20),
    "Teaching": _learning("Teaching", "Core Skills", "intermediate", 24),
    "Curriculum Development": _learning("Curriculum Development", "Applied Skills", "intermediate", 20),
    "Classroom Management": _learning("Classroom Management", "Applied Skills", "intermediate", 18),
    "Research Methods": _learning("Research Methods", "Core Skills", "intermediate", 24),
    "Experimental Design": _learning("Experimental Design", "Applied Skills", "advanced", 24),
    "Technical Writing": _learning("Technical Writing", "Applied Skills", "intermediate", 16),
}


CERTIFICATION_REFERENCES = (
    CertificationReference(
        "GLIDE Data Foundations Certificate",
        "GLIDE reference catalog",
        "foundation",
        ("SQL", "Data Analysis", "Statistics"),
        ("data-analyst", "research-assistant"),
        30,
    ),
    CertificationReference(
        "GLIDE Financial Analysis Certificate",
        "GLIDE reference catalog",
        "professional",
        ("Financial Analysis", "Excel", "Budgeting"),
        ("financial-analyst", "accountant"),
        32,
    ),
    CertificationReference(
        "GLIDE Digital Marketing Certificate",
        "GLIDE reference catalog",
        "professional",
        ("Digital Marketing", "Content Strategy", "Data Analysis"),
        ("marketing-specialist", "sales-operations-analyst"),
        28,
    ),
    CertificationReference(
        "GLIDE People Operations Certificate",
        "GLIDE reference catalog",
        "professional",
        ("Human Resources", "Recruiting", "People Operations"),
        ("hr-specialist",),
        26,
    ),
    CertificationReference(
        "GLIDE Engineering Project Certificate",
        "GLIDE reference catalog",
        "professional",
        ("Project Management", "Problem Solving", "Communication"),
        ("mechanical-engineer", "civil-engineer", "electrical-engineer"),
        26,
    ),
    CertificationReference(
        "GLIDE Product Design Certificate",
        "GLIDE reference catalog",
        "professional",
        ("UX Design", "User Research", "Figma"),
        ("ux-designer", "graphic-designer"),
        28,
    ),
    CertificationReference(
        "GLIDE Healthcare Administration Certificate",
        "GLIDE reference catalog",
        "professional",
        ("Healthcare Administration", "Clinical Documentation", "Communication"),
        ("registered-nurse",),
        24,
    ),
    CertificationReference(
        "GLIDE Learning Practice Certificate",
        "GLIDE reference catalog",
        "professional",
        ("Teaching", "Curriculum Development", "Classroom Management"),
        ("teacher",),
        26,
    ),
    CertificationReference(
        "GLIDE Operations Certificate",
        "GLIDE reference catalog",
        "professional",
        ("Operations Management", "Project Management", "Supply Chain"),
        ("operations-coordinator", "project-manager"),
        30,
    ),
)


PROJECT_REFERENCES: dict[str, ProjectReference] = {
    "Python": ProjectReference("Build an automated data workflow", "Create a small, documented workflow that transforms input data into a useful output.", "A reproducible workflow with tests and an explanation of design choices.", "intermediate", ("Python", "Git")),
    "SQL": ProjectReference("Build a decision-ready reporting dataset", "Design queries and a small reporting dataset around a clear business question.", "A query-backed report with documented assumptions and validation checks.", "beginner", ("SQL", "Data Analysis")),
    "Data Analysis": ProjectReference("Investigate a domain decision with data", "Frame a question, analyze a bounded dataset, and communicate evidence-based findings.", "A concise analysis with reproducible steps, findings, and limitations.", "intermediate", ("Data Analysis", "Statistics", "Communication")),
    "Financial Analysis": ProjectReference("Create a financial planning case", "Build a transparent planning case using assumptions, scenarios, and a decision summary.", "A reviewable model showing assumptions, scenarios, and recommendations.", "intermediate", ("Financial Analysis", "Excel", "Budgeting")),
    "Accounting": ProjectReference("Document a monthly close control workflow", "Map a small accounting workflow and identify controls, exceptions, and evidence.", "A process map and control checklist for a realistic accounting scenario.", "intermediate", ("Accounting", "Auditing")),
    "Digital Marketing": ProjectReference("Measure a multi-channel campaign", "Plan a bounded campaign measurement approach with audience, content, and outcome signals.", "A campaign brief and measurement dashboard specification.", "intermediate", ("Digital Marketing", "Content Strategy", "Data Analysis")),
    "Recruiting": ProjectReference("Design a structured hiring workflow", "Create a fair, evidence-based workflow for a defined recruiting scenario.", "A workflow, evaluation rubric, and candidate communication plan.", "intermediate", ("Recruiting", "Human Resources", "Communication")),
    "Mechanical Engineering": ProjectReference("Develop a mechanical design review", "Document a bounded mechanical design problem, constraints, alternatives, and test plan.", "A design review package with assumptions and validation criteria.", "advanced", ("Mechanical Engineering", "CAD", "Problem Solving")),
    "CAD": ProjectReference("Produce a constrained CAD concept", "Create a concept that demonstrates dimensions, constraints, and iteration notes.", "A reviewable CAD concept and design rationale.", "intermediate", ("CAD", "Mechanical Engineering")),
    "UX Design": ProjectReference("Run a user-centered redesign study", "Investigate a user problem, prototype alternatives, and connect decisions to evidence.", "A research summary, prototype, and usability findings.", "intermediate", ("UX Design", "User Research", "Figma")),
    "Patient Care": ProjectReference("Improve a patient-care documentation flow", "Map a safe, bounded care scenario and communicate the documentation and handoff needs.", "A process improvement proposal with safety and communication considerations.", "advanced", ("Patient Care", "Clinical Documentation")),
    "Teaching": ProjectReference("Design an evidence-informed learning unit", "Create a learning unit with objectives, activities, assessment, and reflection.", "A complete unit plan with measurable learning outcomes.", "intermediate", ("Teaching", "Curriculum Development", "Classroom Management")),
    "Research Methods": ProjectReference("Plan a reproducible research study", "Define a focused question, method, evidence plan, and limitations.", "A study protocol with analysis and reproducibility notes.", "advanced", ("Research Methods", "Experimental Design", "Technical Writing")),
    "Operations Management": ProjectReference("Map and improve an operating process", "Analyze a process, identify constraints, and propose measurable improvements.", "A process map, improvement plan, and success measures.", "intermediate", ("Operations Management", "Project Management")),
    "Project Management": ProjectReference("Deliver a cross-functional project plan", "Plan a bounded project with milestones, risks, dependencies, and communication.", "A delivery-ready plan with milestone and risk evidence.", "intermediate", ("Project Management", "Communication", "Team Leadership")),
}


CATEGORY_PROJECT_REFERENCES: dict[str, ProjectReference] = {
    "Technology": ProjectReference("Build an applied technology solution", "Create a small solution that demonstrates the target technology skill in context.", "A documented working solution with tests or validation notes.", "intermediate", ()),
    "Data & Analytics": ProjectReference("Answer a practical question with evidence", "Use a bounded dataset or model to answer a domain question and explain limitations.", "A reproducible analysis with findings and limitations.", "intermediate", ()),
    "Finance": PROJECT_REFERENCES["Financial Analysis"],
    "Accounting": PROJECT_REFERENCES["Accounting"],
    "Marketing": PROJECT_REFERENCES["Digital Marketing"],
    "Human Resources": PROJECT_REFERENCES["Recruiting"],
    "Engineering": PROJECT_REFERENCES["Mechanical Engineering"],
    "Design": PROJECT_REFERENCES["UX Design"],
    "Healthcare": PROJECT_REFERENCES["Patient Care"],
    "Education": PROJECT_REFERENCES["Teaching"],
    "Research": PROJECT_REFERENCES["Research Methods"],
    "Management": PROJECT_REFERENCES["Project Management"],
    "Operations": PROJECT_REFERENCES["Operations Management"],
    "Communication": PROJECT_REFERENCES["Project Management"],
}
