"""Conservative role, organisation, date-range, and responsibility extraction."""

from __future__ import annotations

import re
from dataclasses import asdict, dataclass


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
_ROLE_ORG_RE = re.compile(r"^(?P<title>[^|@—–-]{2,80}?)(?:\s+at\s+|\s*[|@—–]\s*|-\s+)(?P<organisation>[^()]{2,100})$", re.IGNORECASE)


def _clean(value: str | None) -> str | None:
    if not value:
        return None
    value = re.sub(r"\s+", " ", value).strip(" ,;|-:")
    return value or None


def extract_experience(text: str, sections: dict[str, str] | None = None) -> list[ExperienceRecord]:
    source = (sections or {}).get("experience") or (sections or {}).get("work experience") or text
    lines = [line.strip(" •\t") for line in source.splitlines() if line.strip()]
    records: list[ExperienceRecord] = []
    for index, line in enumerate(lines):
        date_match = _DATE_RANGE_RE.search(line)
        role_line = _DATE_RANGE_RE.sub("", line).strip(" ,;|()") if date_match else line
        role_match = _ROLE_ORG_RE.match(role_line)
        if role_match is None and date_match is None and "," not in role_line:
            continue
        title = _clean(role_match.group("title") if role_match else role_line.split(",")[0])
        organisation = _clean(role_match.group("organisation") if role_match else (role_line.split(",", 1)[1] if "," in role_line else None))
        if not title or len(title.split()) > 12:
            continue
        responsibilities: list[str] = []
        for following in lines[index + 1:index + 4]:
            if _DATE_RANGE_RE.search(following) or _ROLE_ORG_RE.match(following):
                break
            if following and following[-1] not in ".!?":
                responsibilities.append(following)
        confidence = 0.58 + (0.2 if organisation else 0) + (0.17 if date_match else 0)
        records.append(ExperienceRecord(title, organisation, date_match.group(0) if date_match else None, responsibilities, min(confidence, 0.95)))
    unique: dict[tuple[str | None, str | None, str | None], ExperienceRecord] = {}
    for record in records:
        unique[(record.title, record.organisation, record.date_range)] = record
    return list(unique.values())
