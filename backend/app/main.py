"""FastAPI application entry point for GLIDE."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import __version__
from app.api.health import health_check
from app.api.v1.router import api_router
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(
    title="GLIDE",
    version=__version__,
    description="GLIDE backend foundation API.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Keep /health available for infrastructure probes and expose the same check
# under the versioned API namespace for API clients.
app.add_api_route("/health", health_check, methods=["GET"], tags=["system"])
app.add_api_route("/api/v1/health", health_check, methods=["GET"], tags=["system"])
app.include_router(api_router)
