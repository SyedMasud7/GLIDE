"""Reusable SQLAlchemy model mixins."""

from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import DateTime, UUID as SQLAlchemyUUID, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class UUIDPrimaryKeyMixin:
    """Application-generated UUID primary key."""

    id: Mapped[UUID] = mapped_column(
        SQLAlchemyUUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )


class TimestampMixin:
    """UTC-aware creation and update timestamps."""

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )


class ModelBase(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Base for timestamped domain entities with UUID identifiers."""

    __abstract__ = True
