# Architecture

GLIDE is a React website, a FastAPI service and a PostgreSQL database. The
website never reads the database directly, and every permission check happens in
the API.

```mermaid
flowchart LR
    subgraph Browser
        IND[Individual portal]
        ORG[Organisation portal]
        PUB[Public portfolio page]
    end
    subgraph API["FastAPI service (/api/v1)"]
        ROUTERS[Routers<br/>validate input, check the account]
        SERVICES[Services<br/>rules and calculations]
        MODELS[SQLAlchemy models]
    end
    DB[(PostgreSQL)]
    FILES[[Private resume storage]]
    ADZUNA[Adzuna job API<br/>optional, off by default]
    GITHUB[GitHub public API]

    IND --> ROUTERS
    ORG --> ROUTERS
    PUB --> ROUTERS
    ROUTERS --> SERVICES --> MODELS --> DB
    SERVICES --> FILES
    SERVICES -.-> ADZUNA
    IND -.->|public repository import| GITHUB
```

## Backend layers

| Layer | Location | Responsibility |
| --- | --- | --- |
| Routers | `backend/app/api/v1/routers` | HTTP input and output, account checks |
| Schemas | `backend/app/schemas` | Shape and limits of requests and responses |
| Services | `backend/app/services` | Business rules, scoring, parsing |
| Models | `backend/app/models` | Database tables |
| Core | `backend/app/core` | Settings, password hashing, tokens |

## Accounts and permissions

Individuals and organisations have separate tables, tokens and routes. A token
from one portal is refused by the other. The API finds the profile from the
token, never from an ID sent by the browser. When a request names a record, the
query also filters by owner, so another person's record looks like it does not
exist (404).

Passwords are hashed with Argon2. Signing out raises the account's token
version, which ends all earlier sessions.

## Resume flow

```mermaid
sequenceDiagram
    actor User
    participant Web as Website
    participant API
    participant Store as Private storage
    participant DB as PostgreSQL
    User->>Web: Choose a PDF or DOCX
    Web->>API: Upload
    API->>API: Check type, size and content
    API->>Store: Save the original
    API->>DB: Save text, sections, skills and evidence
    API-->>Web: Analysis
    User->>Web: Generate ATS version
    Web->>API: Request a draft
    API-->>Web: Sections, missing items, unplaced lines
    User->>Web: Review and edit
    Web->>API: Export as DOCX or PDF
    API-->>User: File download (nothing stored)
```

The ATS builder rearranges text that already exists in the resume or profile. It
does not write new claims. Jobs and studies that GLIDE only detected in a resume
are not used to fill gaps, because detection can be wrong. Text it cannot place is shown to the user, and
missing sections are listed, not filled in.

## Scoring

All scores come from fixed weights in the code, so the same profile always gets
the same result.

| Score | Weights | Location |
| --- | --- | --- |
| Career match | Skills 50, education 15, experience 15, interests 10, target 10 | `services/career/engine.py` |
| Readiness | Skill coverage 45, proficiency 20, education 15, experience 15, evidence 5 | `services/career/engine.py` |
| Recommendation priority | Gap severity 35, career importance 25, readiness blocker 20, prerequisite 10, current proficiency 10 | `services/recommendations/recommendation_engine.py` |

Education gets full credit when the degree or field of study matches one of the
fields listed for the career. "Engineering" on its own covers very different
degrees, so it earns half. The name of the college is not counted.

Experience depends on relevance and length. A job counts fully when its title names
the target career. Otherwise it counts by the share of needed skills found in its
duties or normally used in that occupation. Twelve months earn full credit for
entry-level careers. Unrelated work scores the same as no work: 25 for entry-level
careers and 10 for others. The rules are in `services/career/experience.py`.

A certification's fit combines relevance to the career (55) and skill gaps covered
(45). The result is cut by up to half when the level is far above the person's
skills.

A tool also shows part of its wider skill: AWS counts towards Cloud Computing, and
AutoCAD towards CAD, up to the level "working". The person's own entry always wins.

The weights are product decisions. They have not been validated against hiring
outcomes.

**Skill strength** is the percentage on the Skill Matrix page. It starts from the level
the person chose and moves up with projects, resume mentions, work and certificates, at
most halfway to the next level. It is for display only; match and readiness keep using
the chosen level. The rules are in `services/career/skill_strength.py`.

**Copilot** has two parts and no language model. A small text classifier
(`lib/data/intentModel.ts`) recognises what a question is about. It learns in the browser
from the example questions in `copilotExamples.ts` and `orgCopilotExamples.ts`: words,
word pairs and letter groups become TF-IDF values, and softmax regression learns which
of them point to which topic. Fixed rules then write the answer from the account's own
data. When a question is unclear it offers three likely ones, and when it is off topic it
says so. `tests/copilotQuestions.json` holds questions that are kept apart from the
examples; at least 90% must reach the right topic. To teach a new wording, add it to the
examples, not to that file.

The Career Copilot also handles small talk, remembers the last answer and runs a practice
interview. Someone in distress is pointed to Tele-MANAS before anything else. The
Organisation Copilot answers for a whole college, a programme or a year, or for a
business. It labels demonstration and reference data and never shows individual people.

**Career Simulator** scores a temporary copy of the profile. Only the scenario's
inputs are saved, never the profile.

## Market and organisation data

**Published hiring figures** are the main market source. `services/market/india_hiring.py`
holds the yearly change and monthly index of seven Indian cities and 35 fields from the
public Naukri JobSpeak report, and links every career to the closest field. A skill's
figure is the average of the careers that use it; required skills count twice. To update
them, copy the new report's figures and change the period and date in that file. A place
outside the report shows no city figure.

**City forecast** (`services/market/city_forecast.py`): each of the next six months
starts from the same month a year earlier, because hiring has strong seasons, and is
adjusted by the average yearly change of the last three published periods. The same rule
applied to months that are already known gives the typical error, which the app shows
(3.9% for Bengaluru).

## Protection

- `core/rate_limit.py`: ten failed sign-ins in 15 minutes for one account and connection,
  and 20 new accounts an hour for one connection. The reply is 429 with `Retry-After`.
  Counts live in memory, so several server processes would each keep their own. Behind a
  proxy, start uvicorn with `--proxy-headers` and trust only that proxy's address.
- `core/security_headers.py`: protection headers on every API reply, and no caching of
  personal data. The website's own headers are set by its host.

Market signals are reference records created by migrations and marked
`is_simulation`. Forecasts extend that history with a linear trend. Organisation
views combine the same signals with the organisation's industry, size and city.
A city without its own signals uses the overall baseline, and the response says
so.

`services/market/providers.py` defines the provider interface. Setting
`MARKET_PROVIDER=adzuna` with valid credentials enables live job counts.

## Higher education

An organisation of type Institution enters its programmes, an approximate student
total and, when known, the students in each year. `services/institution` then
compares each programme's skills with the careers linked to it.

- **Student numbers** come from the college. Missing numbers are filled with a
  demonstration split that adds up to the total and is labelled.
- **Results** come from one source at a time: group totals uploaded as CSV, or a
  repeatable demonstration. They are never mixed.
- **Privacy:** there is no table for students. Files with extra columns or groups
  under 10 students are refused.
- **Careers** linked to a programme are examples, not placement results.

## Portfolio publishing

Drafts are private. Each portfolio gets an address made from the person's name
and a random ending, and the owner can change it. Publishing exposes only items
marked "included", plus the name, headline, bio, skills and certifications. The
profile headline is used when the portfolio has none. Email, phone and resume are never included. Unpublished and unknown addresses give the same response.
