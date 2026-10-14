"""Public service boundary for deterministic career skill gaps."""

from app.services.career.engine import SkillGapResult, calculate_skill_gaps

__all__ = ["SkillGapResult", "calculate_skill_gaps"]
