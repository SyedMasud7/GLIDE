"""Higher-education setup, cohort analysis, results import and isolation."""

import csv
import io

import pytest

from app.services.institution.programme_roles import suggested_career_slugs
from app.services.institution.setup import demonstration_counts, seat_counts
from test_auth import auth_fixture  # noqa: F401

SETUP = "/api/v1/organisation/institution"
ANALYTICS = f"{SETUP}/analytics"
RESULTS = f"{SETUP}/results"

ENGINEERING_PROGRAMMES = {
    "CSE": "Computer Science and Engineering",
    "ISE": "Information Science and Engineering",
    "AI & DS": "Artificial Intelligence and Data Science",
    "ECE": "Electronics and Communication Engineering",
    "CSE (AI & ML)": "Computer Science and Engineering (AI & ML)",
    "EEE": "Electrical and Electronics Engineering",
    "ME": "Mechanical Engineering",
    "CV": "Civil Engineering",
    "AE": "Aeronautical Engineering",
    "AI & ML": "Artificial Intelligence and Machine Learning",
}


def _headers(body: dict) -> dict[str, str]:
    return {"Authorization": f"Bearer {body['token']}"}


def _payload(**changes) -> dict:
    programmes = [{"name": name, "code": code} for code, name in ENGINEERING_PROGRAMMES.items()]
    return {"shortName": "TEST", "approximateStudents": 3500, "programmes": programmes, **changes}


@pytest.fixture
def college(auth_fixture):  # noqa: F811
    client = auth_fixture["client"]
    headers = _headers(auth_fixture["organisation_a"])
    response = client.patch(
        "/api/v1/organisation/profile",
        headers=headers,
        json={"organisationType": "institution", "industry": "Higher Education", "location": "Bengaluru"},
    )
    assert response.status_code == 200, response.text
    return client, headers


def _csv(*rows: list) -> dict:
    output = io.StringIO()
    csv.writer(output).writerows(
        [
            [
                "programme_code",
                "year",
                "measure",
                "skill",
                "students_assessed",
                "students_meeting",
                "average_level",
            ],
            *rows,
        ]
    )
    return {"file": ("results.csv", output.getvalue().encode(), "text/csv")}


def test_demonstration_counts_are_exact_uneven_and_repeatable() -> None:
    codes = list(ENGINEERING_PROGRAMMES)
    counts = demonstration_counts(codes, 3500)
    assert sum(sum(years) for years in counts.values()) == 3500
    assert counts == demonstration_counts(codes, 3500)
    assert len({sum(years) for years in counts.values()}) > 5
    assert all(count > 0 for years in counts.values() for count in years)
    assert sum(sum(years) for years in demonstration_counts(codes, 3).values()) == 3


def test_similar_programme_names_keep_their_own_roles() -> None:
    assert suggested_career_slugs("Computer Science and Engineering")[0] == "software-developer"
    assert suggested_career_slugs("Computer Science and Engineering (AI & ML)")[0] == "ai-ml-engineer"
    assert "deep-learning-engineer" in suggested_career_slugs("Artificial Intelligence and Machine Learning")
    assert "embedded-systems-engineer" in suggested_career_slugs("Electronics and Communication Engineering")
    assert "power-systems-engineer" in suggested_career_slugs("Electrical and Electronics Engineering")
    assert suggested_career_slugs("Fine Arts") == ()


def test_ten_programmes_become_forty_labelled_cohorts(college) -> None:
    client, headers = college
    profile = client.get("/api/v1/organisation/profile", headers=headers).json()
    assert profile["organisationType"] == "institution"
    assert client.get(SETUP, headers=headers).json()["configured"] is False
    assert client.get(ANALYTICS, headers=headers).status_code == 404

    saved = client.put(SETUP, headers=headers, json=_payload())
    assert saved.status_code == 200, saved.text
    body = client.get(SETUP, headers=headers).json()
    assert [item["name"] for item in body["programmes"]] == list(ENGINEERING_PROGRAMMES.values())
    assert all(item["careers"] and item["countSource"] == "demonstration" for item in body["programmes"])

    analytics = client.get(ANALYTICS, headers=headers).json()
    assert analytics["totals"]["students"] == 3500
    assert sum(len(item["years"]) for item in analytics["programmes"]) == 40
    assert analytics["resultSource"] == "demonstration"
    assert analytics["countSource"] == "demonstration"
    assert "Synthetic demonstration" in analytics["notice"]
    assert "do not describe real students" in analytics["notice"]


