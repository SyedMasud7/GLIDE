"""Private portfolio editing and the public, read-only portfolio page."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_individual
from app.api.v1.routers.profiles import _get_profile
from app.db.dependencies import get_db
from app.models.individual import IndividualAccount, IndividualProfile, Portfolio, PortfolioProject
from app.schemas.portfolio import (
    PortfolioProjectCreateRequest,
    PortfolioProjectResponse,
    PortfolioProjectUpdateRequest,
    PortfolioResponse,
    PortfolioUpdateRequest,
    PublicPortfolioResponse,
)
from app.services.portfolio import service

router = APIRouter(prefix="/individual/portfolio", tags=["portfolio"])
public_router = APIRouter(prefix="/public/portfolios", tags=["public portfolio"])


def _current_profile(
    account: IndividualAccount = Depends(get_current_individual), db: Session = Depends(get_db)
) -> IndividualProfile:
    return _get_profile(db, account)


def _owned_project(
    project_id: UUID,
    profile: IndividualProfile = Depends(_current_profile),
    db: Session = Depends(get_db),
) -> PortfolioProject:
    project = service.get_project(db, profile.id, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Portfolio item not found")
    return project


def _conflict(error: service.PortfolioConflictError) -> HTTPException:
    return HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(error))


def _response(db: Session, portfolio: Portfolio) -> PortfolioResponse:
    return PortfolioResponse(
        slug=portfolio.slug,
        headline=portfolio.headline,
        bio=portfolio.bio,
        is_published=portfolio.is_published,
        published_at=portfolio.published_at,
        projects=service.list_projects(db, portfolio.profile_id),
        preview=service.public_view(db, portfolio),
    )


@router.get("", response_model=PortfolioResponse)
def get_portfolio(
    profile: IndividualProfile = Depends(_current_profile), db: Session = Depends(get_db)
) -> PortfolioResponse:
    return _response(db, service.ensure_portfolio(db, profile))


@router.patch("", response_model=PortfolioResponse)
def update_portfolio(
    request: PortfolioUpdateRequest,
    profile: IndividualProfile = Depends(_current_profile),
    db: Session = Depends(get_db),
) -> PortfolioResponse:
    try:
        portfolio = service.update_portfolio(db, service.ensure_portfolio(db, profile), request)
    except service.PortfolioConflictError as exc:
        raise _conflict(exc) from exc
    return _response(db, portfolio)


@router.post("/publish", response_model=PortfolioResponse)
def publish_portfolio(
    profile: IndividualProfile = Depends(_current_profile), db: Session = Depends(get_db)
) -> PortfolioResponse:
    try:
        portfolio = service.set_published(db, service.ensure_portfolio(db, profile), published=True)
    except service.PortfolioConflictError as exc:
        raise _conflict(exc) from exc
    return _response(db, portfolio)


@router.post("/unpublish", response_model=PortfolioResponse)
def unpublish_portfolio(
    profile: IndividualProfile = Depends(_current_profile), db: Session = Depends(get_db)
) -> PortfolioResponse:
    portfolio = service.set_published(db, service.ensure_portfolio(db, profile), published=False)
    return _response(db, portfolio)


@router.post("/projects", response_model=PortfolioProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    request: PortfolioProjectCreateRequest,
    profile: IndividualProfile = Depends(_current_profile),
    db: Session = Depends(get_db),
) -> PortfolioProject:
    try:
        return service.create_project(db, profile, request)
    except service.PortfolioConflictError as exc:
        raise _conflict(exc) from exc


@router.patch("/projects/{project_id}", response_model=PortfolioProjectResponse)
def update_project(
    request: PortfolioProjectUpdateRequest,
    project: PortfolioProject = Depends(_owned_project),
    db: Session = Depends(get_db),
) -> PortfolioProject:
    return service.update_project(db, project, request)


@router.delete("/projects/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project: PortfolioProject = Depends(_owned_project), db: Session = Depends(get_db)
) -> None:
    service.delete_project(db, project)


@public_router.get("/{slug}", response_model=PublicPortfolioResponse)
def get_public_portfolio(
    slug: str, response: Response, db: Session = Depends(get_db)
) -> PublicPortfolioResponse:
    """Serve a published page without sign-in. Unpublished and unknown look the same."""

    portfolio = service.get_published_portfolio(db, slug)
    if portfolio is None:
        raise HTTPException(status_code=404, detail="Portfolio not found")
    response.headers["Cache-Control"] = "no-cache"
    return service.public_view(db, portfolio)
