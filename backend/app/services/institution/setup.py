"""Create and update an institution's programmes and year cohorts."""

from __future__ import annotations

from hashlib import sha256
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.career import Career
from app.models.institution import (
    CohortRecord,
    Institution,
    InstitutionCohort,
    InstitutionProgramme,
    ProgrammePlacement,
)
from app.models.organisation import OrganisationAccount
from app.schemas.institution import InstitutionSetupRequest, ProgrammeRequest
from app.services.institution.programme_roles import suggested_career_slugs

DEFAULT_DURATION = 4
PROVIDED = "provided"
DEMONSTRATION = "demonstration"
SEATS = "seats"


class InstitutionSetupError(ValueError):
    """The setup cannot be saved; the message is safe to show."""


def load_institution(db: Session, profile_id: UUID) -> Institution | None:
    return db.scalar(
        select(Institution)
        .where(Institution.profile_id == profile_id)
        .options(
            selectinload(Institution.programmes).selectinload(InstitutionProgramme.careers),
            selectinload(Institution.programmes).selectinload(InstitutionProgramme.placements),
            selectinload(Institution.programmes)
            .selectinload(InstitutionProgramme.cohorts)
            .selectinload(InstitutionCohort.records)
            .selectinload(CohortRecord.skill),
        )
    )


def _fraction(key: str) -> float:
    return sha256(key.encode()).digest()[0] / 255


def demonstration_counts(
    codes: list[str], total: int, durations: dict[str, int] | None = None
) -> dict[str, list[int]]:
    """Split a total across programmes and years, unevenly but repeatably.

    The parts always add up to ``total``. They are an illustration, not enrolment.
    """

    return _split(
        {
            (code, year): (0.6 + 0.8 * _fraction(f"programme:{code}"))
            * (1.09 - 0.03 * year)
            * (0.97 + 0.06 * _fraction(f"cohort:{code}:{year}"))
            for code in codes
            for year in _years(code, durations)
        },
        total,
    )


def seat_counts(
    seats: dict[str, int], total: int, durations: dict[str, int] | None = None
) -> dict[str, list[int]]:
    """Split a total by approved seats, equally over the years. An estimate, not enrolment."""

    return _split(
        {(code, year): float(count) for code, count in seats.items() for year in _years(code, durations)},
        total,
    )


def _years(code: str, durations: dict[str, int] | None) -> range:
    return range(1, (durations or {}).get(code, DEFAULT_DURATION) + 1)


def _split(weights: dict[tuple[str, int], float], total: int) -> dict[str, list[int]]:
    codes = list(dict.fromkeys(code for code, _ in weights))
    scale = total / sum(weights.values()) if weights else 0
    exact = {key: weight * scale for key, weight in weights.items()}
    counts = {key: int(value) for key, value in exact.items()}
    missing = total - sum(counts.values())
    for key in sorted(exact, key=lambda item: (counts[item] - exact[item], item))[:missing]:
        counts[key] += 1
    return {code: [count for (owner, _), count in counts.items() if owner == code] for code in codes}


def _careers(db: Session, programme: ProgrammeRequest) -> list[Career]:
    if programme.career_ids:
        careers = list(db.scalars(select(Career).where(Career.id.in_(programme.career_ids))))
        if len(careers) != len(set(programme.career_ids)):
            raise InstitutionSetupError(f"One of the target roles for {programme.name} does not exist.")
        return careers
    slugs = suggested_career_slugs(programme.name)
    careers = list(db.scalars(select(Career).where(Career.slug.in_(slugs))))
    if not careers:
        raise InstitutionSetupError(f"Choose at least one target role for {programme.name}.")
    return careers


def _approved_seats(
    request: InstitutionSetupRequest, existing: dict[UUID, InstitutionProgramme]
) -> dict[str, int]:
    """Seats by programme code. A value that is left out keeps the stored one."""

    seats = {}
    for item in request.programmes:
        stored = existing.get(item.id) if item.id is not None else None
        value = (
            item.approved_seats
            if "approved_seats" in item.model_fields_set
            else (stored.approved_seats if stored else None)
        )
        if value:
            seats[item.code] = value
    return seats


