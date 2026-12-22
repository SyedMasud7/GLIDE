"""Composition root for the version-one API."""

from fastapi import APIRouter

from app.api.v1.routers import (
    auth,
    career,
    goals,
    institution,
    market,
    organisation,
    portfolio,
    profiles,
    recommendations,
    resume,
    simulator,
    users,
)

api_router = APIRouter(prefix="/api/v1")

for module in (
    auth,
    users,
    profiles,
    portfolio,
    goals,
    career,
    recommendations,
    resume,
    market,
    organisation,
    institution,
    simulator,
):
    api_router.include_router(module.router)
api_router.include_router(resume.analysis_router)
api_router.include_router(portfolio.public_router)
