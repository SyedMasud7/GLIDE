"""Programmes, cohorts and student analysis for higher-education organisations."""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, Query, Response, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_organisation
from app.db.dependencies import get_db
from app.models.career import Career
from app.models.institution import Institution, InstitutionProgramme
from app.models.organisation import OrganisationAccount
from app.schemas.institution import (
    InstitutionAnalyticsResponse,
    InstitutionSetupRequest,
    InstitutionSetupResponse,
    ProgrammeResponse,
    RecordImportResponse,
)
from app.services.institution import records, setup
from app.services.institution.analytics import RECORDED, analyse
from app.services.organisation.service import build_organisation_context

router = APIRouter(prefix="/organisation/institution", tags=["institution"])

DEMONSTRATION_NOTICE = (
    "Synthetic demonstration results. They show how the analysis works and do not describe real students."
)
RECORDED_NOTICE = "Based on group results supplied by your institution. Individual students are not stored."
COUNT_NOTICE = " Student numbers per programme and year are a demonstration split of the approximate total."
SEATS_NOTICE = " Student numbers per programme and year are estimated from approved seats."


def _institution(
    account: OrganisationAccount = Depends(get_current_organisation), db: Session = Depends(get_db)
) -> Institution:
    """The signed-in organisation's own setup. No identifier is accepted from the client."""

    institution = setup.load_institution(db, account.profile.id) if account.profile else None
    if institution is None or account.organisation_type != "institution":
        raise HTTPException(status_code=404, detail="Set up your programmes in Settings first")
    return institution


def _programme_response(programme: InstitutionProgramme) -> ProgrammeResponse:
    return ProgrammeResponse(
        id=programme.id,
        name=programme.name,
        code=programme.code,
        careers=programme.careers,
        students=[cohort.student_count for cohort in programme.cohorts],
        count_source=programme.cohorts[0].count_source,
        approved_seats=programme.approved_seats,
        duration_years=programme.duration_years,
        placements=programme.placements,
    )


def _setup_response(db: Session, institution: Institution | None) -> InstitutionSetupResponse:
    options = db.scalars(select(Career).where(Career.skill_requirements.any()).order_by(Career.name)).all()
    if institution is None:
        return InstitutionSetupResponse(configured=False, career_options=options)
    return InstitutionSetupResponse(
        configured=True,
        short_name=institution.short_name,
        approximate_students=institution.approximate_students,
        programmes=[_programme_response(programme) for programme in institution.programmes],
        recorded_results=sum(
            len(cohort.records) for programme in institution.programmes for cohort in programme.cohorts
        ),
        placement_source_url=institution.placement_source_url,
        career_options=options,
    )


@router.get("", response_model=InstitutionSetupResponse)
def get_setup(
    account: OrganisationAccount = Depends(get_current_organisation), db: Session = Depends(get_db)
) -> InstitutionSetupResponse:
    institution = setup.load_institution(db, account.profile.id) if account.profile else None
    return _setup_response(db, institution)


@router.put("", response_model=InstitutionSetupResponse)
def save_setup(
    request: InstitutionSetupRequest,
    account: OrganisationAccount = Depends(get_current_organisation),
    db: Session = Depends(get_db),
) -> InstitutionSetupResponse:
    try:
        institution = setup.save_institution(db, account, request)
    except setup.InstitutionSetupError as error:
        db.rollback()
        raise HTTPException(status_code=422, detail=str(error)) from error
    return _setup_response(db, institution)


@router.get("/analytics", response_model=InstitutionAnalyticsResponse)
def get_analytics(
    programme_id: Annotated[UUID | None, Query(alias="programmeId")] = None,
    year: Annotated[int | None, Query(ge=1, le=5)] = None,
    institution: Institution = Depends(_institution),
    account: OrganisationAccount = Depends(get_current_organisation),
    db: Session = Depends(get_db),
) -> InstitutionAnalyticsResponse:
    if programme_id is not None and programme_id not in {item.id for item in institution.programmes}:
        raise HTTPException(status_code=404, detail="Programme not found")
    context = build_organisation_context(db, account)
    if context is None:
        raise HTTPException(status_code=404, detail="Organisation profile not found")
    analysis = analyse(db, context, institution, programme_id=programme_id, year=year)
    notice = RECORDED_NOTICE if analysis["result_source"] == RECORDED else DEMONSTRATION_NOTICE
    if analysis["count_source"] == setup.SEATS:
        notice += SEATS_NOTICE
    elif analysis["count_source"] != setup.PROVIDED:
        notice += COUNT_NOTICE
    return InstitutionAnalyticsResponse.model_validate(
        {
            **analysis,
            "name": context.organisation_name,
            "short_name": institution.short_name,
            "location": context.location.name,
            "approximate_students": institution.approximate_students,
            "programme_options": institution.programmes,
            "notice": notice,
        }
    )


@router.get("/results/template", response_class=Response)
def download_results_template(institution: Institution = Depends(_institution)) -> Response:
    return Response(
        records.template_csv(institution),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="glide_cohort_results.csv"'},
    )


@router.post("/results", response_model=RecordImportResponse)
def upload_results(
    file: Annotated[UploadFile, File()],
    institution: Institution = Depends(_institution),
    db: Session = Depends(get_db),
) -> RecordImportResponse:
    """Replace stored group results with the file's contents."""

    try:
        count = records.replace_records(db, institution, file.file.read(records.MAX_BYTES + 1))
    except records.RecordImportError as error:
        db.rollback()
        raise HTTPException(status_code=422, detail=str(error)) from error
    return RecordImportResponse(recorded_results=count)


@router.delete("/results", status_code=status.HTTP_204_NO_CONTENT)
def delete_results(institution: Institution = Depends(_institution), db: Session = Depends(get_db)) -> None:
    records.clear_records(institution)
    db.commit()