def test_every_view_adds_up_and_filters_agree(college) -> None:
    client, headers = college
    client.put(SETUP, headers=headers, json=_payload())
    whole = client.get(ANALYTICS, headers=headers).json()
    assert sum(item["students"] for item in whole["programmes"]) == whole["totals"]["students"]
    assert sum(item["students"] for item in whole["years"]) == whole["totals"]["students"]
    readiness = [item["readinessPercent"] for item in whole["years"]]
    assert readiness == sorted(readiness)

    # The institution figure is the student-weighted mean of its cohorts.
    cohorts = [year for programme in whole["programmes"] for year in programme["years"]]
    expected = sum(item["readinessPercent"] * item["students"] for item in cohorts) / 3500
    assert whole["totals"]["readinessPercent"] == pytest.approx(expected, abs=0.06)

    programme = whole["programmes"][3]
    one = client.get(ANALYTICS, headers=headers, params={"programmeId": programme["id"]}).json()
    assert one["totals"]["students"] == programme["students"]
    assert one["totals"]["readinessPercent"] == programme["readinessPercent"]
    assert {role["career"] for role in one["roles"]} == {"Embedded Systems Engineer", "VLSI Engineer"}
    cohort = client.get(ANALYTICS, headers=headers, params={"programmeId": programme["id"], "year": 4}).json()
    assert cohort["totals"]["students"] == programme["years"][3]["students"]
    assert cohort["totals"]["readinessPercent"] == programme["years"][3]["readinessPercent"]

    for row in whole["skills"]:
        assert row["gap"] == pytest.approx(max(0, row["requiredLevel"] - row["averageLevel"]), abs=0.06)
        limits = {"Critical": (32, 101), "High": (20, 32), "Moderate": (10, 20), "Healthy": (0, 10)}
        low, high = limits[row["severity"]]
        assert low <= row["gap"] < high
    critical = sum(row["severity"] == "Critical" for row in whole["skills"])
    assert whole["totals"]["criticalGaps"] == critical
    assert all(row["severity"] != "Healthy" for row in whole["priorities"])
    assert any(
        course["url"].startswith("https://") for row in whole["priorities"] for course in row["courses"]
    )
    assert client.get(ANALYTICS, headers=headers, params={"year": 6}).status_code == 422


def test_provided_counts_and_edits_are_kept(college) -> None:
    client, headers = college
    first = client.put(SETUP, headers=headers, json=_payload()).json()["programmes"]
    # Swap two names and codes, enter real counts for one programme and remove the rest.
    changed = [
        {
            **{key: first[1][key] for key in ("name", "code")},
            "id": first[0]["id"],
            "students": [60, 50, 40, 30],
        },
        {**{key: first[0][key] for key in ("name", "code")}, "id": first[1]["id"]},
    ]
    saved = client.put(SETUP, headers=headers, json=_payload(approximateStudents=400, programmes=changed))
    assert saved.status_code == 200, saved.text
    programmes = saved.json()["programmes"]
    assert [item["id"] for item in programmes] == [first[0]["id"], first[1]["id"]]
    assert programmes[0]["name"] == first[1]["name"]
    assert programmes[0]["students"] == [60, 50, 40, 30]
    assert [item["countSource"] for item in programmes] == ["provided", "demonstration"]
    assert sum(programmes[1]["students"]) == 220
    assert client.get(ANALYTICS, headers=headers).json()["countSource"] == "mixed"


@pytest.mark.parametrize(
    ("changes", "message"),
    [
        ({"programmes": []}, "at least 1"),
        ({"programmes": [{"name": "Civil Engineering", "code": "A"}] * 2}, "its own name"),
        ({"programmes": [{"name": "Fine Arts", "code": "FA"}]}, "Choose at least one target role"),
        ({"programmes": [{"name": "Civil Engineering", "code": "=1+1"}]}, "pattern"),
        ({"programmes": [{"name": "Civil Engineering", "code": "CV", "students": [1, 2]}]}, "4 years"),
        ({"programmes": [{"name": "Civil Engineering", "code": "CV", "students": [1, 1, 1, -1]}]}, "greater"),
        ({"approximateStudents": 0}, "greater"),
    ],
)
def test_invalid_setup_is_refused_and_changes_nothing(college, changes, message) -> None:
    client, headers = college
    client.put(SETUP, headers=headers, json=_payload())
    before = client.get(SETUP, headers=headers).json()
    response = client.put(SETUP, headers=headers, json=_payload(**changes))
    assert response.status_code == 422
    assert message in response.text
    assert client.get(SETUP, headers=headers).json() == before


