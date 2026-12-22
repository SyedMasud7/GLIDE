"""Career pathway composition from current evidence and recommendation signals."""

from dataclasses import dataclass

from app.services.recommendations.recommendation_engine import (
    RecommendationContext,
    generate_recommendation_set,
)


@dataclass(frozen=True)
class PathwayStage:
    key: str
    title: str
    objectives: list[str]
    target_skills: list[str]
    milestones: list[str]
    recommended_learning: list[str]
    recommended_projects: list[str]
    recommended_certifications: list[str]
    completion_signals: list[str]


def build_pathway(context: RecommendationContext) -> list[PathwayStage]:
    recommendations = generate_recommendation_set(context)
    gap_skills = [gap.requirement.skill.name for gap in context.gaps[:5]]
    matched_skills = context.evaluation.matched_skills[:5]
    learning = [item.title for item in recommendations.learning]
    projects = [item.title for item in recommendations.projects]
    certifications = [item.title for item in recommendations.certifications]
    foundational_open = any(gap.priority == "critical" and gap.current_level is None for gap in context.gaps)
    intermediate_open = any(
        gap.priority in {"critical", "high"} and gap.current_level is None for gap in context.gaps
    )

    return [
        PathwayStage(
            key="current_state",
            title="Current State",
            objectives=[
                f"Use the current profile evidence as the baseline for {context.career.name}.",
                f"Readiness estimate: {context.readiness_score:.0f}/100.",
            ],
            target_skills=matched_skills,
            milestones=["Profile, resume, and normalized skill evidence are available."],
            recommended_learning=[],
            recommended_projects=[],
            recommended_certifications=[],
            completion_signals=["Evidence is current and mapped to the selected target career."],
        ),
        PathwayStage(
            key="near_term",
            title="Near-term",
            objectives=["Close the highest-priority gaps before taking on larger pathway work."],
            target_skills=gap_skills[:3],
            milestones=[f"Address {skill}." for skill in gap_skills[:3]]
            or ["Confirm the target and refresh evidence."],
            recommended_learning=learning[:3],
            recommended_projects=[],
            recommended_certifications=[],
            completion_signals=["The critical and high-priority gaps have current evidence."],
        ),
        PathwayStage(
            key="intermediate",
            title="Intermediate",
            objectives=["Turn newly developed skills into visible, reviewable evidence."],
            target_skills=gap_skills[3:5],
            milestones=["Complete a target-career project."],
            recommended_learning=learning[3:5],
            recommended_projects=[] if foundational_open else projects[:2],
            recommended_certifications=[] if foundational_open else certifications[:1],
            completion_signals=[
                "Complete the near-term prerequisite work before this stage unlocks."
                if foundational_open
                else "A project demonstrates the target skills and documents limitations."
            ],
        ),
        PathwayStage(
            key="advanced",
            title="Advanced",
            objectives=["Strengthen evidence breadth and apply the skills in a more integrated scenario."],
            target_skills=[item for item in context.evaluation.matched_skills if item not in gap_skills][:3],
            milestones=["Connect learning, project, and profile evidence into a coherent portfolio story."],
            recommended_learning=learning[5:6] if not intermediate_open else [],
            recommended_projects=projects[2:3] if not intermediate_open else [],
            recommended_certifications=certifications[1:2] if not intermediate_open else [],
            completion_signals=[
                "Complete the intermediate prerequisites before this stage unlocks."
                if intermediate_open
                else "Evidence is consistent across skills, experience, projects, and resume analysis."
            ],
        ),
        PathwayStage(
            key="career_ready",
            title="Career Ready",
            objectives=[
                f"Review readiness for the {context.career.name} target and identify remaining blockers."
            ],
            target_skills=[],
            milestones=[
                "Re-run the profile-based readiness assessment after completing evidence-building actions."
            ],
            recommended_learning=[],
            recommended_projects=[],
            recommended_certifications=[],
            completion_signals=[
                "No critical blockers remain and the profile contains recent, relevant evidence."
            ],
        ),
    ]
