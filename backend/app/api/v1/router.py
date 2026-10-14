"""Composition root for the version-one API."""

from fastapi import APIRouter

from app.api.v1.routers import auth, career, market, organisation, profiles, recommendations, resume, simulator, users

api_router = APIRouter(prefix="/api/v1")

for module in (auth, users, profiles, career, recommendations, resume, market, organisation, simulator):
    api_router.include_router(module.router)
api_router.include_router(resume.analysis_router)
