"""Process health endpoints."""

from app import __version__
from app.core.config import get_settings
from app.schemas.health import HealthResponse


def health_check() -> HealthResponse:
    """Report that the API process is importable and serving requests.

    This endpoint intentionally does not claim database availability. Database
    connectivity is exercised separately when a database-dependent operation
    uses the session dependency.
    """

    settings = get_settings()
    return HealthResponse(
        status="ok",
        service="GLIDE",
        version=__version__,
        environment=settings.environment,
    )
