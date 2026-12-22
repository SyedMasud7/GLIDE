"""Build an editable ATS resume draft from existing evidence only.

The draft contains text found in the uploaded resume and, where a section is
absent there, records from the same person's GLIDE profile. Nothing is written,
rephrased or inferred: gaps are reported for the person to fill in themselves.
"""

from __future__ import annotations

import re
import textwrap
from dataclasses import dataclass, field
from datetime import date

from app.models.individual import IndividualProfile
from app.schemas.ats_resume import (
    MAX_ENTRIES,
    MAX_LINES,
    MAX_LONG_TEXT,
    MAX_SHORT_TEXT,
    AtsContact,
    AtsEntry,
    AtsKeywordCoverage,
    AtsMissingItem,
    AtsResume,
)
from app.services.nlp.normalizer import skill_key
from app.services.nlp.pipeline import EXTRACTED_RECORD_NOTE
from app.services.resume.sections import OTHER_SECTION, match_heading

ENTRY_SECTIONS = ("experience", "internships", "projects", "education", "certifications", "achievements")
# Each line of these sections is an item of its own.
LIST_SECTIONS = ("certifications", "achievements")

_BULLET_RE = re.compile(r"^(?:[•●◦▪‣∙·*\uf0b7]|[-–—](?=\s))\s*")
_DATE_RE = re.compile(r"\b(?:19|20)\d{2}\b")
_INTERN_RE = re.compile(r"\bintern(?:ship)?\b", re.IGNORECASE)
_EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
_PHONE_RE = re.compile(r"(?<![\w/])\+?\d[\d\s().-]{7,}\d(?!\w)")
_LINK_RE = re.compile(r"(?:https?://|www\.)\S+|\b(?:linkedin|github)\.com/\S+", re.IGNORECASE)
_LOCATION_RE = re.compile(r"^[^\W\d_][^\d|@:]*,\s*[^\d|@:]+$")
_CONTACT_LABEL_RE = re.compile(
    r"\b(?:e-?mail|phone|mobile|contact|tel|address|location|linkedin|github|portfolio|website)\s*:",
    re.IGNORECASE,
)
_DOCUMENT_TITLE_RE = re.compile(r"(?:resume|résumé|curriculum vitae|cv)", re.IGNORECASE)
# Column titles of a qualifications table, which are not a qualification themselves.
_TABLE_HEADER_RE = re.compile(
    r"(?:(?:qualification|degree|course|institution|college|school|board|university|year|result|marks|percentage|cgpa)s?[\s/|]*){3,}",
    re.IGNORECASE,
)
_DEGREE_START_RE = re.compile(
    r"(?:b\.?\s?e|b\.?\s?tech|b\.?\s?sc|b\.?\s?com|b\.?\s?a|m\.?\s?e|m\.?\s?tech|m\.?\s?sc|mba|ph\.?\s?d|bachelor|master|diploma)\b",
    re.IGNORECASE,
)
_SEPARATOR_RE = re.compile(r"\s*[|•·]\s*|\s{3,}")

_MISSING_MESSAGES = {
    "summary": "No professional summary was found. Add two or three sentences in your own words.",
    "skills": "No skills were found.",
    "experience": "No work experience or internship was found. Add it only if you have some.",
    "education": "No education was found.",
    "projects": "No projects were found.",
    "certifications": "No certifications were found. Leave this empty if you have none.",
    "achievements": "No achievements were found. Leave this empty if you have none.",
}


@dataclass
class ResumeLines:
    """Resume lines grouped by section, with unrecognised text kept apart."""

    header: list[str] = field(default_factory=list)
    sections: dict[str, list[str]] = field(default_factory=dict)
    unplaced: list[str] = field(default_factory=list)


@dataclass
class _ParsedEntry:
    """An entry being assembled, before the length limits are applied."""

    heading: str = ""
    details: str = ""
    bullets: list[str] = field(default_factory=list)

    def to_schema(self) -> AtsEntry:
        """Move over-long headings into bullets, so that no text is cut off."""

        short = {"heading": self.heading, "details": self.details}
        overflow = [text for text in short.values() if len(text) > MAX_SHORT_TEXT]
        return AtsEntry(
            **{name: text for name, text in short.items() if len(text) <= MAX_SHORT_TEXT},
            bullets=_wrap([*overflow, *self.bullets])[:MAX_LINES],
        )


