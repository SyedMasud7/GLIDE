"""Resume section vocabulary shared by text extraction and ATS export."""

from __future__ import annotations

import re

OTHER_SECTION = "other"
MAX_HEADING_LENGTH = 60

_HEADINGS: dict[str, tuple[str, ...]] = {
    "summary": (
        "summary",
        "professional summary",
        "career summary",
        "executive summary",
        "profile",
        "professional profile",
        "objective",
        "career objective",
        "about me",
    ),
    "skills": (
        "skills",
        "technical skills",
        "key skills",
        "core skills",
        "skills and tools",
        "skill set",
        "technical proficiencies",
        "core competencies",
        "professional skills",
    ),
    "education": (
        "education",
        "academic background",
        "educational qualifications",
        "academic qualifications",
    ),
    "experience": (
        "experience",
        "work experience",
        "professional experience",
        "employment",
        "employment history",
        "work history",
        "relevant experience",
    ),
    "internships": ("internship", "internships", "internship experience", "internships and training"),
    "projects": ("projects", "academic projects", "personal projects", "key projects", "project experience"),
    "certifications": (
        "certifications",
        "certification",
        "certificates",
        "licenses and certifications",
        "courses and certifications",
        "certifications and courses",
    ),
    "achievements": (
        "achievements",
        "awards",
        "awards and achievements",
        "achievements and awards",
        "honors and awards",
        "accomplishments",
    ),
    # Recognised only so that their text is not mistaken for the section above.
    OTHER_SECTION: (
        "languages",
        "languages known",
        "hobbies",
        "interests",
        "hobbies and interests",
        "references",
        "declaration",
        "personal details",
        "personal information",
        "publications",
        "volunteering",
        "volunteer experience",
        "extracurricular",
        "extracurricular activities",
        "extra curricular activities",
        "soft skills",
        "strengths",
        "courses",
        "relevant coursework",
        "career focus",
    ),
}
_SECTION_BY_HEADING = {heading: section for section, names in _HEADINGS.items() for heading in names}


def _heading_key(line: str) -> str:
    letters = re.sub(r"[^a-z ]", " ", line.casefold().replace("&", " and "))
    return " ".join(letters.split())


def match_heading(line: str) -> tuple[str, str] | None:
    """Return ``(section, text after the heading)`` when a line is a heading.

    ``Skills: Python, SQL`` is a heading with inline text. Inline text is not
    accepted for "other" headings, because ``Languages: Python`` is a normal
    line inside a skills section.
    """

    stripped = line.strip()
    if len(stripped) <= MAX_HEADING_LENGTH:
        section = _SECTION_BY_HEADING.get(_heading_key(stripped))
        if section is not None:
            return section, ""
    label, separator, remainder = stripped.partition(":")
    section = _SECTION_BY_HEADING.get(_heading_key(label)) if separator and remainder.strip() else None
    if section is None or section == OTHER_SECTION:
        return None
    return section, remainder.strip()
