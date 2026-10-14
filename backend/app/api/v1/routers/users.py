"""Users API boundary; implementation is deferred to a later pass."""

from fastapi import APIRouter

router = APIRouter(prefix="/users", tags=["users"])
