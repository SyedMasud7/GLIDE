from types import SimpleNamespace

from app.services.career.engine import (
    LEVEL_SCORES,
    UNKNOWN_PROFICIENCY_SCORE,
    ProfileEvidence,
    SkillEvidence,
    calculate_skill_gaps,
)
from app.services.nlp.normalizer import skill_key


def _evidence(skills: dict[str, SkillEvidence]) -> ProfileEvidence:
    return ProfileEvidence(
        profile=None,  # type: ignore[arg-type]
        skills=skills,
        education_fields=(),
        experience_text="",
        certification_text="",
        portfolio_text="",
        interests_text="",
        target_ids=set(),
        target_career_ids=(),
        resume_text="",
        resume_analysis_status=None,
        location_name=None,
    )


def _career_requirement():
    skill = SimpleNamespace(name="Artificial Intelligence")
    requirement = SimpleNamespace(
        skill=skill,
        requirement_type="required",
        priority=1,
        importance="high",
        target_level="proficient",
    )
    return SimpleNamespace(skill_requirements=[requirement]), skill


def test_skill_key_recognizes_ai_alias():
    assert skill_key("AI") == skill_key("Artificial Intelligence")


def test_skill_gap_distinguishes_evidence_from_no_evidence():
    career, required_skill = _career_requirement()
    association = SimpleNamespace(proficiency_level=None, confidence=0.94, skill=required_skill)

    evidence_gap = calculate_skill_gaps(
        _evidence({skill_key("AI"): SkillEvidence(association)}),
        career,
    )[0]
    missing_gap = calculate_skill_gaps(_evidence({}), career)[0]

    assert evidence_gap.evidence_present is True
    assert "proficiency is not reported" in evidence_gap.rationale
    assert missing_gap.evidence_present is False
    assert "no profile evidence" in missing_gap.rationale


def test_confidence_does_not_change_unknown_proficiency_score():
    high_confidence = SkillEvidence(SimpleNamespace(proficiency_level=None, confidence=0.94))
    no_confidence = SkillEvidence(SimpleNamespace(proficiency_level=None, confidence=None))
    recorded = SkillEvidence(SimpleNamespace(proficiency_level="proficient", confidence=None))

    assert high_confidence.quality > no_confidence.quality
    assert high_confidence.proficiency_score == UNKNOWN_PROFICIENCY_SCORE
    assert no_confidence.proficiency_score == UNKNOWN_PROFICIENCY_SCORE
    assert recorded.proficiency_score == LEVEL_SCORES["proficient"]
