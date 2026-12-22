"""Authenticated individual profile and career-evidence endpoints."""

from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.api.dependencies import get_current_individual
from app.db.dependencies import get_db
from app.models.career import Career, CareerDomain
from app.models.individual import (
    Certification,
    CareerTarget,
    Education,
    Experience,
    IndividualAccount,
    IndividualCertification,
    IndividualProfile,
    IndividualSkill,
    Skill,
)
from app.schemas.profiles import (
    CareerTargetResponse,
    CareerTargetUpsertRequest,
    CertificationAssociationCreateRequest,
    CertificationAssociationUpdateRequest,
    CertificationResponse,
    EducationCreateRequest,
    EducationResponse,
    EducationUpdateRequest,
    ExperienceCreateRequest,
    ExperienceResponse,
    ExperienceUpdateRequest,
    IndividualProfileResponse,
    IndividualProfileUpdateRequest,
    LocationUpdateRequest,
    ProfileMutationResponse,
    SkillAssociationCreateRequest,
    SkillAssociationUpdateRequest,
    SkillResponse,
)
from app.services.career.history import record_progress
from app.services.nlp.normalizer import skill_key
from app.services.nlp.skill_extractor import skill_slug
from app.services.market.location_service import find_or_create_location

router = APIRouter(prefix="/individual", tags=["profiles"])


def _profile_query(account_id: UUID):
    return (
        select(IndividualProfile)
        .where(IndividualProfile.account_id == account_id)
        .execution_options(populate_existing=True)
        .options(
            selectinload(IndividualProfile.education),
            selectinload(IndividualProfile.experience),
            selectinload(IndividualProfile.skills).selectinload(IndividualSkill.skill),
            selectinload(IndividualProfile.certifications).selectinload(
                IndividualCertification.certification
            ),
            selectinload(IndividualProfile.career_targets).selectinload(CareerTarget.career),
            selectinload(IndividualProfile.career_domain),
            selectinload(IndividualProfile.location),
            selectinload(IndividualProfile.resumes),
        )
    )


def _get_profile(db: Session, account: IndividualAccount) -> IndividualProfile:
    profile = db.scalar(_profile_query(account.id))
    if profile is None:
        raise HTTPException(status_code=404, detail="Individual profile not found")
    return profile


def _skill_response(item: IndividualSkill) -> SkillResponse:
    return SkillResponse(
        id=item.id,
        skill_id=item.skill_id,
        name=item.skill.name,
        proficiency_level=item.proficiency_level,
        years_experience=item.years_experience,
        source=item.source,
        category=item.skill.category,
        confidence=item.confidence,
        evidence=item.evidence,
    )


def _certification_response(item: IndividualCertification) -> CertificationResponse:
    return CertificationResponse(
        id=item.id,
        certification_id=item.certification_id,
        name=item.certification.name,
        issuer=item.certification.issuer,
        credential_id=item.credential_id,
        issued_at=item.issued_at,
        expires_at=item.expires_at,
    )


def _career_target_response(item: CareerTarget) -> CareerTargetResponse:
    return CareerTargetResponse(
        id=item.id,
        career_id=item.career_id,
        career_name=item.career.name if item.career else None,
        priority=item.priority,
        status=item.status,
        target_date=item.target_date,
    )


def _profile_response(profile: IndividualProfile) -> IndividualProfileResponse:
    targets = sorted(profile.career_targets, key=lambda target: (target.priority, str(target.id)))
    primary_target = targets[0] if targets else None
    return IndividualProfileResponse(
        id=profile.id,
        first_name=profile.first_name,
        last_name=profile.last_name,
        phone=profile.phone,
        headline=profile.headline,
        resume_processed=any(item.status in {"completed", "analyzed"} for item in profile.resumes),
        interests=profile.interests or [],
        career_domain_id=profile.career_domain_id,
        career_domain=profile.career_domain.name if profile.career_domain else None,
        location_id=profile.location_id,
        location=profile.location.name if profile.location else None,
        target_career_id=primary_target.career_id if primary_target else None,
        target_career=primary_target.career.name if primary_target and primary_target.career else None,
        education=[EducationResponse.model_validate(item) for item in profile.education],
        experience=[ExperienceResponse.model_validate(item) for item in profile.experience],
        skills=[_skill_response(item) for item in profile.skills],
        certifications=[_certification_response(item) for item in profile.certifications],
        career_targets=[_career_target_response(item) for item in targets],
    )


