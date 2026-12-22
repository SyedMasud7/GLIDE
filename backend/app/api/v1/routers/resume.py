"""Authenticated individual resume upload and text extraction endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, Query, Response, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.dependencies import get_current_individual
from app.db.dependencies import get_db
from app.models.individual import IndividualAccount
from app.models.resume import Resume
from app.schemas.ats_resume import AtsDraftResponse, AtsResume, ExportFormat
from app.schemas.resume import ResumeAnalysisDetailResponse, ResumeAnalysisResponse, ResumeUploadResponse
from app.services.resume.ats_renderer import (
    MEDIA_TYPES,
    AtsExportError,
    export_file_name,
    render_ats_resume,
)
from app.services.resume.ats_service import create_ats_draft
from app.services.resume.parser import ResumeExtractionError
from app.services.resume.service import list_resumes_for_profile, upload_resume
from app.services.resume.storage import ResumeUploadError
from app.api.v1.routers.profiles import _get_profile
from app.services.nlp.service import NLPAnalysisError, analyze_resume, get_resume_analysis

router = APIRouter(prefix="/intelligence/resume", tags=["resume"])
analysis_router = APIRouter(prefix="/resumes", tags=["resume"])


def _resume_response(resume: Resume) -> ResumeUploadResponse:
    analysis = resume.analysis
    extracted_data = analysis.extracted_data if analysis else {}
    parsed_data = None
    if analysis is not None:
        extracted_data = extracted_data or {}
        parsed_data = ResumeAnalysisResponse(
            extracted_text=analysis.extracted_text,
            sections=analysis.sections or {},
            character_count=extracted_data.get("characterCount") if extracted_data else None,
            skills=extracted_data.get("skills", []),
            education=extracted_data.get("education", []),
            experience=extracted_data.get("experience", []),
            summary=extracted_data.get("summary", {}),
        )
    return ResumeUploadResponse(
        resume_id=resume.id,
        file_name=resume.file_name,
        content_type=resume.content_type,
        file_size_bytes=resume.file_size_bytes,
        status=resume.status,
        analysis_status=analysis.status if analysis else "pending",
        parsed_data=parsed_data,
        uploaded_at=resume.uploaded_at,
    )


@router.post("/upload", response_model=ResumeUploadResponse, status_code=status.HTTP_201_CREATED)
def upload_resume_file(
    file: UploadFile = File(...),
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> ResumeUploadResponse:
    profile = _get_profile(db, account)
    try:
        return _resume_response(upload_resume(db, profile, file))
    except ResumeUploadError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    except ResumeExtractionError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.get("/", response_model=list[ResumeUploadResponse])
def list_uploaded_resumes(
    account: IndividualAccount = Depends(get_current_individual), db: Session = Depends(get_db)
) -> list[ResumeUploadResponse]:
    profile = _get_profile(db, account)
    return [_resume_response(item) for item in list_resumes_for_profile(db, profile.id)]


@router.get("/{resume_id}/ats-draft", response_model=AtsDraftResponse)
def get_ats_draft(
    resume_id: UUID,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> AtsDraftResponse:
    """Arrange an owned resume into standard ATS sections; stores nothing."""

    try:
        return create_ats_draft(db, _get_profile(db, account), resume_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail="Resume not found") from exc
    except ResumeExtractionError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/ats-export", response_class=Response)
def export_ats_resume(
    resume: AtsResume,
    export_format: ExportFormat = Query(alias="format"),
    account: IndividualAccount = Depends(get_current_individual),
) -> Response:
    """Return the reviewed resume as a file, straight to its author."""

    try:
        content = render_ats_resume(resume, export_format)
    except AtsExportError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return Response(
        content,
        media_type=MEDIA_TYPES[export_format],
        headers={
            "Content-Disposition": f'attachment; filename="{export_file_name(resume, export_format)}"',
            "Cache-Control": "no-store",
        },
    )


@router.get("/{resume_id}", response_model=ResumeUploadResponse)
def get_uploaded_resume(
    resume_id: UUID,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> ResumeUploadResponse:
    profile = _get_profile(db, account)
    resume = db.scalar(
        select(Resume)
        .options(selectinload(Resume.analysis))
        .where(Resume.id == resume_id, Resume.profile_id == profile.id)
    )
    if resume is None:
        raise HTTPException(status_code=404, detail="Resume not found")
    return _resume_response(resume)


def _analysis_response(resume: Resume) -> ResumeAnalysisDetailResponse:
    analysis = resume.analysis
    payload = analysis.extracted_data if analysis and analysis.extracted_data else {}
    return ResumeAnalysisDetailResponse(
        resume_id=resume.id,
        status=resume.status,
        analysis_status=analysis.status if analysis else "pending",
        analysis_version=analysis.model_version if analysis else None,
        skills=payload.get("skills", []),
        education=payload.get("education", []),
        experience=payload.get("experience", []),
        summary=payload.get("summary", {}),
    )


def _analyze_resume(
    resume_id: UUID,
    account: IndividualAccount,
    db: Session,
) -> ResumeAnalysisDetailResponse:
    profile = _get_profile(db, account)
    try:
        return _analysis_response(analyze_resume(db, profile, resume_id))
    except LookupError as exc:
        raise HTTPException(status_code=404, detail="Resume not found") from exc
    except NLPAnalysisError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.post("/{resume_id}/analyze", response_model=ResumeAnalysisDetailResponse)
def analyze_uploaded_resume(
    resume_id: UUID,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> ResumeAnalysisDetailResponse:
    return _analyze_resume(resume_id, account, db)


@router.get("/{resume_id}/analysis", response_model=ResumeAnalysisDetailResponse)
def get_uploaded_resume_analysis(
    resume_id: UUID,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> ResumeAnalysisDetailResponse:
    profile = _get_profile(db, account)
    try:
        return _analysis_response(get_resume_analysis(db, profile, resume_id))
    except LookupError as exc:
        raise HTTPException(status_code=404, detail="Resume not found") from exc


@analysis_router.post("/{resume_id}/analyze", response_model=ResumeAnalysisDetailResponse)
def analyze_resume_alias(
    resume_id: UUID,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> ResumeAnalysisDetailResponse:
    return _analyze_resume(resume_id, account, db)


@analysis_router.get("/{resume_id}/analysis", response_model=ResumeAnalysisDetailResponse)
def get_resume_analysis_alias(
    resume_id: UUID,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> ResumeAnalysisDetailResponse:
    profile = _get_profile(db, account)
    try:
        return _analysis_response(get_resume_analysis(db, profile, resume_id))
    except LookupError as exc:
        raise HTTPException(status_code=404, detail="Resume not found") from exc