def _durations(
    request: InstitutionSetupRequest, existing: dict[UUID, InstitutionProgramme]
) -> dict[str, int]:
    durations = {}
    for item in request.programmes:
        stored = existing.get(item.id) if item.id is not None else None
        years = item.duration_years or (stored.duration_years if stored else DEFAULT_DURATION)
        if item.students is not None and len(item.students) != years:
            raise InstitutionSetupError(
                f"Enter one student number for each of the {years} years of {item.name}."
            )
        durations[item.code] = years
    return durations


def _replace_placements(db: Session, programme: InstitutionProgramme, item: ProgrammeRequest) -> None:
    programme.placements = []
    # The old rows must be gone before a row for the same year is added.
    db.flush()
    programme.placements = [ProgrammePlacement(**row.model_dump()) for row in item.placements or []]


def save_institution(
    db: Session, account: OrganisationAccount, request: InstitutionSetupRequest
) -> Institution:
    """Replace the setup with the request, keeping programmes that are still listed."""

    if account.organisation_type != "institution" or account.profile is None:
        raise InstitutionSetupError("Set the organisation type to Institution first.")
    institution = load_institution(db, account.profile.id)
    if institution is None:
        institution = Institution(profile_id=account.profile.id)
        db.add(institution)
    existing = {programme.id: programme for programme in institution.programmes}
    if any(item.id is not None and item.id not in existing for item in request.programmes):
        raise InstitutionSetupError("A programme no longer exists. Reload the page and try again.")

    without_counts = [item.code for item in request.programmes if item.students is None]
    provided_total = sum(sum(item.students) for item in request.programmes if item.students is not None)
    if without_counts and provided_total >= request.approximate_students:
        raise InstitutionSetupError(
            "The student counts entered already reach the approximate total. "
            "Raise the total or enter counts for every programme."
        )
    seats = _approved_seats(request, existing)
    durations = _durations(request, existing)
    remaining = request.approximate_students - provided_total
    use_seats = bool(without_counts) and all(seats.get(code) for code in without_counts)
    shares = (
        seat_counts({code: seats[code] for code in without_counts}, remaining, durations)
        if use_seats
        else demonstration_counts(without_counts, remaining, durations)
    )

    institution.short_name = request.short_name
    institution.approximate_students = request.approximate_students
    if "placement_source_url" in request.model_fields_set:
        institution.placement_source_url = request.placement_source_url
    account.profile.size = f"About {request.approximate_students:,} students"
    kept = {item.id for item in request.programmes if item.id is not None}
    institution.programmes = [programme for key, programme in existing.items() if key in kept]
    # Two programmes may swap names, which a unique rule rejects halfway through an update.
    for programme in institution.programmes:
        programme.name = programme.code = str(programme.id)[:20]
    db.flush()

    for position, item in enumerate(request.programmes):
        programme = existing.get(item.id) if item.id is not None else None
        if programme is None:
            programme = InstitutionProgramme(cohorts=[])
            institution.programmes.append(programme)
        programme.name, programme.code, programme.position = item.name, item.code, position
        programme.careers = _careers(db, item)
        counts = item.students if item.students is not None else shares[item.code]
        source = PROVIDED if item.students is not None else SEATS if use_seats else DEMONSTRATION
        programme.approved_seats = seats.get(item.code)
        if item.placements is not None:
            _replace_placements(db, programme, item)
        cohorts = {cohort.year: cohort for cohort in programme.cohorts}
        programme.duration_years = durations[item.code]
        programme.cohorts = [
            cohort for cohort in programme.cohorts if cohort.year <= programme.duration_years
        ]
        for year, count in enumerate(counts, start=1):
            cohort = cohorts.get(year)
            if cohort is None:
                cohort = InstitutionCohort(year=year)
                programme.cohorts.append(cohort)
            cohort.student_count, cohort.count_source = count, source
    db.commit()
    db.expire_all()
    saved = load_institution(db, account.profile.id)
    assert saved is not None
    return saved
