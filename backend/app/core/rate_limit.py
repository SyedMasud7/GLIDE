"""Limits on password guessing and mass sign-ups.

Counts are kept in this process's memory, so they reset on restart and are not shared
between several server processes.
"""

from __future__ import annotations

from collections import deque
from hashlib import sha256
from threading import Lock
from time import monotonic

from fastapi import HTTPException, Request, status

from app.core.config import get_settings

LOGIN_WINDOW_SECONDS = 15 * 60
REGISTRATION_WINDOW_SECONDS = 60 * 60
MAX_KEYS = 50_000


class SlidingWindow:
    """Counts events for a key within the last ``seconds``."""

    def __init__(self, seconds: int) -> None:
        self.seconds = seconds
        self._events: dict[str, deque[float]] = {}
        self._lock = Lock()

    def _recent(self, key: str, now: float) -> deque[float]:
        events = self._events.setdefault(key, deque())
        while events and events[0] <= now - self.seconds:
            events.popleft()
        return events

    def retry_after(self, key: str, limit: int) -> int | None:
        """Seconds to wait when the limit is reached, otherwise ``None``."""

        now = monotonic()
        with self._lock:
            events = self._recent(key, now)
            if len(events) >= limit:
                return max(1, int(events[0] + self.seconds - now))
            if not events:
                del self._events[key]
            return None

    def add(self, key: str) -> None:
        now = monotonic()
        with self._lock:
            if len(self._events) >= MAX_KEYS:
                self._events = {
                    name: events for name, events in self._events.items() if self._recent(name, now)
                }
            self._recent(key, now).append(now)

    def clear(self, key: str) -> None:
        with self._lock:
            self._events.pop(key, None)


failed_logins = SlidingWindow(LOGIN_WINDOW_SECONDS)
registrations = SlidingWindow(REGISTRATION_WINDOW_SECONDS)


def client_address(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def login_key(request: Request, portal: str, email: str) -> str:
    """Address, portal and email as a digest, so no email address is kept in memory."""

    return sha256(f"{client_address(request)}|{portal}|{email.strip().casefold()}".encode()).hexdigest()


def _refuse(seconds: int, message: str) -> None:
    raise HTTPException(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        detail=message,
        headers={"Retry-After": str(seconds)},
    )


def check_login(key: str) -> None:
    seconds = failed_logins.retry_after(key, get_settings().max_failed_logins)
    if seconds is not None:
        minutes = -(-seconds // 60)
        _refuse(seconds, f"Too many failed sign-ins. Try again in about {minutes} minute(s).")


def limit_registrations(request: Request) -> None:
    key = client_address(request)
    seconds = registrations.retry_after(key, get_settings().max_registrations_per_hour)
    if seconds is not None:
        _refuse(seconds, "Too many new accounts from this connection. Try again later.")
    registrations.add(key)
