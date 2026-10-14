"""Deterministic, profile-backed career scenario simulation."""

from __future__ import annotations

from dataclasses import replace

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.career import Career
from app.models.individual import Skill
from app.services.career.engine import (
    LEVEL_SCORES,
    SkillEvidence,
    calculate_readiness,
    calculate_skill_gaps,
    evaluate_career,
    load_profile_evidence,
)
from app.services.nlp.normalizer import normalized_key, skill_key


def resolve_hypothetical_skills(db: Session, values: list[str]) -> tuple[list[Skill], list[str]]:
    """Resolve user input against the shared taxonomy without creating skills."""

    taxonomy = {normalized_key(skill.name): skill for skill in db.scalars(select(Skill)).all()}
    requested = {normalized_key(value): value.strip() for value in values if value.strip()}
    valid: list[Skill] = []
    ignored: list[str] = []
    for key, original in requested.items():
        skill = taxonomy.get(key)
        if skill is None:
            ignored.append(original)
        else:
            valid.append(skill)
    return valid, ignored


def should_preserve_existing_evidence(existing: SkillEvidence | None, selected_level: str) -> bool:
    """Preserve stronger recorded proficiency, not confidence-only evidence."""

    return (
        existing is not None
        and existing.current_level is not None
        and existing.quality > LEVEL_SCORES[selected_level]
    )


def _required_proficiency_gaps(evidence, career) -> dict:
    """Return modeled numeric gaps for required skills with evidence present."""

    gaps = {}
    for requirement in career.skill_requirements:
        if requirement.skill is None or requirement.requirement_type != "required":
            continue
        current = evidence.skills.get(skill_key(requirement.skill.name))
        if current is None:
            # Missing evidence is measured separately by evidence-gap reduction.
            continue
        target_score = LEVEL_SCORES.get(normalized_key(requirement.target_level or "proficient"), 0.75)
        gaps[requirement.skill.id] = max(0.0, target_score - current.proficiency_score)
    return gaps