def _not_found(label: str) -> HTTPException:
    return HTTPException(status_code=404, detail=f"{label} not found")


@router.get("/profile", response_model=IndividualProfileResponse)
def get_profile(
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> IndividualProfileResponse:
    return _profile_response(_get_profile(db, account))


@router.patch("/profile", response_model=ProfileMutationResponse)
def update_profile(
    request: IndividualProfileUpdateRequest,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> ProfileMutationResponse:
    profile = _get_profile(db, account)
    values = request.model_dump(exclude_unset=True)
    values.pop("career_domain", None)
    target_career = values.pop("target_career", None)
    if request.career_domain:
        domain = db.scalar(
            select(CareerDomain).where(func.lower(CareerDomain.name) == request.career_domain.lower())
        )
        if domain is None:
            raise _not_found("Career domain")
        profile.career_domain_id = domain.id
    for field, value in values.items():
        setattr(profile, field, value)
    if request.career_domain_id is not None and db.get(CareerDomain, request.career_domain_id) is None:
        raise _not_found("Career domain")
    if target_career:
        from app.services.career.career_name_resolver import resolve_career_by_name

        career = resolve_career_by_name(db, target_career)
        if career is None:
            raise _not_found("Target career")
        target = db.scalar(
            select(CareerTarget)
            .where(CareerTarget.profile_id == profile.id)
            .order_by(CareerTarget.priority)
            .limit(1)
        )
        if target is None:
            target = CareerTarget(profile_id=profile.id, career_id=career.id, priority=1, status="active")
            db.add(target)
        else:
            target.career_id = career.id
    db.commit()
    return ProfileMutationResponse(profile=_profile_response(_get_profile(db, account)))


@router.get("/profile/education", response_model=list[EducationResponse])
def list_education(
    account: IndividualAccount = Depends(get_current_individual), db: Session = Depends(get_db)
) -> list[Education]:
    return _get_profile(db, account).education


@router.post("/profile/education", response_model=EducationResponse, status_code=status.HTTP_201_CREATED)
def create_education(
    request: EducationCreateRequest,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> Education:
    profile = _get_profile(db, account)
    education = Education(profile_id=profile.id, **request.model_dump())
    db.add(education)
    db.commit()
    db.refresh(education)
    return education


@router.get("/profile/education/{education_id}", response_model=EducationResponse)
def get_education(
    education_id: UUID,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> Education:
    profile = _get_profile(db, account)
    item = db.scalar(
        select(Education).where(Education.id == education_id, Education.profile_id == profile.id)
    )
    if item is None:
        raise _not_found("Education")
    return item


@router.patch("/profile/education/{education_id}", response_model=EducationResponse)
def update_education(
    education_id: UUID,
    request: EducationUpdateRequest,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> Education:
    profile = _get_profile(db, account)
    item = db.scalar(
        select(Education).where(Education.id == education_id, Education.profile_id == profile.id)
    )
    if item is None:
        raise _not_found("Education")
    for field, value in request.model_dump(exclude_unset=True).items():
        setattr(item, field, value)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/profile/education/{education_id}")
def delete_education(
    education_id: UUID,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> dict[str, bool]:
    profile = _get_profile(db, account)
    item = db.scalar(
        select(Education).where(Education.id == education_id, Education.profile_id == profile.id)
    )
    if item is None:
        raise _not_found("Education")
    db.delete(item)
    db.commit()
    return {"success": True}


@router.get("/profile/experience", response_model=list[ExperienceResponse])
def list_experience(
    account: IndividualAccount = Depends(get_current_individual), db: Session = Depends(get_db)
) -> list[Experience]:
    return _get_profile(db, account).experience


@router.post("/profile/experience", response_model=ExperienceResponse, status_code=status.HTTP_201_CREATED)
def create_experience(
    request: ExperienceCreateRequest,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> Experience:
    profile = _get_profile(db, account)
    item = Experience(profile_id=profile.id, **request.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


def _owned_experience(db: Session, profile_id: UUID, experience_id: UUID) -> Experience:
    item = db.scalar(
        select(Experience).where(Experience.id == experience_id, Experience.profile_id == profile_id)
    )
    if item is None:
        raise _not_found("Experience")
    return item


@router.get("/profile/experience/{experience_id}", response_model=ExperienceResponse)
def get_experience(
    experience_id: UUID,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> Experience:
    return _owned_experience(db, _get_profile(db, account).id, experience_id)


@router.patch("/profile/experience/{experience_id}", response_model=ExperienceResponse)
def update_experience(
    experience_id: UUID,
    request: ExperienceUpdateRequest,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> Experience:
    item = _owned_experience(db, _get_profile(db, account).id, experience_id)
    for field, value in request.model_dump(exclude_unset=True).items():
        setattr(item, field, value)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/profile/experience/{experience_id}")
def delete_experience(
    experience_id: UUID,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> dict[str, bool]:
    item = _owned_experience(db, _get_profile(db, account).id, experience_id)
    db.delete(item)
    db.commit()
    return {"success": True}


@router.get("/profile/skills", response_model=list[SkillResponse])
def list_skills(
    account: IndividualAccount = Depends(get_current_individual), db: Session = Depends(get_db)
) -> list[SkillResponse]:
    return [_skill_response(item) for item in _get_profile(db, account).skills]


@router.post("/profile/skills", response_model=SkillResponse, status_code=status.HTTP_201_CREATED)
def create_skill(
    request: SkillAssociationCreateRequest,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> SkillResponse:
    profile = _get_profile(db, account)
    skill = db.get(Skill, request.skill_id) if request.skill_id else None
    if skill is None and request.name:
        name = request.name.strip()
        # The plain name also finds skills with punctuation, such as CI/CD and scikit-learn.
        names = {skill_key(name), name.casefold()}
        skill = db.scalar(select(Skill).where(func.lower(Skill.name).in_(names)))
        if skill is None:
            skill = Skill(name=name, slug=skill_slug(name))
            db.add(skill)
            db.flush()
    if skill is None:
        raise _not_found("Skill")
    if db.scalar(
        select(IndividualSkill).where(
            IndividualSkill.profile_id == profile.id, IndividualSkill.skill_id == skill.id
        )
    ):
        raise HTTPException(status_code=409, detail="Skill is already associated with this profile")
    record_progress(db, account.id)
    item = IndividualSkill(
        profile_id=profile.id, skill_id=skill.id, **request.model_dump(exclude={"skill_id", "name"})
    )
    db.add(item)
    db.commit()
    record_progress(db, account.id)
    db.refresh(item)
    return _skill_response(item)


def _owned_skill(db: Session, profile_id: UUID, association_id: UUID) -> IndividualSkill:
    item = db.scalar(
        select(IndividualSkill)
        .options(selectinload(IndividualSkill.skill))
        .where(
            IndividualSkill.id == association_id,
            IndividualSkill.profile_id == profile_id,
        )
    )
    if item is None:
        raise _not_found("Skill association")
    return item


@router.patch("/profile/skills/{association_id}", response_model=SkillResponse)
def update_skill(
    association_id: UUID,
    request: SkillAssociationUpdateRequest,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> SkillResponse:
    item = _owned_skill(db, _get_profile(db, account).id, association_id)
    record_progress(db, account.id)
    for field, value in request.model_dump(exclude_unset=True).items():
        setattr(item, field, value)
    db.commit()
    record_progress(db, account.id)
    db.refresh(item)
    return _skill_response(item)


@router.delete("/profile/skills/{association_id}")
def delete_skill(
    association_id: UUID,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> dict[str, bool]:
    item = _owned_skill(db, _get_profile(db, account).id, association_id)
    record_progress(db, account.id)
    db.delete(item)
    db.commit()
    record_progress(db, account.id)
    return {"success": True}


@router.get("/profile/certifications", response_model=list[CertificationResponse])
def list_certifications(
    account: IndividualAccount = Depends(get_current_individual), db: Session = Depends(get_db)
) -> list[CertificationResponse]:
    return [_certification_response(item) for item in _get_profile(db, account).certifications]


@router.post(
    "/profile/certifications", response_model=CertificationResponse, status_code=status.HTTP_201_CREATED
)
def create_certification(
    request: CertificationAssociationCreateRequest,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> CertificationResponse:
    profile = _get_profile(db, account)
    certification = db.get(Certification, request.certification_id) if request.certification_id else None
    if certification is None and request.name and request.issuer:
        certification = db.scalar(
            select(Certification).where(
                func.lower(Certification.name) == request.name.lower(),
                func.lower(Certification.issuer) == request.issuer.lower(),
            )
        )
        if certification is None:
            certification = Certification(name=request.name.strip(), issuer=request.issuer.strip())
            db.add(certification)
            db.flush()
    if certification is None:
        raise _not_found("Certification")
    if db.scalar(
        select(IndividualCertification).where(
            IndividualCertification.profile_id == profile.id,
            IndividualCertification.certification_id == certification.id,
        )
    ):
        raise HTTPException(status_code=409, detail="Certification is already associated with this profile")
    fields = request.model_dump(exclude={"certification_id", "name", "issuer"})
    item = IndividualCertification(profile_id=profile.id, certification_id=certification.id, **fields)
    db.add(item)
    db.commit()
    db.refresh(item)
    db.refresh(certification)
    item.certification = certification
    return _certification_response(item)


def _owned_certification(db: Session, profile_id: UUID, association_id: UUID) -> IndividualCertification:
    item = db.scalar(
        select(IndividualCertification)
        .options(selectinload(IndividualCertification.certification))
        .where(
            IndividualCertification.id == association_id,
            IndividualCertification.profile_id == profile_id,
        )
    )
    if item is None:
        raise _not_found("Certification association")
    return item


@router.patch("/profile/certifications/{association_id}", response_model=CertificationResponse)
def update_certification(
    association_id: UUID,
    request: CertificationAssociationUpdateRequest,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> CertificationResponse:
    item = _owned_certification(db, _get_profile(db, account).id, association_id)
    for field, value in request.model_dump(exclude_unset=True).items():
        setattr(item, field, value)
    db.commit()
    return _certification_response(item)


@router.delete("/profile/certifications/{association_id}")
def delete_certification(
    association_id: UUID,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> dict[str, bool]:
    item = _owned_certification(db, _get_profile(db, account).id, association_id)
    db.delete(item)
    db.commit()
    return {"success": True}


@router.get("/profile/career-targets", response_model=list[CareerTargetResponse])
def list_career_targets(
    account: IndividualAccount = Depends(get_current_individual), db: Session = Depends(get_db)
) -> list[CareerTargetResponse]:
    return [_career_target_response(item) for item in _get_profile(db, account).career_targets]


@router.put("/profile/career-target", response_model=ProfileMutationResponse)
def upsert_career_target(
    request: CareerTargetUpsertRequest,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> ProfileMutationResponse:
    profile = _get_profile(db, account)
    if db.get(Career, request.career_id) is None:
        raise _not_found("Career")
    target = db.scalar(
        select(CareerTarget).where(
            CareerTarget.profile_id == profile.id, CareerTarget.career_id == request.career_id
        )
    )
    if target is None:
        target = CareerTarget(profile_id=profile.id, **request.model_dump())
        db.add(target)
    else:
        for field, value in request.model_dump().items():
            setattr(target, field, value)
    db.commit()
    return ProfileMutationResponse(profile=_profile_response(_get_profile(db, account)))


@router.delete("/profile/career-target/{target_id}")
def delete_career_target(
    target_id: UUID,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> dict[str, bool]:
    profile = _get_profile(db, account)
    target = db.scalar(
        select(CareerTarget).where(CareerTarget.id == target_id, CareerTarget.profile_id == profile.id)
    )
    if target is None:
        raise _not_found("Career target")
    db.delete(target)
    db.commit()
    return {"success": True}


@router.put("/profile/location", response_model=ProfileMutationResponse)
def update_location(
    request: LocationUpdateRequest,
    account: IndividualAccount = Depends(get_current_individual),
    db: Session = Depends(get_db),
) -> ProfileMutationResponse:
    profile = _get_profile(db, account)
    profile.location_id = find_or_create_location(db, request.location).id
    db.commit()
    return ProfileMutationResponse(profile=_profile_response(_get_profile(db, account)))