@dataclass
class AtsDraft:
    resume: AtsResume
    sources: dict[str, str]
    strengths: list[str]
    missing: list[AtsMissingItem]
    unplaced: list[str]


def _wrap(lines: list[str]) -> list[str]:
    return [part for line in lines for part in textwrap.wrap(line, MAX_LONG_TEXT)]


def split_lines(text: str) -> ResumeLines:
    grouped = ResumeLines()
    target = grouped.header
    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        heading = match_heading(line)
        if heading is None:
            target.append(line)
            continue
        section, inline_text = heading
        if section == OTHER_SECTION:
            target = grouped.unplaced
            target.append(line)
        else:
            target = grouped.sections.setdefault(section, [])
        if inline_text:
            target.append(inline_text)
    return grouped


def _is_continuation(line: str) -> bool:
    """PDF text wraps long lines; the remainder normally starts in lower case."""

    return (line[0].islower() or line[0] == "→") and not _LINK_RE.match(line)


def _is_sentence(line: str) -> bool:
    return line.endswith(".") and len(line.split()) > 4


def _join_details(existing: str, line: str) -> str:
    if existing.endswith((":", " of", " and")):
        return f"{existing} {line}"
    return f"{existing} | {line}" if existing else line


def _starts_new_entry(entry: _ParsedEntry, line: str, section: str) -> bool:
    if entry.bullets:
        return True
    has_date = bool(_DATE_RE.search(f"{entry.heading} {entry.details}"))
    if has_date and (_DATE_RE.search(line) or section == "education" and _DEGREE_START_RE.match(line)):
        return True
    return section == "projects" and bool(entry.details) and ":" not in line


def parse_entries(lines: list[str], section: str) -> list[AtsEntry]:
    """Group section lines into entries without changing their wording."""

    entries: list[_ParsedEntry] = []
    for raw_line in lines:
        line = _BULLET_RE.sub("", raw_line).strip()
        if not line or (section == "education" and _TABLE_HEADER_RE.fullmatch(line)):
            continue
        is_bullet = line != raw_line.strip()
        current = entries[-1] if entries else None

        unfinished = bool(current and current.bullets and current.bullets[-1].endswith(","))
        if current and not is_bullet and (_is_continuation(line) or unfinished):
            if current.bullets:
                current.bullets[-1] += f" {line}"
            elif current.details:
                current.details += f" {line}"
            else:
                current.heading += f" {line}"
        elif section in LIST_SECTIONS or current is None:
            entries.append(_ParsedEntry(heading=line))
        elif is_bullet or _is_sentence(line) or _LINK_RE.fullmatch(line):
            current.bullets.append(line)
        elif _starts_new_entry(current, line, section):
            entries.append(_ParsedEntry(heading=line))
        else:
            current.details = _join_details(current.details, line)
    return [entry.to_schema() for entry in entries]


def parse_skills(lines: list[str]) -> list[str]:
    """Keep skill lines, and groups such as ``Databases: SQL``, as written."""

    skills: list[str] = []
    for raw_line in lines:
        line = _BULLET_RE.sub("", raw_line).strip()
        if not line:
            continue
        if skills and (skills[-1].endswith(",") or _is_continuation(line)):
            skills[-1] += f" {line}"
        else:
            skills.append(line)
    return _wrap(skills)


def _looks_like_name(text: str) -> bool:
    words = text.split()
    return (
        len(text) <= 80
        and 1 <= len(words) <= 5
        and all(re.fullmatch(r"[^\W\d_][^\d_@:/]*", word) for word in words)
    )