def test_uploaded_results_replace_every_demonstration_figure(college) -> None:
    client, headers = college
    client.put(SETUP, headers=headers, json=_payload())
    template = client.get(f"{RESULTS}/template", headers=headers)
    assert template.status_code == 200
    rows = list(csv.reader(io.StringIO(template.text)))
    assert ["ECE", "1", "skill", "Verilog", "", "", ""] in rows

    upload = client.post(
        RESULTS,
        headers=headers,
        files=_csv(
            ["ECE", 4, "skill", "Verilog", 40, 30, 60],
            ["ECE", 4, "certification", "", 40, 10, ""],
            ["ECE", 3, "skill", "Verilog", "", "", ""],
        ),
    )
    assert upload.status_code == 200, upload.text
    assert upload.json() == {"recordedResults": 2}

    analytics = client.get(ANALYTICS, headers=headers).json()
    assert analytics["resultSource"] == "recorded"
    assert "supplied by your institution" in analytics["notice"]
    measured = [row for row in analytics["skills"] if row["averageLevel"] is not None]
    assert [(row["skill"], row["averageLevel"], row["gap"]) for row in measured] == [("Verilog", 60.0, 15.0)]
    assert measured[0]["evidencePercent"] == 75.0
    assert analytics["totals"]["certificationPercent"] == 25.0
    assert analytics["totals"]["projectPercent"] is None
    civil = next(item for item in analytics["programmes"] if item["code"] == "CV")
    assert civil["readinessPercent"] is None

    assert client.delete(RESULTS, headers=headers).status_code == 204
    assert client.get(ANALYTICS, headers=headers).json()["resultSource"] == "demonstration"


@pytest.mark.parametrize(
    ("row", "message"),
    [
        (["ECE", 4, "skill", "Verilog", 9, 3, 50], "protect privacy"),
        (["ECE", 4, "skill", "Verilog", 20, 21, 50], "cannot be more"),
        (["ECE", 4, "skill", "Verilog", 20, 10, 101], "0 to 100"),
        (["ECE", 4, "skill", "Verilog", 20, 10, "nan"], "0 to 100"),
        (["ECE", 4, "skill", "Juggling", 20, 10, 50], "skill list"),
        (["XYZ", 4, "skill", "Verilog", 20, 10, 50], "not in your setup"),
        (["ECE", 4, "grades", "", 20, 10, ""], "measure must be"),
        (["ECE", 4, "project", "", 20, 10, ""], "no completed skill results"),
    ],
)
def test_bad_results_are_refused_with_the_line_number(college, row, message) -> None:
    client, headers = college
    client.put(SETUP, headers=headers, json=_payload())
    response = client.post(RESULTS, headers=headers, files=_csv(row))
    assert response.status_code == 422
    assert message in response.json()["detail"]
    assert client.get(ANALYTICS, headers=headers).json()["resultSource"] == "demonstration"


def test_files_with_student_details_are_refused(college) -> None:
    client, headers = college
    client.put(SETUP, headers=headers, json=_payload())
    for content in (b"name,email,cgpa\nA Person,a@example.test,9", b"\xff\xfe\x00bad", b""):
        response = client.post(RESULTS, headers=headers, files={"file": ("x.csv", content, "text/csv")})
        assert response.status_code == 422
        assert "A Person" not in response.text


def test_institutions_are_isolated(auth_fixture, college) -> None:  # noqa: F811
    client, headers = college
    own = client.put(SETUP, headers=headers, json=_payload()).json()["programmes"][0]
    other = _headers(auth_fixture["organisation_b"])
    person = _headers(auth_fixture["individual_a"])

    assert client.get(SETUP, headers=other).json()["configured"] is False
    assert client.get(ANALYTICS, headers=other).status_code == 404
    # A business account cannot create a college setup.
    assert client.put(SETUP, headers=other, json=_payload()).status_code == 422
    client.patch("/api/v1/organisation/profile", headers=other, json={"organisationType": "institution"})
    taken = [{"id": own["id"], "name": "Taken", "code": "T"}]
    assert client.put(SETUP, headers=other, json=_payload(programmes=taken)).status_code == 422
    assert client.put(SETUP, headers=other, json=_payload()).status_code == 200
    params = {"programmeId": own["id"]}
    assert client.get(ANALYTICS, headers=other, params=params).status_code == 404
    assert client.delete(RESULTS, headers=other).status_code == 204
    assert client.get(SETUP, headers=headers).json()["programmes"][0] == own

    for method, path in (
        ("GET", SETUP),
        ("PUT", SETUP),
        ("GET", ANALYTICS),
        ("GET", f"{RESULTS}/template"),
        ("POST", RESULTS),
        ("DELETE", RESULTS),
    ):
        assert client.request(method, path).status_code == 401
        assert client.request(method, path, headers=person).status_code == 403


def test_seats_give_an_exact_and_proportional_split() -> None:
    counts = seat_counts({"CSE": 300, "CV": 60}, 1000)
    assert sum(sum(years) for years in counts.values()) == 1000
    assert 4.8 < sum(counts["CSE"]) / sum(counts["CV"]) < 5.2


