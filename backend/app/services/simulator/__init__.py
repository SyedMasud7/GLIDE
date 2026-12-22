"""Career what-if simulation service boundary."""

from app.services.simulator.service import (
    resolve_hypothetical_skills,
    run_simulation,
    should_preserve_existing_evidence,
)

__all__ = ["resolve_hypothetical_skills", "run_simulation", "should_preserve_existing_evidence"]
