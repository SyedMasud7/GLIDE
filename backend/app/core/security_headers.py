"""Browser protection headers for every API response."""

from __future__ import annotations

from collections.abc import Awaitable, Callable

from fastapi import Request, Response

from app.core.config import DEPLOYED_ENVIRONMENTS, get_settings

HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "camera=(), geolocation=(), microphone=()",
}
# The interactive API pages load scripts, which this rule would block.
DOCUMENTATION_PATHS = ("/docs", "/redoc")


async def add_security_headers(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    response = await call_next(request)
    for name, value in HEADERS.items():
        response.headers.setdefault(name, value)
    if not request.url.path.startswith(DOCUMENTATION_PATHS):
        response.headers.setdefault("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
    if request.url.path.startswith("/api/"):
        # Personal data must not stay in a shared or browser cache.
        response.headers.setdefault("Cache-Control", "no-store")
    if get_settings().environment.lower() in DEPLOYED_ENVIRONMENTS:
        response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
    return response
