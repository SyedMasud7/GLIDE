"""Import of aggregated cohort results from a CSV file.

The file holds group totals only. Unknown columns are refused, so names, email
addresses or registration numbers cannot be stored by mistake.
"""

from __future__ import annotations

import csv
import io
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.individual import Skill
from app.models.institution import CohortRecord, Institution, InstitutionCohort
from app.services.nlp.normalizer import skill_key

COLUMNS = (
    "programme_code",
    "year",
    "measure",
    "skill",
    "students_assessed",
    "students_meeting",
    "average_level",
)
MEASURES = ("skill", "project", "certification", "learning")
MAX_BYTES = 1_000_000
MAX_ROWS = 10_000
# A smaller group could reveal how one student is doing.
MIN_GROUP = 10


class RecordImportError(ValueError):
    """The file was refused; the message is safe to show."""


@dataclass(frozen=True)
class ParsedRecord:
    cohort: InstitutionCohort
    measure: str
    skill: Skill | None
    assessed: int
    meeting: int
    average_level: float | None


def template_csv(institution: Institution) -> str:
    """A blank form listing every cohort, required skill and progress measure."""

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(COLUMNS)
    for programme in institution.programmes:
        skills = sorted(
            {
                requirement.skill.name
                for career in programme.careers
                for requirement in career.skill_requirements
            }
        )
        for cohort in programme.cohorts:
            for skill in skills:
                writer.writerow([programme.code, cohort.year, "skill", skill, "", "", ""])
            for measure in MEASURES[1:]:
                writer.writerow([programme.code, cohort.year, measure, "", "", "", ""])
    return output.getvalue()


def _whole_number(value: str, column: str) -> int:
    if not value.isdecimal() or len(value) > 6:
        raise RecordImportError(f"{column} must be a whole number")
    return int(value)


def _parse_row(row: dict[str, str], cohorts: dict, skills: dict[str, Skill]) -> ParsedRecord:
    year = _whole_number(row["year"], "year")
    cohort = cohorts.get((row["programme_code"].casefold(), year))
    if cohort is None:
        raise RecordImportError("this programme code and year are not in your setup")
    measure = row["measure"].casefold()
    if measure not in MEASURES:
        raise RecordImportError(f"measure must be one of: {', '.join(MEASURES)}")
    skill = None
    average = None
    if measure == "skill":
        skill = skills.get(skill_key(row["skill"]))
        if skill is None:
            raise RecordImportError("this skill is not in the GLIDE skill list")
        try:
            average = float(row["average_level"])
        except ValueError:
            raise RecordImportError("average_level must be a number from 0 to 100") from None
        if not 0 <= average <= 100:
            raise RecordImportError("average_level must be a number from 0 to 100")
    elif row["skill"] or row["average_level"]:
        raise RecordImportError(f"leave skill and average_level empty for {measure}")
    assessed = _whole_number(row["students_assessed"], "students_assessed")
    meeting = _whole_number(row["students_meeting"], "students_meeting")
    if assessed < MIN_GROUP:
        raise RecordImportError(f"at least {MIN_GROUP} assessed students are needed to protect privacy")
    if meeting > assessed:
        raise RecordImportError("students_meeting cannot be more than students_assessed")
    if cohort.count_source == "provided" and assessed > cohort.student_count:
        raise RecordImportError("students_assessed is more than the students in this year")
    return ParsedRecord(cohort, measure, skill, assessed, meeting, average)


def parse_records(db: Session, institution: Institution, content: bytes) -> list[ParsedRecord]:
    if len(content) > MAX_BYTES:
        raise RecordImportError("The file is larger than 1 MB.")
    try:
        reader = csv.reader(io.StringIO(content.decode("utf-8-sig")), strict=True)
        rows = [[cell.strip() for cell in row] for row in reader]
    except (UnicodeDecodeError, csv.Error):
        raise RecordImportError("This is not a readable CSV file saved as UTF-8.") from None
    if not rows or tuple(cell.casefold() for cell in rows[0]) != COLUMNS:
        raise RecordImportError(
            f"The first line must be exactly: {','.join(COLUMNS)}. "
            "Only group totals are accepted, never details of a student."
        )
    if len(rows) > MAX_ROWS:
        raise RecordImportError(f"The file has more than {MAX_ROWS} lines.")
    cohorts = {
        (programme.code.casefold(), cohort.year): cohort
        for programme in institution.programmes
        for cohort in programme.cohorts
    }
    skills = {skill_key(skill.name): skill for skill in db.scalars(select(Skill))}
    parsed: dict[tuple, ParsedRecord] = {}
    for number, cells in enumerate(rows[1:], start=2):
        if not any(cells):
            continue
        if len(cells) != len(COLUMNS):
            raise RecordImportError(f"Line {number}: expected {len(COLUMNS)} columns.")
        row = dict(zip(COLUMNS, cells, strict=True))
        # Template lines that were not filled in.
        if not (row["students_assessed"] or row["students_meeting"] or row["average_level"]):
            continue
        try:
            record = _parse_row(row, cohorts, skills)
        except RecordImportError as error:
            raise RecordImportError(f"Line {number}: {error}.") from None
        key = (record.cohort.id, record.measure, record.skill.id if record.skill else None)
        if key in parsed:
            raise RecordImportError(f"Line {number}: this result appears twice.")
        parsed[key] = record
    if not any(record.measure == "skill" for record in parsed.values()):
        raise RecordImportError("The file has no completed skill results.")
    return list(parsed.values())


def clear_records(institution: Institution) -> None:
    for programme in institution.programmes:
        for cohort in programme.cohorts:
            cohort.records.clear()


def replace_records(db: Session, institution: Institution, content: bytes) -> int:
    """Swap all stored results for the file's contents, or change nothing."""

    parsed = parse_records(db, institution, content)
    clear_records(institution)
    db.flush()
    for record in parsed:
        record.cohort.records.append(
            CohortRecord(
                measure=record.measure,
                skill=record.skill,
                students_assessed=record.assessed,
                students_meeting=record.meeting,
                average_level=record.average_level,
            )
        )
    db.commit()
    return len(parsed)
