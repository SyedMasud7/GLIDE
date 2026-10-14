"""Taxonomy-backed skill extraction using spaCy phrase matching."""

from __future__ import annotations

from dataclasses import dataclass
from functools import lru_cache

import spacy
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
        _definition("Financial Analysis", "Finance", "financial modelling", "financial modeling"),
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
    )


@lru_cache(maxsize=1)
def _matcher() -> tuple[PhraseMatcher, dict[int, SkillDefinition]]:
    nlp = spacy.blank("en")
    matcher = PhraseMatcher(nlp.vocab, attr="LOWER")
    definitions_by_id: dict[int, SkillDefinition] = {}
    for item in taxonomy():
        aliases = (item.canonical,) + item.aliases
        patterns = [nlp.make_doc(alias) for alias in aliases]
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
    nlp = spacy.blank("en")
    prepared = matching_text(text)
    doc: Doc = nlp(prepared)
    matcher, definitions_by_id = _matcher()
    section_text = matching_text((sections or {}).get("skills", ""))
    results: dict[str, ExtractedSkill] = {}
    for match_id, start, end in matcher(doc):
        item = definitions_by_id.get(match_id)
        if item is None:
            continue
        evidence = doc[start:end].text
        confidence = 0.76
        if matching_text(item.canonical) in section_text or any(alias in section_text for alias in _canonical_aliases(item)):
            confidence += 0.12
        if normalized_key(evidence) == normalized_key(item.canonical):
            confidence += 0.06
        candidate = ExtractedSkill(item.canonical, item.category, min(confidence, 0.99), evidence)
        previous = results.get(item.canonical)
        if previous is None or candidate.confidence > previous.confidence:
            results[item.canonical] = candidate
    return sorted(results.values(), key=lambda item: item.canonical.casefold())


def skill_slug(name: str) -> str:
    return slugify(name)