def parse_contact(header: list[str], known_name: str = "") -> tuple[AtsContact, str, list[str]]:
    """Return contact details, any introductory paragraph, and leftover lines.

    When the header holds ``known_name``, text above it is a letterhead, such as a
    college name, and is left over.
    """

    contact = AtsContact()
    introduction = ""
    leftover: list[str] = []
    name_key = " ".join(known_name.casefold().split())
    in_letterhead = bool(name_key) and any(
        " ".join(part.casefold().split()) == name_key
        for line in header
        for part in _SEPARATOR_RE.split(line.strip())
    )
    for line in header:
        email, phone = _EMAIL_RE.search(line), _PHONE_RE.search(_LINK_RE.sub(" ", line))
        contact.email = contact.email or (email.group(0)[:MAX_SHORT_TEXT] if email else "")
        contact.phone = contact.phone or (phone.group(0).strip()[:MAX_SHORT_TEXT] if phone else "")
        contact.links.extend(link.rstrip(".,;|") for link in _LINK_RE.findall(line))
        remainder = _LINK_RE.sub("|", line)
        for value in (email, phone):
            if value:
                remainder = remainder.replace(value.group(0), "|")
        for part in _SEPARATOR_RE.split(_CONTACT_LABEL_RE.sub("|", remainder)):
            text = part.strip(" ,;-–|")
            if not text or _DOCUMENT_TITLE_RE.fullmatch(text):
                continue
            if in_letterhead and " ".join(text.casefold().split()) != name_key:
                leftover.append(text)
                continue
            in_letterhead = False
            if not contact.name and _looks_like_name(text):
                contact.name = text
            elif len(text) > 80:
                introduction = f"{introduction} {text}".strip()
            elif not contact.location and _LOCATION_RE.match(text):
                contact.location = text
            elif not contact.headline:
                contact.headline = text
            else:
                leftover.append(text)
    contact.links = [link for link in dict.fromkeys(contact.links) if len(link) <= MAX_SHORT_TEXT][:10]
    return contact, introduction, leftover


def _date_range(start: date | None, end: date | None, *, is_current: bool = False) -> str:
    end_text = "Present" if is_current else end.strftime("%b %Y") if end else ""
    return " - ".join(filter(None, (start.strftime("%b %Y") if start else "", end_text)))


def _details(*values: str | None) -> str:
    return " | ".join(value for value in values if value)[:MAX_SHORT_TEXT]


def _profile_entries(profile: IndividualProfile, section: str) -> list[AtsEntry]:
    """Return records the person entered. Records GLIDE read from a resume are guesses, so they are left out."""

    if section in ("experience", "internships"):
        wants_internships = section == "internships"
        return [
            AtsEntry(
                heading=item.title,
                details=_details(
                    item.company_name,
                    _date_range(item.start_date, item.end_date, is_current=item.is_current),
                ),
                bullets=_description_lines(item.description),
            )
            for item in profile.experience
            if item.description != EXTRACTED_RECORD_NOTE
            and bool(_INTERN_RE.search(item.title)) == wants_internships
        ]
    if section == "education":
        return [
            AtsEntry(
                heading=" in ".join(filter(None, (item.degree, item.field_of_study)))[:MAX_SHORT_TEXT]
                or item.institution,
                details=_details(
                    item.institution if item.degree or item.field_of_study else None,
                    _date_range(item.start_date, item.end_date),
                ),
                bullets=_description_lines(item.description),
            )
            for item in profile.education
            if item.description != EXTRACTED_RECORD_NOTE
        ]
    if section == "projects":
        return [
            AtsEntry(
                heading=item.title,
                details=_details(
                    _date_range(item.started_at, item.completed_at), item.url, item.repository_url
                ),
                bullets=_description_lines(item.description),
            )
            for item in profile.portfolio_projects
            if item.is_public
        ]
    if section == "certifications":
        return [
            AtsEntry(
                heading=item.certification.name,
                details=_details(item.certification.issuer, _date_range(item.issued_at, None)),
            )
            for item in profile.certifications
        ]
    return []


def _description_lines(description: str | None) -> list[str]:
    lines = (_BULLET_RE.sub("", line).strip() for line in (description or "").splitlines())
    return _wrap([line for line in lines if line])[:MAX_LINES]


def _fill_contact(contact: AtsContact, profile: IndividualProfile) -> str:
    """Complete missing contact fields from the profile and report the source."""

    from_resume = any((contact.name, contact.email, contact.phone))
    profile_values = {
        "name": f"{profile.first_name} {profile.last_name}".strip(),
        "headline": profile.headline or "",
        "email": profile.account.email,
        "phone": profile.phone or "",
        "location": profile.location.name if profile.location else "",
    }
    used_profile = False
    for name, value in profile_values.items():
        if value and not getattr(contact, name):
            setattr(contact, name, value)
            used_profile = True
    if from_resume and used_profile:
        return "resume_and_profile"
    return "resume" if from_resume else "profile"


def _missing_items(resume: AtsResume) -> list[AtsMissingItem]:
    missing = [
        AtsMissingItem(section="contact", message=f"No {name} was found.")
        for name in ("email", "phone", "location")
        if not getattr(resume.contact, name)
    ]
    for section, message in _MISSING_MESSAGES.items():
        present = getattr(resume, section) or (section == "experience" and resume.internships)
        if not present:
            missing.append(AtsMissingItem(section=section, message=message))
    for section in ("experience", "internships"):
        for entry in getattr(resume, section):
            if not _DATE_RE.search(f"{entry.heading} {entry.details}"):
                missing.append(
                    AtsMissingItem(section=section, message=f"No dates found for “{entry.heading}”.")
                )
            if not entry.bullets:
                missing.append(
                    AtsMissingItem(
                        section=section, message=f"No responsibilities listed for “{entry.heading}”."
                    )
                )
    return missing