def test_placements_and_seats_are_saved_kept_and_checked(college, auth_fixture) -> None:  # noqa: F811
    client, headers = college
    rows = [
        {"academicYear": "2025-26", "eligible": 40, "placed": 10, "companies": 7, "medianLakh": 4.25},
        {"academicYear": "2024-25", "eligible": 50, "placed": 25},
    ]
    programmes = [
        {"name": name, "code": code, "approvedSeats": 60, "placements": rows if code == "CSE" else []}
        for code, name in ENGINEERING_PROGRAMMES.items()
    ]
    body = _payload(programmes=programmes, placementSourceUrl="https://example.test/placements")
    saved = client.put(SETUP, headers=headers, json=body)
    assert saved.status_code == 200, saved.text
    assert {item["countSource"] for item in saved.json()["programmes"]} == {"seats"}

    analytics = client.get(ANALYTICS, headers=headers).json()
    assert analytics["countSource"] == "seats" and "approved seats" in analytics["notice"]
    placements = analytics["placements"]
    assert (placements["academicYear"], placements["placedPercent"]) == ("2025-26", 25)
    assert placements["programmes"][0]["previousPlacedPercent"] == 50
    assert analytics["market"]["city"]["name"] == "Bengaluru"
    # An engineering college sees its own fields, never the ones of the education industry.
    assert all(role["hiring"] and role["career"] != "Teacher" for role in analytics["roles"])

    # A client that does not know these fields must not delete them.
    kept = [
        {"id": item["id"], "name": item["name"], "code": item["code"]} for item in saved.json()["programmes"]
    ]
    again = client.put(SETUP, headers=headers, json=_payload(programmes=kept)).json()
    assert again["programmes"][0]["approvedSeats"] == 60
    assert len(again["programmes"][0]["placements"]) == 2
    assert again["placementSourceUrl"] == "https://example.test/placements"

    for wrong in (
        [{"academicYear": "2025-26", "eligible": 5, "placed": 6}],
        [{"academicYear": "2025", "eligible": 5, "placed": 5}],
        [rows[0], rows[0]],
    ):
        bad = _payload(programmes=[{"name": "Civil Engineering", "code": "CV", "placements": wrong}])
        assert client.put(SETUP, headers=headers, json=bad).status_code == 422
    unsafe = _payload(placementSourceUrl="javascript:alert(1)")
    assert client.put(SETUP, headers=headers, json=unsafe).status_code == 422
    other = client.get(ANALYTICS, headers=_headers(auth_fixture["organisation_b"]))
    assert other.status_code == 404


def test_programmes_can_last_one_to_five_years(college) -> None:
    client, headers = college
    programmes = [
        {
            "name": "Master of Business Administration",
            "code": "MBA",
            "durationYears": 2,
            "approvedSeats": 120,
        },
        {"name": "Bachelor of Architecture", "code": "BARCH", "durationYears": 5, "approvedSeats": 40},
        {"name": "Civil Engineering", "code": "CV", "approvedSeats": 60},
    ]
    saved = client.put(SETUP, headers=headers, json=_payload(approximateStudents=680, programmes=programmes))
    assert saved.status_code == 200, saved.text
    rows = {item["code"]: item for item in saved.json()["programmes"]}
    assert [len(rows[code]["students"]) for code in ("MBA", "BARCH", "CV")] == [2, 5, 4]
    assert (sum(rows["MBA"]["students"]), sum(rows["CV"]["students"])) == (240, 240)

    analytics = client.get(ANALYTICS, headers=headers).json()
    assert [item["year"] for item in analytics["years"]] == [1, 2, 3, 4, 5]
    assert analytics["totals"]["students"] == 680
    readiness = {item["code"]: item["years"][-1]["readinessPercent"] for item in analytics["programmes"]}
    assert min(readiness.values()) > 60
    fifth = client.get(ANALYTICS, headers=headers, params={"year": 5}).json()
    assert [item["code"] for item in fifth["programmes"] if item["students"]] == ["BARCH"]

    # Making a programme shorter removes the years it no longer has.
    shorter = [{**item, "id": rows[item["code"]]["id"]} for item in programmes]
    shorter[1]["durationYears"] = 4
    changed = client.put(SETUP, headers=headers, json=_payload(approximateStudents=680, programmes=shorter))
    assert len(changed.json()["programmes"][1]["students"]) == 4
    wrong = [{**programmes[0], "students": [1, 2, 3, 4]}]
    assert client.put(SETUP, headers=headers, json=_payload(programmes=wrong)).status_code == 422
