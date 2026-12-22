"""Conservative role, organisation, date-range, and responsibility extraction."""

from __future__ import annotations

import re
from dataclasses import asdict, dataclass
from datetime import date


@dataclass(frozen=True)
class ExperienceRecord:
    title: str | None
    organisation: str | None
    date_range: str | None
    responsibilities: list[str]
    confidence: float

    def as_dict(self) -> dict:
        return asdict(self)


_DATE_RANGE_RE = re.compile(
    r"(?:\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+)?(?:19|20)\d{2}\s*(?:-|–|—|to)\s*(?:present|current|(?:\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+)?(?:19|20)\d{2})",
    re.IGNORECASE,
)
_ROLE_ORG_RE = re.compile(
    r"^(?P<title>[^|@—–-]{2,80}?)(?:\s+at\s+|\s*[|@—–]\s*|-\s+)(?P<organisation>[^()]{2,100})$", re.IGNORECASE
)

_MONTHS = ("jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec")
_MONTH_YEAR_RE = re.compile(rf"(?:\b({'|'.join(_MONTHS)})[a-z]*\s+)?\b((?:19|20)\d{{2}})\b", re.IGNORECASE)
MAX_DUTIES = 12

# "Data Analyst Sample Travel Company": PDF tables lose the space between their columns.
_TITLE_THEN_ORG_RE = re.compile(
    r"^(?P<title>(?:[A-Za-z&/.-]+\s+){0,4}?(?:Accountant|Administrator|Analyst|Architect|Assistant|Associate"
    r"|Consultant|Coordinator|Designer|Developer|Editor|Engineer|Executive|Intern|Lecturer|Manager|Nurse"
    r"|Officer|Pharmacist|Scientist|Specialist|Supervisor|Teacher|Technician|Trainee|Writer)"
    r"(?:\s+(?:Intern|Trainee))?)\s+(?P<organisation>[A-Z][^,|@]{2,99})$"
)

# Without a work heading, these sections hold degrees, tools or languages that
# are written like a job ("Excel, Communication"), so they are not searched.
_NOT_WORK_SECTIONS = {"education", "projects", "certifications", "achievements", "other"}


def months_in_range(date_range: str, today: date) -> int | None:
    """Length of a range such as ``Jan 2021 - Mar 2022``, counting both end months.

    A year without a month is taken as the middle of that year.
    """

    points = _MONTH_YEAR_RE.findall(date_range)
    if not points:
        return None
    values = [int(year) * 12 + (_MONTHS.index(month.lower()) if month else 6) for month, year in points[:2]]
    current = today.year * 12 + today.month - 1
    if len(values) == 1:
        if not re.search(r"present|current", date_range, re.IGNORECASE):
            return None
        values.append(current)
    length = min(values[1], current) - values[0]
    if length < 0:
        return None
    has_both_months = all(month for month, _ in points[:2])
    return length + 1 if has_both_months else max(length, 1)


def _is_date_only(line: str) -> bool:
    return bool(_DATE_RANGE_RE.search(line)) and not _DATE_RANGE_RE.sub("", line).strip(" ,;|()")


def _looks_like_sentence(line: str) -> bool:
    """Without dates, a bullet or part of a sentence is a duty, even when it has a comma."""

    return line[0] in "•*-–" or line[0].islower() or line[-1] in ".!?;"


def _clean(value: str | None) -> str | None:
    if not value:
        return None
    value = re.sub(r"\s+", " ", value).strip(" ,;|-:")
    return value or None


def _role_above(lines: list[str], date_index: int) -> str:
    """Join a role and organisation written on the lines above their dates."""

    above: list[str] = []
    for line in reversed(lines[max(0, date_index - 2) : date_index]):
        is_heading = len(line.split()) <= 8 and line[-1] not in ".!?" and not line.startswith(("-", "–"))
        if not is_heading or _DATE_RANGE_RE.search(line):
            break
        above.insert(0, line)
    return " | ".join(above)


def extract_experience(text: str, sections: dict[str, str] | None = None) -> list[ExperienceRecord]:
    labelled = sections or {}
    experience = labelled.get("experience") or labelled.get("work experience")
    source = "\n".join(filter(None, (experience, labelled.get("internships"))))
    has_work_section = bool(source)
    if not has_work_section:
        possible = [content for name, content in labelled.items() if name not in _NOT_WORK_SECTIONS]
        source = "\n".join(possible) if labelled else text
    lines: list[str] = []
    duties: set[int] = set()
    for raw_line in source.splitlines():
        if line := raw_line.strip(" •\t"):
            if _looks_like_sentence(raw_line.strip()):
                duties.add(len(lines))
            lines.append(line)
    records: list[ExperienceRecord] = []
    for index, line in enumerate(lines):
        date_match = _DATE_RANGE_RE.search(line)
        role_line = _DATE_RANGE_RE.sub("", line).strip(" ,;|()") if date_match else line
        if date_match and not role_line:
            role_line = _role_above(lines, index)
        role_match = _ROLE_ORG_RE.match(role_line)
        if role_match is None and date_match is not None and has_work_section and "," not in role_line:
            role_match = _TITLE_THEN_ORG_RE.match(role_line)
        if role_match is None and date_match is None and "," not in role_line:
            continue
        if date_match is None and index in duties:
            continue
        # A role with its dates on the next line is read together with that line.
        if date_match is None and index + 1 < len(lines) and _is_date_only(lines[index + 1]):
            continue
        # Outside a work section, commas and bars also separate skills and contact details.
        if not has_work_section and date_match is None and " at " not in role_line.lower():
            continue
        title = _clean(role_match.group("title") if role_match else role_line.split(",")[0])
        organisation = _clean(
            role_match.group("organisation")
            if role_match
            else (role_line.split(",", 1)[1] if "," in role_line else None)
        )
        if not title or len(title.split()) > 12:
            continue
        responsibilities: list[str] = []
        for position in range(index + 1, min(len(lines), index + 1 + MAX_DUTIES)):
            following = lines[position]
            if _DATE_RANGE_RE.search(following):
                # Dates on their own line belong to the role written just above them.
                if _is_date_only(following):
                    while responsibilities and position - 1 not in duties:
                        responsibilities.pop()
                        position -= 1
                break
            if position not in duties and _ROLE_ORG_RE.match(following):
                break
            responsibilities.append(following)
        confidence = 0.58 + (0.2 if organisation else 0) + (0.17 if date_match else 0)
        records.append(
            ExperienceRecord(
                title,
                organisation,
                date_match.group(0) if date_match else None,
                responsibilities,
                min(confidence, 0.95),
            )
        )
    unique: dict[tuple[str | None, str | None, str | None], ExperienceRecord] = {}
    for record in records:
        unique[(record.title, record.organisation, record.date_range)] = record
    return list(unique.values())
