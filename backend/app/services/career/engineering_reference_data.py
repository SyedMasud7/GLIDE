"""Engineering careers and skills added after the first reference catalogue.

Kept apart from ``reference_data`` because older migrations read that module, and
changing it would change what they insert. No market demand index is defined for
these careers; screens show that none is available.
"""

from __future__ import annotations

from app.services.career.reference_data import CareerSeed, RequirementSeed, SkillSeed

TECHNOLOGY = ("Technology & Data", "technology-data")
ENGINEERING = ("Engineering", "engineering")

ENGINEERING_SKILLS = tuple(
    SkillSeed(name, category)
    for category, names in {
        "Technology": (
            "JavaScript",
            "TypeScript",
            "React",
            "HTML",
            "CSS",
            "Node.js",
            "REST APIs",
            "FastAPI",
            "Java",
            "C++",
            "Docker",
            "Kubernetes",
            "Linux",
            "AWS",
            "Cybersecurity",
        ),
        "Data & Analytics": ("PostgreSQL", "PyTorch", "TensorFlow", "scikit-learn", "Pandas", "NumPy"),
        "Engineering": (
            "Embedded C",
            "Microcontrollers",
            "Circuit Design",
            "PCB Design",
            "Digital Electronics",
            "Verilog",
            "VLSI Design",
            "MATLAB",
            "Power Systems",
            "Power Electronics",
            "SolidWorks",
            "Finite Element Analysis",
            "Manufacturing Processes",
            "Quality Control",
            "Thermodynamics",
            "Structural Analysis",
            "AutoCAD",
            "Construction Materials",
            "Aerodynamics",
            "Aircraft Structures",
            "Flight Mechanics",
        ),
    }.items()
    for name in names
)


def _career(
    domain: tuple[str, str],
    name: str,
    subdomain: str,
    description: str,
    fields: tuple[str, ...],
    required: tuple[str, ...],
    preferred: tuple[str, ...],
) -> CareerSeed:
    slug = name.casefold().replace(" ", "-")
    requirements = tuple(RequirementSeed(skill) for skill in required) + tuple(
        RequirementSeed(skill, "preferred", "medium", "working", 2) for skill in preferred
    )
    return CareerSeed(
        *domain, name, slug, subdomain, description, "entry", {"fields": list(fields)}, requirements
    )


ENGINEERING_CAREERS = (
    _career(
        TECHNOLOGY,
        "Backend Developer",
        "Software",
        "Builds the services, databases and APIs behind applications.",
        ("computer", "software", "information"),
        ("Python", "SQL", "REST APIs", "Git", "Problem Solving"),
        ("Docker", "Linux", "Cloud Computing", "Communication"),
    ),
    _career(
        TECHNOLOGY,
        "Full-Stack Developer",
        "Software",
        "Builds both the user interface and the services of web applications.",
        ("computer", "software", "information"),
        ("JavaScript", "React", "REST APIs", "SQL", "Git"),
        ("TypeScript", "Node.js", "HTML", "CSS", "Docker"),
    ),
    _career(
        TECHNOLOGY,
        "Cloud Engineer",
        "Infrastructure",
        "Builds and runs applications and infrastructure on cloud platforms.",
        ("computer", "software", "information"),
        ("Cloud Computing", "Linux", "Docker", "Python", "Problem Solving"),
        ("AWS", "Kubernetes", "Automation", "Cybersecurity", "Git"),
    ),
    _career(
        TECHNOLOGY,
        "Deep Learning Engineer",
        "Artificial Intelligence",
        "Designs, trains and deploys neural network models.",
        ("computer", "artificial", "intelligence", "data"),
        ("Python", "Deep Learning", "Neural Networks", "Machine Learning", "Statistics"),
        ("PyTorch", "Computer Vision", "NLP", "MLOps", "Git"),
    ),
    _career(
        ENGINEERING,
        "Embedded Systems Engineer",
        "Electronics",
        "Develops the hardware-level software inside electronic devices.",
        ("electronics", "electrical", "communication", "embedded"),
        ("Embedded C", "Microcontrollers", "Digital Electronics", "Circuit Design", "Problem Solving"),
        ("C++", "PCB Design", "Linux", "Git"),
    ),
    _career(
        ENGINEERING,
        "VLSI Engineer",
        "Electronics",
        "Designs and verifies integrated circuits.",
        ("electronics", "electrical", "communication", "vlsi"),
        ("VLSI Design", "Verilog", "Digital Electronics", "Circuit Design", "Problem Solving"),
        ("Python", "Linux", "MATLAB"),
    ),
    _career(
        ENGINEERING,
        "Power Systems Engineer",
        "Electrical",
        "Plans and analyses how electricity is generated, carried and used.",
        ("electrical", "power", "energy"),
        ("Power Systems", "Electrical Engineering", "Circuit Design", "Problem Solving"),
        ("Power Electronics", "MATLAB", "Project Management", "Data Analysis"),
    ),
    _career(
        ENGINEERING,
        "Mechanical Design Engineer",
        "Mechanical",
        "Designs mechanical parts and checks that they perform safely.",
        ("mechanical", "design", "production"),
        ("Mechanical Engineering", "CAD", "SolidWorks", "Finite Element Analysis", "Problem Solving"),
        ("Manufacturing Processes", "Thermodynamics", "Communication"),
    ),
    _career(
        ENGINEERING,
        "Manufacturing Engineer",
        "Mechanical",
        "Plans and improves how products are made.",
        ("mechanical", "manufacturing", "production", "industrial"),
        ("Manufacturing Processes", "Quality Control", "CAD", "Problem Solving"),
        ("Mechanical Engineering", "Automation", "Project Management", "Data Analysis"),
    ),
    _career(
        ENGINEERING,
        "Structural Engineer",
        "Civil",
        "Analyses and designs buildings, bridges and other structures.",
        ("civil", "structural", "construction"),
        ("Structural Analysis", "Civil Engineering", "Finite Element Analysis", "Problem Solving"),
        ("AutoCAD", "Construction Materials", "Project Management", "Communication"),
    ),
    _career(
        ENGINEERING,
        "Civil Design Engineer",
        "Civil",
        "Prepares designs and drawings for roads, buildings and services.",
        ("civil", "construction", "infrastructure"),
        ("Civil Engineering", "AutoCAD", "Structural Analysis", "Problem Solving"),
        ("CAD", "Construction Materials", "Project Management", "Communication"),
    ),
    _career(
        ENGINEERING,
        "Aerospace Engineer",
        "Aeronautical",
        "Analyses and develops aircraft and spacecraft systems.",
        ("aeronautical", "aerospace", "mechanical"),
        ("Aerodynamics", "Aircraft Structures", "Flight Mechanics", "Problem Solving"),
        ("MATLAB", "Finite Element Analysis", "Thermodynamics", "CAD"),
    ),
    _career(
        ENGINEERING,
        "Aeronautical Design Engineer",
        "Aeronautical",
        "Designs aircraft components and checks their strength and shape.",
        ("aeronautical", "aerospace", "mechanical"),
        ("CAD", "Aircraft Structures", "Aerodynamics", "Finite Element Analysis", "Problem Solving"),
        ("SolidWorks", "MATLAB", "Manufacturing Processes"),
    ),
)
