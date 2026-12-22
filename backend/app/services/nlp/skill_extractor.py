"""Taxonomy-backed skill extraction using spaCy phrase matching."""

from __future__ import annotations

from dataclasses import dataclass
from functools import lru_cache

import spacy
from spacy.language import Language
from spacy.matcher import PhraseMatcher
from spacy.tokens import Doc

from app.services.nlp.normalizer import matching_text, normalized_key, slugify


@dataclass(frozen=True)
class SkillDefinition:
    canonical: str
    category: str
    aliases: tuple[str, ...] = ()


@dataclass(frozen=True)
class ExtractedSkill:
    canonical: str
    category: str
    confidence: float
    evidence: str


def _definition(canonical: str, category: str, *aliases: str) -> SkillDefinition:
    return SkillDefinition(canonical, category, tuple(aliases))


@lru_cache(maxsize=1)
def taxonomy() -> tuple[SkillDefinition, ...]:
    """Return an extensible, cross-domain seed taxonomy.

    This is a vocabulary seed, not a career recommendation list. New domains
    can extend it without changing extraction or persistence code.
    """

    return (
        _definition("Python", "Technology", "py"),
        _definition("JavaScript", "Technology", "js", "ecmascript"),
        _definition("TypeScript", "Technology", "ts"),
        _definition("Java", "Technology"),
        _definition("C++", "Technology", "cpp"),
        _definition("C#", "Technology", "c sharp"),
        _definition("SQL", "Data & Analytics"),
        _definition("PostgreSQL", "Data & Analytics", "postgres", "pgsql"),
        _definition("MySQL", "Data & Analytics"),
        _definition("MongoDB", "Data & Analytics", "mongo"),
        _definition("Excel", "Data & Analytics", "microsoft excel"),
        _definition("Power BI", "Data & Analytics", "powerbi"),
        _definition("Tableau", "Data & Analytics"),
        _definition("Data Science", "Data & Analytics", "data scientist"),
        _definition("Artificial Intelligence", "Technology", "ai"),
        _definition("Machine Learning", "Data & Analytics", "ml", "machine-learning"),
        _definition("Deep Learning", "Data & Analytics", "deep-learning"),
        _definition("Neural Networks", "Data & Analytics", "neural network"),
        _definition("NLP", "Data & Analytics", "natural language processing"),
        _definition("Computer Vision", "Data & Analytics"),
        _definition("Generative AI", "Technology", "genai", "generative artificial intelligence"),
        _definition("Prompt Engineering", "Technology", "prompt-engineering"),
        _definition("Automation", "Technology", "workflow automation"),
        _definition("MLOps", "Technology", "machine learning operations"),
        _definition("Cloud Computing", "Technology", "cloud"),
        _definition("Jupyter Notebook", "Technology", "jupyter", "jupyter notebooks"),
        _definition("LLMs", "Technology", "llm", "large language models"),
        _definition("Statistics", "Data & Analytics"),
        _definition("Data Analysis", "Data & Analytics", "data analytics"),
        _definition("React", "Technology", "react.js", "reactjs"),
        _definition("Angular", "Technology", "angular.js", "angularjs"),
        _definition("Django", "Technology"),
        _definition("FastAPI", "Technology"),
        _definition("Node.js", "Technology", "node", "nodejs"),
        _definition("Git", "Technology", "version control"),
        _definition("AWS", "Technology", "amazon web services"),
        _definition("Docker", "Technology"),
        _definition("Cybersecurity", "Technology", "cyber security", "information security"),
        _definition("Accounting", "Accounting"),
        _definition("Financial Analysis", "Finance"),
        _definition("Budgeting", "Finance"),
        _definition("Auditing", "Accounting"),
        _definition("Marketing", "Marketing"),
        _definition("Digital Marketing", "Marketing"),
        _definition("Content Strategy", "Marketing"),
        _definition("Sales", "Sales"),
        _definition("Negotiation", "Sales", "negotiating"),
        _definition("Customer Relationship Management", "Sales", "crm"),
        _definition("Recruiting", "Human Resources", "recruitment", "talent acquisition"),
        _definition("People Operations", "Human Resources", "people ops"),
        _definition("Project Management", "Management", "project coordination"),
        _definition("Operations Management", "Operations"),
        _definition("Supply Chain", "Operations", "supply chain management"),
        _definition("Mechanical Engineering", "Engineering"),
        _definition("Civil Engineering", "Engineering"),
        _definition("Electrical Engineering", "Engineering"),
        _definition("CAD", "Engineering", "computer aided design", "computer-aided design"),
        _definition("Product Design", "Design"),
        _definition("UX Design", "Design", "user experience design", "ux"),
        _definition("User Research", "Research"),
        _definition("Figma", "Design"),
        _definition("Graphic Design", "Design"),
        _definition("Adobe Creative Suite", "Design", "adobe creative cloud"),
        _definition("Research Methods", "Research"),
        _definition("Communication", "Communication", "communication skills"),
        _definition("Technical Writing", "Communication"),
        _definition("Public Speaking", "Communication"),
        _definition("Team Leadership", "Management", "leadership"),
        _definition("Teaching", "Education", "instruction"),
        _definition("Curriculum Development", "Education"),
        _definition("Patient Care", "Healthcare"),
        _definition("Clinical Documentation", "Healthcare"),
        _definition("Healthcare Administration", "Healthcare"),
        _definition("Clinical Research", "Healthcare", "clinical trials"),
        _definition("Human Resources", "Human Resources", "hr"),
        _definition("Classroom Management", "Education"),
        _definition("Experimental Design", "Research"),
        _definition("Problem Solving", "Management", "problem-solving"),
        _definition("Data Entry", "Other"),
        _definition("HTML", "Technology", "html5"),
        _definition("CSS", "Technology", "css3"),
        _definition("REST APIs", "Technology", "rest api", "restful api", "restful apis", "api development"),
        _definition("Kubernetes", "Technology", "k8s"),
        _definition("Linux", "Technology", "ubuntu"),
        _definition("PyTorch", "Data & Analytics", "torch"),
        _definition("TensorFlow", "Data & Analytics", "keras"),
        _definition("scikit-learn", "Data & Analytics", "sklearn"),
        _definition("Pandas", "Data & Analytics"),
        _definition("NumPy", "Data & Analytics"),
        _definition("Embedded C", "Engineering", "embedded systems", "embedded programming"),
        _definition("Microcontrollers", "Engineering", "microcontroller", "arduino", "stm32"),
        _definition("Circuit Design", "Engineering", "circuit analysis"),
        _definition("PCB Design", "Engineering", "pcb layout"),
        _definition("Digital Electronics", "Engineering", "digital logic", "digital design"),
        _definition("Verilog", "Engineering", "systemverilog"),
        _definition("VLSI Design", "Engineering", "vlsi"),
        _definition("MATLAB", "Engineering", "simulink"),
        _definition("Power Systems", "Engineering", "power system"),
        _definition("Power Electronics", "Engineering"),
        _definition("SolidWorks", "Engineering", "solid works"),
        _definition("Finite Element Analysis", "Engineering", "fea", "ansys"),
        _definition("Manufacturing Processes", "Engineering", "manufacturing process"),
        _definition("Quality Control", "Engineering", "quality assurance"),
        _definition("Thermodynamics", "Engineering"),
        _definition("Structural Analysis", "Engineering", "staad pro", "staad.pro", "etabs"),
        _definition("AutoCAD", "Engineering", "auto cad"),
        _definition("Construction Materials", "Engineering"),
        _definition("Aerodynamics", "Engineering"),
        _definition("Aircraft Structures", "Engineering", "aircraft structure"),
        _definition("Flight Mechanics", "Engineering", "flight dynamics"),
        _definition("Networking", "Technology", "computer networks", "computer networking", "tcp ip", "ccna"),
        _definition("CI/CD", "Technology", "continuous integration", "jenkins", "github actions"),
        _definition("Software Testing", "Technology", "manual testing", "test automation", "selenium"),
        _definition(
            "Mobile App Development",
            "Technology",
            "android development",
            "ios development",
            "app development",
        ),
        _definition("Kotlin", "Technology"),
        _definition("Flutter", "Technology"),
        _definition("Construction Management", "Engineering", "site supervision", "site management"),
        _definition(
            "Quantity Surveying",
            "Engineering",
            "quantity estimation",
            "bill of quantities",
            "estimation and costing",
        ),
        _definition("Surveying", "Engineering", "land surveying", "total station"),
        _definition(
            "BIM", "Engineering", "revit", "building information modelling", "building information modeling"
        ),
        _definition("Geotechnical Engineering", "Engineering", "soil mechanics", "foundation engineering"),
        _definition(
            "Transportation Planning",
            "Engineering",
            "transportation engineering",
            "traffic engineering",
            "highway engineering",
        ),
        _definition("Environmental Engineering", "Engineering"),
        _definition("Water Treatment", "Engineering", "wastewater treatment", "waste water treatment"),
        _definition("Chemical Engineering", "Engineering"),
        _definition("Process Design", "Engineering", "aspen plus", "aspen hysys", "process simulation"),
        _definition("Automotive Engineering", "Engineering", "automobile engineering"),
        _definition("Robotics", "Engineering", "robot operating system"),
        _definition("Control Systems", "Engineering", "control engineering", "plc programming", "scada"),
        _definition("Industrial Engineering", "Engineering"),
        _definition("Lean Manufacturing", "Engineering", "lean production", "5s", "kaizen"),
        _definition("Six Sigma", "Engineering", "dmaic"),
        _definition("Biomedical Engineering", "Engineering", "biomedical instrumentation"),
        _definition("Medical Devices", "Engineering", "medical device"),
        _definition("Renewable Energy", "Engineering", "solar energy", "wind energy", "solar pv"),
        _definition(
            "Health and Safety", "Engineering", "occupational safety", "workplace safety", "industrial safety"
        ),
        _definition("Taxation", "Accounting", "income tax", "gst", "goods and services tax"),
        _definition("Cost Accounting", "Accounting", "costing"),
        _definition("Tally", "Accounting", "tally erp", "tally prime", "tallyprime"),
        _definition("Financial Modelling", "Finance", "financial modeling"),
        _definition("Investment Analysis", "Finance", "equity research", "portfolio management", "valuation"),
        _definition("Risk Management", "Finance", "risk assessment"),
        _definition("Banking", "Finance", "retail banking"),
        _definition("Brand Management", "Marketing", "branding"),
        _definition("Market Research", "Marketing", "consumer research"),
        _definition("SEO", "Marketing", "search engine optimisation", "search engine optimization"),
        _definition("Social Media Marketing", "Marketing", "social media management"),
        _definition("Public Relations", "Marketing", "media relations"),
        _definition("Business Development", "Sales", "lead generation"),
        _definition("Customer Service", "Sales", "customer support", "guest relations"),
        _definition(
            "Training and Development", "Human Resources", "learning and development", "employee training"
        ),
        _definition("Employee Relations", "Human Resources", "employee engagement", "industrial relations"),
        _definition("Business Analysis", "Management", "requirements gathering", "requirement gathering"),
        _definition("Strategic Planning", "Management", "business strategy", "strategic management"),
        _definition("Product Management", "Management"),
        _definition("Agile", "Management", "scrum", "kanban"),
        _definition("Stakeholder Management", "Management", "stakeholder engagement"),
        _definition("Logistics", "Operations", "warehousing"),
        _definition("Procurement", "Operations", "purchasing", "vendor management"),
        _definition("Inventory Management", "Operations", "inventory control", "stock control"),
        _definition("Event Planning", "Operations", "event management", "event coordination"),
        _definition("Architectural Design", "Design", "architectural drawing", "architectural drafting"),
        _definition("Interior Design", "Design", "space planning"),
        _definition("Fashion Design", "Design", "garment construction", "pattern making"),
        _definition("Animation", "Design", "motion graphics", "2d animation", "3d animation"),
        _definition("3D Modelling", "Design", "3d modeling", "blender", "sketchup", "3ds max"),
        _definition("Typography", "Design"),
        _definition("Pharmacology", "Healthcare"),
        _definition("Dispensing", "Healthcare", "medication dispensing", "dispensing of medicines"),
        _definition("Physiotherapy", "Healthcare", "physical therapy", "exercise therapy"),
        _definition("Anatomy", "Healthcare", "human anatomy"),
        _definition(
            "Laboratory Techniques", "Healthcare", "lab techniques", "laboratory testing", "sample analysis"
        ),
        _definition("Nutrition", "Healthcare", "dietetics", "diet planning"),
        _definition("Counselling", "Healthcare", "counseling", "psychotherapy"),
        _definition("Public Health", "Healthcare", "community health", "epidemiology"),
        _definition("Social Work", "Healthcare", "community outreach"),
        _definition("Instructional Design", "Education", "e learning design", "course design"),
        _definition("Assessment Design", "Education", "student assessment", "rubric design"),
        _definition("Mentoring", "Education", "tutoring"),
        _definition("Biology", "Research"),
        _definition("Microbiology", "Research"),
        _definition("Biotechnology", "Research", "molecular biology", "pcr"),
        _definition("Chemistry", "Research", "organic chemistry"),
        _definition("Analytical Chemistry", "Research", "hplc", "chromatography", "spectroscopy"),
        _definition("Economics", "Research", "econometrics"),
        _definition("Policy Analysis", "Research", "public policy"),
        _definition("GIS", "Research", "arcgis", "qgis", "geographic information systems"),
        _definition("Legal Research", "Law", "case law research"),
        _definition("Legal Drafting", "Law", "drafting contracts", "contract drafting"),
        _definition("Contract Law", "Law", "contract management"),
        _definition("Regulatory Compliance", "Law", "compliance management", "regulatory affairs"),
        _definition("Journalism", "Media", "news writing", "news reporting"),
        _definition("Copywriting", "Media", "content writing", "copy writing"),
        _definition("Editing", "Media", "copy editing", "proofreading"),
        _definition("Video Editing", "Media", "premiere pro", "final cut pro", "davinci resolve"),
        _definition("Photography", "Media"),
        _definition("Hospitality Management", "Hospitality", "hotel management", "front office operations"),
        _definition("Food Safety", "Hospitality", "haccp", "food hygiene"),
        _definition("Travel Planning", "Hospitality", "itinerary planning", "tour planning"),
        _definition("Agronomy", "Agriculture", "crop management", "crop production"),
        _definition("Soil Science", "Agriculture", "soil testing"),
        _definition("Food Processing", "Agriculture", "food preservation"),
        _definition(
            "Environmental Assessment",
            "Agriculture",
            "environmental impact assessment",
            "environmental monitoring",
        ),
    )