def _strengths(resume: AtsResume, sources: dict[str, str]) -> list[str]:
    """Describe structural facts that hold for the uploaded resume itself."""

    in_resume = {name for name, source in sources.items() if source != "profile"}
    strengths = []
    if "contact" in in_resume and resume.contact.email and resume.contact.phone:
        strengths.append("Contact details include an email address and phone number.")
    if "summary" in in_resume:
        strengths.append("Includes a professional summary.")
    if "skills" in in_resume:
        strengths.append("Skills are listed under a recognisable heading.")
    roles = [
        entry
        for name in ("experience", "internships")
        if name in in_resume
        for entry in getattr(resume, name)
    ]
    if roles and all(_DATE_RE.search(f"{entry.heading} {entry.details}") for entry in roles):
        strengths.append("Every role shows its dates.")
    if any(re.search(r"\d", bullet) for entry in roles for bullet in entry.bullets):
        strengths.append("At least one responsibility includes a number.")
    if "education" in in_resume:
        strengths.append("Education is clearly labelled.")
    if "projects" in in_resume:
        strengths.append("Projects are listed separately.")
    return strengths


def build_ats_draft(
    text: str, profile: IndividualProfile, detected_skills: list[str] | None = None
) -> AtsDraft:
    """Arrange resume text and profile records into standard ATS sections."""

    grouped = split_lines(text)
    contact, introduction, leftover = parse_contact(
        grouped.header, f"{profile.first_name} {profile.last_name}"
    )
    resume = AtsResume(contact=contact)
    sources = {"contact": _fill_contact(contact, profile)}

    summary = " ".join(_BULLET_RE.sub("", line) for line in grouped.sections.get("summary", []))
    # A word split over two lines, such as "AI-" and "powered".
    summary = re.sub(r"(\w-) (?=[a-z])", r"\1", summary)
    summary_parts = _wrap([summary or introduction])
    resume.summary = summary_parts[0] if summary_parts else ""
    unplaced = [*leftover, *grouped.unplaced, *summary_parts[1:]]
    if resume.summary:
        sources["summary"] = "resume"

    resume.skills = parse_skills(grouped.sections.get("skills", []))[:MAX_LINES]
    if resume.skills:
        sources["skills"] = "resume"
    elif detected_skills:
        resume.skills = [", ".join(detected_skills)]
        sources["skills"] = "resume"
    elif profile.skills:
        resume.skills = [", ".join(sorted(item.skill.name for item in profile.skills))]
        sources["skills"] = "profile"

    parsed = {name: parse_entries(grouped.sections.get(name, []), name) for name in ENTRY_SECTIONS}
    internships = [entry for entry in parsed["experience"] if _INTERN_RE.search(entry.heading)]
    parsed["experience"] = [entry for entry in parsed["experience"] if entry not in internships]
    parsed["internships"] = internships + parsed["internships"]
    # Work history is taken from one source only, so that no role appears twice.
    has_resume_roles = bool(parsed["experience"] or parsed["internships"])
    for name in ENTRY_SECTIONS:
        entries = parsed[name]
        source = "resume"
        if not entries and not (has_resume_roles and name in ("experience", "internships")):
            entries, source = _profile_entries(profile, name), "profile"
        if entries:
            setattr(resume, name, entries[:MAX_ENTRIES])
            unplaced.extend(entry.heading for entry in entries[MAX_ENTRIES:])
            sources[name] = source

    return AtsDraft(
        resume=resume,
        sources=sources,
        strengths=_strengths(resume, sources),
        missing=_missing_items(resume),
        unplaced=unplaced,
    )


def keyword_coverage(
    target_career: str | None, required_skills: list[str], resume_skills: list[str]
) -> AtsKeywordCoverage:
    """Compare target-career skills with the skills detected in the resume."""

    known = {skill_key(name) for name in resume_skills}
    return AtsKeywordCoverage(
        target_career=target_career,
        found=[name for name in required_skills if skill_key(name) in known],
        not_found=[name for name in required_skills if skill_key(name) not in known],
    )
