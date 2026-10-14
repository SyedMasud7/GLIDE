"""Deterministic, profile-backed career scenario simulation."""

from __future__ import annotations

from dataclasses import replace

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.career import Career
from app.models.individual import Skill
from app.services.career.engine import (
    SkillEvidence,
    calculate_readiness,
    calculate_skill_gaps,
    evaluate_career,
    load_profile_evidence,
)
from app.services.nlp.normalizer import normalized_key, slugify


def run_simulation(
    db: Session,
    account_id,
    *,
    target_career: str,
    hypothetical_skills: list[str],
    horizon_months: int,
    requested_location: str | None = None,
) -> dict | None:
    evidence = load_profile_evidence(db, account_id)
    if evidence is None:
        return None
    from app.services.career.career_name_resolver import resolve_career_by_name
    career = resolve_career_by_name(db, target_career)
    if career is None:
        return None

    baseline_score, _, _, _, _ = calculate_readiness(evidence, career)
    baseline_evaluation = evaluate_career(evidence, career, requested_target=career.name)
    baseline_gaps = calculate_skill_gaps(evidence, career)
    requested = {normalized_key(value): value.strip() for value in hypothetical_skills if value.strip()}
    valid: list[Skill] = []
    ignored: list[str] = []
    for key, original in requested.items():
        skill = db.scalar(select(Skill).where(func.lower(Skill.name) == key))
        if skill is None:
            ignored.append(original)
        else:
            valid.append(skill)
    scenario_skills = dict(evidence.skills)
    added: list[str] = []
    for skill in valid:
        key = normalized_key(skill.name)
        if key in scenario_skills:
            continue
        scenario_skills[key] = SkillEvidence(
            # A hypothetical skill is an explicit scenario assumption, not a
            # persisted claim about the user's current ability.
            association=type("ScenarioSkill", (), {"proficiency_level": "working", "confidence": None})(),
        )
        added.append(skill.name)
    scenario_evidence = replace(evidence, skills=scenario_skills)
    projected_score, _, _, _, _ = calculate_readiness(scenario_evidence, career)
    scenario_evaluation = evaluate_career(scenario_evidence, career, requested_target=career.name)
    scenario_gaps = calculate_skill_gaps(scenario_evidence, career)
    baseline_missing = {item.requirement.skill.id for item in baseline_gaps if not item.evidence_present}
    scenario_missing = {item.requirement.skill.id for item in scenario_gaps if not item.evidence_present}
    gap_reduction = len(baseline_missing - scenario_missing)
    # The profile location is already represented as a name in ProfileEvidence;
    # use it only for locale output and never infer compensation.
    profile_location = evidence.location_name or requested_location
    country_code = "IN" if profile_location and any(token in normalized_key(profile_location) for token in ("bengaluru", "bangalore", "india")) else None
    if country_code == "IN":
        safe_location = profile_location or ""
        location_name = "Bengaluru" if "bengaluru" in normalized_key(safe_location) or "bangalore" in normalized_key(safe_location) else profile_location
    else:
        location_name = profile_location
    readiness_change = round(projected_score - baseline_score, 2)
    fit_change = round(scenario_evaluation.overall_score - baseline_evaluation.overall_score, 2)
    return {
        "targetCareer": career.name,
        "targetCareerId": career.id,
        "location": location_name,
        "countryCode": country_code,
        "horizonMonths": horizon_months,
        "hypotheticalSkills": added,
        "ignoredSkills": ignored,
        "baselineReadiness": round(baseline_score, 2),
        "projectedReadiness": round(projected_score, 2),
        "readinessImprovement": readiness_change,
        "skillGapReduction": gap_reduction,
        "marketAlignment": {
            "baseline": round(baseline_evaluation.components.get("skillMatch", 0), 2),
            "scenario": round(scenario_evaluation.components.get("skillMatch", 0), 2),
            "change": round(scenario_evaluation.components.get("skillMatch", 0) - baseline_evaluation.components.get("skillMatch", 0), 2),
            "explanation": "Profile-to-career skill alignment proxy; not a labour-market probability.",
        },
        "careerFit": {
            "baseline": round(baseline_evaluation.overall_score, 2),
            "scenario": round(scenario_evaluation.overall_score, 2),
            "change": fit_change,
            "explanation": "Deterministic GLIDE career-match score using the existing explainable engine.",
        },
        "compensation": {
            "available": False,
            "currency": "INR" if country_code == "IN" else "UNKNOWN",
            "symbol": "₹" if country_code == "IN" else "",
            "label": "ESTIMATE",
            "message": "Insufficient compensation data; GLIDE does not fabricate salary figures.",
            "source": None,
        },
        "methodology": "Deterministic what-if simulation. Each accepted hypothetical skill is treated as assumed working-level evidence only within the scenario; the profile is not changed.",
        "limitations": [
            "Scenario skills are assumptions, not verified current skills.",
            "Compensation is unavailable because no reliable location-specific source is configured.",
            "Market alignment is a profile-to-career proxy and not a hiring or employment forecast.",
        ],
    }