@lru_cache(maxsize=1)
def _tokenizer() -> Language:
    """Building it takes far longer than using it, so it is built once."""

    return spacy.blank("en")


@lru_cache(maxsize=1)
def _matcher() -> tuple[PhraseMatcher, dict[int, SkillDefinition]]:
    nlp = _tokenizer()
    matcher = PhraseMatcher(nlp.vocab, attr="LOWER")
    definitions_by_id: dict[int, SkillDefinition] = {}
    for item in taxonomy():
        aliases = (item.canonical,) + item.aliases
        patterns = [nlp.make_doc(matching_text(alias)) for alias in aliases]
        match_id = nlp.vocab.strings.add(item.canonical)
        matcher.add(item.canonical, patterns)
        definitions_by_id[match_id] = item
    return matcher, definitions_by_id


def _canonical_aliases(item: SkillDefinition) -> tuple[str, ...]:
    return tuple(normalized_key(alias) for alias in (item.canonical,) + item.aliases)


def extract_skills(text: str, sections: dict[str, str] | None = None) -> list[ExtractedSkill]:
    """Extract only phrases supported by the reviewed taxonomy."""

    if not text.strip():
        return []
    doc: Doc = _tokenizer()(matching_text(text))
    matcher, definitions_by_id = _matcher()
    section_text = matching_text((sections or {}).get("skills", ""))
    results: dict[str, ExtractedSkill] = {}
    for match_id, start, end in matcher(doc):
        item = definitions_by_id.get(match_id)
        if item is None:
            continue
        evidence = doc[start:end].text
        # "Communication" is also part of course and department names.
        if evidence == "communication" and evidence not in section_text:
            continue
        confidence = 0.76
        if matching_text(item.canonical) in section_text or any(
            alias in section_text for alias in _canonical_aliases(item)
        ):
            confidence += 0.12
        if normalized_key(evidence) == normalized_key(item.canonical):
            confidence += 0.06
        candidate = ExtractedSkill(item.canonical, item.category, min(confidence, 0.99), evidence)
        previous = results.get(item.canonical)
        if previous is None or candidate.confidence > previous.confidence:
            results[item.canonical] = candidate
    return sorted(results.values(), key=lambda item: item.canonical.casefold())


def skill_slug(name: str) -> str:
    """Slug that keeps names such as C, C++ and C# apart."""

    return slugify(name.replace("+", "p").replace("#", " sharp"))