def run_simulation(
    db: Session,
    account_id,
    *,
    target_career: str,
    hypothetical_skills: list[str],
    hypothetical_skill_levels: dict[str, str] | None = None,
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
    valid, ignored = resolve_hypothetical_skills(db, hypothetical_skills)
    scenario_skills = dict(evidence.skills)
    added: list[str] = []
    preserved: list[str] = []
    applied_to_unrecorded: list[str] = []
    selected_levels: dict[str, str] = {}
    requirements_by_skill = {
        skill_key(requirement.skill.name): requirement
        for requirement in career.skill_requirements
        if requirement.skill is not None
    }
    requested_levels = {
        normalized_key(name): normalized_key(level)
        for name, level in (hypothetical_skill_levels or {}).items()
    }
    for skill in valid:
        key = skill_key(skill.name)
        selected_level = requested_levels.get(key, "working")
        if selected_level not in LEVEL_SCORES:
            selected_level = "working"
        if key in scenario_skills and key not in requested_levels:
            continue
        existing = scenario_skills.get(key)
        if should_preserve_existing_evidence(existing, selected_level):
            # A what-if assumption must not downgrade evidence already present
            # in the profile or analysed resume. Keep the stronger baseline
            # evidence while still reporting the user's selected assumption.
            preserved.append(skill.name)
            added.append(skill.name)
            selected_levels[skill.name] = selected_level
            continue
        if existing is not None and existing.current_level is None:
            applied_to_unrecorded.append(skill.name)
        scenario_skills[key] = SkillEvidence(
            # A hypothetical skill is an explicit scenario assumption, not a
            # persisted claim about the user's current ability.
            association=type("ScenarioSkill", (), {"proficiency_level": selected_level, "confidence": None})(),
        )
        added.append(skill.name)
        selected_levels[skill.name] = selected_level
    scenario_evidence = replace(evidence, skills=scenario_skills)
    projected_score, _, _, _, _ = calculate_readiness(scenario_evidence, career)
    scenario_evaluation = evaluate_career(scenario_evidence, career, requested_target=career.name)
    scenario_gaps = calculate_skill_gaps(scenario_evidence, career)
    baseline_missing = {
        item.requirement.skill.id
        for item in baseline_gaps
        if item.requirement.requirement_type == "required" and not item.evidence_present
    }
    scenario_missing = {
        item.requirement.skill.id
        for item in scenario_gaps
        if item.requirement.requirement_type == "required" and not item.evidence_present
    }
    gap_reduction = len(baseline_missing - scenario_missing)
    baseline_proficiency_gaps = _required_proficiency_gaps(evidence, career)
    scenario_proficiency_gaps = _required_proficiency_gaps(scenario_evidence, career)
    proficiency_gap_reduction = round(
        sum(
            max(0.0, baseline_proficiency_gaps[skill_id] - scenario_proficiency_gaps[skill_id])
            for skill_id in baseline_proficiency_gaps.keys() & scenario_proficiency_gaps.keys()
        ),
        2,
    )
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
    impact_explanation: list[str] = []
    for skill_name in added:
        requirement = requirements_by_skill.get(skill_key(skill_name))
        if requirement is None:
            impact_explanation.append(
                f"{skill_name} is not configured as a requirement for {career.name}; it has no direct readiness or career-fit impact."
            )
        elif requirement.requirement_type == "required":
            impact_explanation.append(
                f"{skill_name} is a required {career.name} skill; its scenario proficiency can affect required-skill readiness and gap reduction."
            )
        else:
            impact_explanation.append(
                f"{skill_name} is a preferred {career.name} skill; it can affect career fit but does not change required-skill readiness or required-gap reduction."
            )
    if preserved:
        impact_explanation.append(
            "Existing profile or resume evidence was stronger than the selected hypothetical level for "
            + ", ".join(preserved)
            + "; the stronger evidence was preserved so the scenario cannot reduce fit."
        )
    if applied_to_unrecorded:
        impact_explanation.append(
            "The selected hypothetical proficiency was applied to "
            + ", ".join(applied_to_unrecorded)
            + " because evidence was present but no recorded proficiency existed; evidence confidence was not treated as proficiency."
        )
    if added and readiness_change == 0:
        impact_explanation.append(
            "Readiness is unchanged under the current engine because this scenario produces the same required-skill proficiency contribution as the baseline calculation."
        )
    if applied_to_unrecorded and gap_reduction == 0:
        impact_explanation.append(
            "Required-gap reduction is unchanged because evidence was already present; missing proficiency is tracked separately from missing skill evidence."
        )
    if applied_to_unrecorded and proficiency_gap_reduction == 0:
        impact_explanation.append(
            "No numeric proficiency-gap reduction is claimed because the baseline proficiency was unknown; the scenario result shows the remaining gap against the configured target."
        )
    if applied_to_unrecorded and fit_change < 0:
        impact_explanation.append(
            "Career fit follows the existing skill-alignment formula: evidence quality and recorded proficiency are separate signals, so an explicit lower proficiency assumption can produce a lower match score."
        )
    remaining_gaps = [
        {
            "skill": item.requirement.skill.name,
            "currentLevel": item.current_level,
            "evidencePresent": item.evidence_present,
            "gap": item.gap,
            "priority": item.priority,
            "rationale": item.rationale,
        }
        for item in scenario_gaps
        if item.requirement.skill is not None
    ]
    assumptions = [
        f"Target career: {career.name}.",
        f"Simulation horizon: {horizon_months} month(s).",
        "Accepted hypothetical skills are assumed evidence only inside this scenario; they are not persisted to the profile.",
    ]
    if added:
        assumptions.append("Hypothetical skills: " + ", ".join(added) + ".")
        assumptions.append("Hypothetical proficiency: " + ", ".join(f"{name}={level}" for name, level in selected_levels.items()) + ".")
    else:
        assumptions.append("No new taxonomy skills were added to the scenario.")
    return {
        "targetCareer": career.name,
        "targetCareerId": career.id,
        "location": location_name,
        "countryCode": country_code,
        "horizonMonths": horizon_months,
        "hypotheticalSkills": added,
        "hypotheticalSkillLevels": selected_levels,
        "ignoredSkills": ignored,
        "baselineReadiness": round(baseline_score, 2),
        "projectedReadiness": round(projected_score, 2),
        "readinessImprovement": readiness_change,
        "skillGapReduction": gap_reduction,
        "evidenceGapReduction": gap_reduction,
        "proficiencyGapReduction": proficiency_gap_reduction,
        "addressedSkills": added,
        "preservedSkills": preserved,
        "remainingSkillGaps": remaining_gaps,
        "assumptions": assumptions,
        "impactExplanation": impact_explanation,
        "readinessSource": "career_readiness_engine",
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
        "methodology": "Deterministic what-if simulation. Each accepted hypothetical skill is assigned the selected hypothetical proficiency only within the scenario unless stronger existing evidence is preserved; the profile is not changed.",
        "limitations": [
            "Scenario skills are assumptions, not verified current skills.",
            "Compensation is unavailable because no reliable location-specific source is configured.",
            "Market alignment is a profile-to-career proxy and not a hiring or employment forecast.",
        ],
    }
