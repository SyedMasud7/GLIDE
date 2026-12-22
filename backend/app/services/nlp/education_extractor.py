"""Conservative education extraction for varied degree domains."""

from __future__ import annotations

import re
from dataclasses import asdict, dataclass


@dataclass(frozen=True)
class EducationRecord:
    degree: str | None
    field: str | None
    institution: str | None
    graduation_year: int | None
    confidence: float

    def as_dict(self) -> dict:
        return asdict(self)


_DEGREE_RE = re.compile(
    r"\b(B\.?\s?E\.?|B\.?\s?Tech|B\.?\s?Com|B\.?\s?Des|B\.?\s?Sc|M\.?\s?E\.?|M\.?\s?Tech|M\.?\s?Com|M\.?\s?Des|M\.?\s?Sc|M\.?\s?B\.?\s?A\.?|MBA|Ph\.?\s?D\.?|Bachelor(?:'s)?(?: degree)?|Master(?:'s)?(?: degree)?|Doctorate|Diploma"
    r"|BBA|PGDM|BCA|MCA|LL\.?\s?B|LL\.?\s?M|MBBS|BDS|BHM|BPT|MPT|BSW|MSW|BFA|MFA|BJMC|BMS"
    r"|[BMD]\.?\s?Pharm|Pharm\.?\s?D|[BM]\.?\s?Arch|[BM]\.?\s?Ed|M\.?\s?Phil|(?-i:[BM]\.\s?A)|(?-i:[BM]A)(?=\s+(?:in|\()))\b",
    re.IGNORECASE,
)
_YEAR_RE = re.compile(r"\b(?:19|20)\d{2}\b")
_INSTITUTION_RE = re.compile(
    r"\b(?:[A-Z][\w&.'’-]*[ ]+(?:(?:of|and|&)[ ]+)?){0,8}(?i:University|College|Institute|Academy|School)\b"
    r"(?:[ ]+(?:of|for)[ ]+[A-Z][\w&.'’-]*(?:[ ]+(?:(?:and|&)[ ]+)?[A-Z][\w&.'’-]*){0,5})?"
)


def _clean(value: str | None) -> str | None:
    if not value:
        return None
    value = re.sub(r"\s+", " ", value).strip(" ,;|-–—:")
    return value or None


def extract_education(text: str, sections: dict[str, str] | None = None) -> list[EducationRecord]:
    source = (sections or {}).get("education") or text
    lines = [line.strip() for line in source.splitlines() if line.strip()]
    records: list[EducationRecord] = []
    seen: set[tuple] = set()
    for index, line in enumerate(lines):
        degree_match = _DEGREE_RE.search(line)
        if not degree_match:
            continue
        degree = _clean(degree_match.group(0))
        degree = degree.rstrip(".") if degree else degree
        remainder = line[degree_match.end() :].lstrip(" .:-")
        institution_match = _INSTITUTION_RE.search(line)
        # "College of Engineering" names the college, not the field of study.
        if institution_match and institution_match.start() >= degree_match.end():
            remainder = line[degree_match.end() : institution_match.start()].lstrip(" .:-")
        field_match = re.search(r"\b(?:in|of)\s+([^,;|()]+)", remainder, re.IGNORECASE)
        field = _clean(field_match.group(1) if field_match else remainder.split(",")[0])
        if field and _YEAR_RE.search(field):
            field = _clean(_YEAR_RE.sub("", field))
        if institution_match is None and index + 1 < len(lines):
            institution_match = _INSTITUTION_RE.search(lines[index + 1])
        institution = _clean(institution_match.group(0) if institution_match else None)
        year_match = _YEAR_RE.search(line) or (
            _YEAR_RE.search(lines[index + 1]) if index + 1 < len(lines) else None
        )
        year = int(year_match.group(0)) if year_match else None
        key = (
            degree.casefold() if degree else None,
            field.casefold() if field else None,
            institution.casefold() if institution else None,
            year,
        )
        if key in seen:
            continue
        seen.add(key)
        confidence = 0.7 + (0.15 if institution else 0) + (0.1 if year else 0)
        records.append(EducationRecord(degree, field, institution, year, min(confidence, 0.98)))
    return records
