"""Skill strength: the person's own level, moved within that level by evidence."""

from types import SimpleNamespace

from app.services.career.skill_strength import skill_strengths
from test_auth import auth_fixture  # noqa: F401

STRENGTH = "/api/v1/career/skill-strength"


def _skill(name: str, level: str | None, found_as: str | None = None) -> SimpleNamespace:
    return SimpleNamespace(skill=SimpleNamespace(name=name), proficiency_level=level, evidence=found_as)


def _project(*skills: str, is_public: bool = True) -> SimpleNamespace:
    return SimpleNamespace(title="Work", description=None, skills=list(skills), is_public=is_public)


def _strengths(skills: list, projects: list | None = None, resume: str = "", certificates: str = "") -> dict:
    evidence = SimpleNamespace(
        profile=SimpleNamespace(skills=skills, portfolio_projects=projects or []),
        resume_text=resume,
        experience_text="",
        certification_text=certificates,
    )
    return {item.skill: item for item in skill_strengths(evidence)}


def test_same_level_differs_by_evidence() -> None:
    found = _strengths(
        [_skill("Python", "Intermediate"), _skill("SQL", "Intermediate"), _skill("Pandas", "Intermediate")],
        [_project("Python", "SQL"), _project("Python")],
        resume="Python and SQL. Built tools with Python.",
    )
    assert found["Python"].percent > found["SQL"].percent > found["Pandas"].percent == 60
    assert found["Python"].evidence == ["2 projects", "2 resume mentions"]
    assert found["Pandas"].evidence == []


def test_evidence_never_reaches_the_next_level() -> None:
    projects = [_project("Python")] * 9
    for level, base, next_level in (("Beginner", 25, 60), ("Intermediate", 60, 90), ("Advanced", 90, 100)):
        strength = _strengths(
            [_skill("Python", level)], projects, resume="python " * 40, certificates="Python"
        )["Python"]
        assert base < strength.percent <= (base + next_level) / 2
    assert _strengths([_skill("Python", "Expert")], projects)["Python"].percent == 100


def test_missing_levels_and_drafts_are_not_guessed() -> None:
    found = _strengths(
        [_skill("Python", None), _skill("Java", "Beginner")], [_project("Java", is_public=False)], "Python"
    )
    assert found["Python"].percent is None
    assert found["Java"].percent == 25


def test_other_names_count_but_longer_words_do_not() -> None:
    found = _strengths(
        [_skill("NLP", "Beginner"), _skill("Java", "Beginner"), _skill("React", "Beginner", "react.js")],
        resume="Natural language processing, JavaScript and React.js",
    )
    assert found["NLP"].evidence == ["1 resume mention"]
    assert found["Java"].evidence == []
    assert found["React"].evidence == ["1 resume mention"]


def test_endpoint_returns_only_the_signed_in_persons_skills(auth_fixture) -> None:  # noqa: F811
    client = auth_fixture["client"]
    first, second = (
        {"Authorization": f"Bearer {auth_fixture[name]['token']}"}
        for name in ("individual_a", "individual_b")
    )
    client.post(
        "/api/v1/individual/profile/skills",
        headers=first,
        json={"name": "Python", "proficiencyLevel": "Intermediate", "source": "user"},
    )
    mine = client.get(STRENGTH, headers=first)
    assert mine.status_code == 200, mine.text
    assert {"skill": "Python", "level": "Intermediate", "percent": 60.0, "evidence": []} in mine.json()[
        "skills"
    ]
    assert "Python" not in [item["skill"] for item in client.get(STRENGTH, headers=second).json()["skills"]]
    assert client.get(STRENGTH).status_code == 401
    organisation = {"Authorization": f"Bearer {auth_fixture['organisation_a']['token']}"}
    assert client.get(STRENGTH, headers=organisation).status_code in {401, 403}
