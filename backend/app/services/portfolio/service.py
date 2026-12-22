"""Ownership-scoped portfolio editing and explicit publishing."""

from __future__ import annotations

import secrets
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.models.individual import (
    IndividualAccount,
    IndividualCertification,
    IndividualProfile,
    IndividualSkill,
    Portfolio,
    PortfolioProject,
)
from app.schemas.portfolio import (
    PortfolioProjectCreateRequest,
    PortfolioProjectUpdateRequest,
    PortfolioUpdateRequest,
    PublicPortfolioResponse,
)
from app.services.nlp.normalizer import slugify

MAX_PROJECTS = 50


class PortfolioConflictError(ValueError):
    """The request conflicts with the current portfolio; the message is safe to show."""


def _new_slug(profile: IndividualProfile) -> str:
    """Suggest an address that is unique and cannot be guessed from the name."""

    name = slugify(f"{profile.first_name} {profile.last_name}")[:45].strip("-") or "portfolio"
    return f"{name}-{secrets.token_hex(4)}"


def ensure_portfolio(db: Session, profile: IndividualProfile) -> Portfolio:
    """Return the profile's portfolio settings, creating an unpublished one once."""

    portfolio = db.scalar(select(Portfolio).where(Portfolio.profile_id == profile.id))
    if portfolio is not None:
        return portfolio
    portfolio = Portfolio(profile_id=profile.id, slug=_new_slug(profile))
    db.add(portfolio)
    try:
        db.commit()
    except IntegrityError:
        # A second tab created it at the same moment.
        db.rollback()
        return db.scalars(select(Portfolio).where(Portfolio.profile_id == profile.id)).one()
    return portfolio


def list_projects(db: Session, profile_id: UUID) -> list[PortfolioProject]:
    return list(
        db.scalars(
            select(PortfolioProject)
            .where(PortfolioProject.profile_id == profile_id)
            .order_by(PortfolioProject.created_at.desc(), PortfolioProject.id)
        )
    )


def get_project(db: Session, profile_id: UUID, project_id: UUID) -> PortfolioProject | None:
    return db.scalar(
        select(PortfolioProject).where(
            PortfolioProject.id == project_id, PortfolioProject.profile_id == profile_id
        )
    )


def create_project(
    db: Session, profile: IndividualProfile, request: PortfolioProjectCreateRequest
) -> PortfolioProject:
    if len(list_projects(db, profile.id)) >= MAX_PROJECTS:
        raise PortfolioConflictError(f"A portfolio can hold up to {MAX_PROJECTS} items")
    project = PortfolioProject(profile_id=profile.id, **request.model_dump())
    db.add(project)
    db.commit()
    return project


def update_project(
    db: Session, project: PortfolioProject, request: PortfolioProjectUpdateRequest
) -> PortfolioProject:
    for name, value in request.model_dump(exclude_unset=True).items():
        setattr(project, name, value)
    db.commit()
    return project


def delete_project(db: Session, project: PortfolioProject) -> None:
    db.delete(project)
    db.commit()


def update_portfolio(db: Session, portfolio: Portfolio, request: PortfolioUpdateRequest) -> Portfolio:
    values = request.model_dump(exclude_unset=True)
    if values.get("slug") is None:
        values.pop("slug", None)
    for name, value in values.items():
        setattr(portfolio, name, value)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise PortfolioConflictError("That page address is already taken") from exc
    return portfolio


def set_published(db: Session, portfolio: Portfolio, *, published: bool) -> Portfolio:
    if published and not any(item.is_public for item in list_projects(db, portfolio.profile_id)):
        raise PortfolioConflictError("Include at least one item before publishing")
    if published and not portfolio.is_published:
        portfolio.published_at = datetime.now(UTC)
    portfolio.is_published = published
    db.commit()
    return portfolio


def public_view(db: Session, portfolio: Portfolio) -> PublicPortfolioResponse:
    """Build the visitor's view from explicitly public fields only."""

    profile = db.scalars(
        select(IndividualProfile)
        .where(IndividualProfile.id == portfolio.profile_id)
        .options(
            selectinload(IndividualProfile.skills).selectinload(IndividualSkill.skill),
            selectinload(IndividualProfile.certifications).selectinload(
                IndividualCertification.certification
            ),
        )
    ).one()
    return PublicPortfolioResponse(
        name=f"{profile.first_name} {profile.last_name}".strip(),
        headline=portfolio.headline or profile.headline,
        bio=portfolio.bio,
        skills=sorted(item.skill.name for item in profile.skills),
        certifications=[item.certification for item in profile.certifications],
        projects=[item for item in list_projects(db, profile.id) if item.is_public],
    )


def get_published_portfolio(db: Session, slug: str) -> Portfolio | None:
    """Return a published portfolio that belongs to an active account."""

    return db.scalar(
        select(Portfolio)
        .join(IndividualProfile, IndividualProfile.id == Portfolio.profile_id)
        .join(IndividualAccount, IndividualAccount.id == IndividualProfile.account_id)
        .where(
            Portfolio.slug == slug.lower(),
            Portfolio.is_published.is_(True),
            IndividualAccount.is_active.is_(True),
        )
    )
