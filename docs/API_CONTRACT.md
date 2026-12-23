# GLIDE API Contract

This document defines the API contract between the GLIDE frontend and the FastAPI backend.

## Base URL
All API endpoints will be prefixed with `/api/v1`.

## Common Conventions
- **Authentication**: Endpoints requiring authentication expect a signed JWT Bearer token in the `Authorization` header (`Authorization: Bearer <token>`). Tokens are short-lived and identify one account context (`individual` or `organisation`); the frontend portal value is not an authentication boundary.
- **Response Format**: Responses are standard JSON. Errors use the HTTP status code and this body; for invalid fields (`422`), `detail` is a list with one entry per problem:
  ```json
  {
    "detail": "Human readable message"
  }
  ```

---

## A. Authentication

### Individual Registration
- **Method**: `POST`
- **Route**: `/api/v1/auth/individual/register`
- **Auth**: None
- **Request**:
  ```json
  {
    "email": "user@example.com",
    "password": "securepassword",
    "accountType": "student",
    "firstName": "Jane",
    "lastName": "Doe"
  }
  ```
- **Response**:
  ```json
  {
    "token": "eyJhbGci...",
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "accountType": "student",
      "firstName": "Jane",
      "lastName": "Doe"
    }
  }
  ```

### Individual Login
- **Method**: `POST`
- **Route**: `/api/v1/auth/individual/login`
- **Auth**: None
- **Request**: `{ "email": "user@example.com", "password": "securepassword" }`
- **Response**: `{ "token": "...", "user": { ... } }`

### Individual Logout
- **Method**: `POST`
- **Route**: `/api/v1/auth/individual/logout`
- **Auth**: Required (Individual)
- **Request**: Empty
- **Response**: `{ "success": true }`
- **Logout semantics**: the account token version is incremented server-side, so the presented token and previously issued tokens are rejected while persistent account/profile data remains.

### Individual Session (Current User)
- **Method**: `GET`
- **Route**: `/api/v1/auth/individual/session`
- **Auth**: Required (Individual)
- **Response**: `{ "user": { ... } }`
- **Alias**: `GET /api/v1/auth/individual/me` returns the same response.

### Organisation Registration
- **Method**: `POST`
- **Route**: `/api/v1/auth/organisation/register`
- **Auth**: None
- **Request**: `{ "email": "admin@org.com", "password": "...", "organisationType": "business", "companyName": "Acme Corp" }`
- **Response**: `{ "token": "...", "organisation": { "id": "...", "companyName": "Acme Corp" } }`

### Organisation Login
- **Method**: `POST`
- **Route**: `/api/v1/auth/organisation/login`
- **Auth**: None
- **Request**: `{ "email": "admin@org.com", "password": "..." }`
- **Response**: `{ "token": "...", "organisation": { ... } }`

### Organisation Logout
- **Method**: `POST`
- **Route**: `/api/v1/auth/organisation/logout`
- **Auth**: Required (Organisation)
- **Request**: Empty
- **Response**: `{ "success": true }`
- **Logout semantics**: the organisation token version is incremented server-side, invalidating existing tokens while persistent organisation data remains.

### Organisation Session
- **Method**: `GET`
- **Route**: `/api/v1/auth/organisation/session`
- **Auth**: Required (Organisation)
- **Response**: `{ "organisation": { ... } }`
- **Alias**: `GET /api/v1/auth/organisation/me` returns the same response.

---

## B. Individual Profile

All endpoints require Individual Authentication. Data is user-specific.

### Get Profile
- **Method**: `GET`
- **Route**: `/api/v1/individual/profile`
- **Response**: `{ "id": "...", "firstName": "...", "lastName": "...", "phone": null, "headline": null, "interests": [], "careerDomain": null, "targetCareer": null, "skills": [], "experience": [], "education": [], "certifications": [], "careerTargets": [] }`

### Update Profile
- **Method**: `PATCH`
- **Route**: `/api/v1/individual/profile`
- **Request**: `{ "firstName": "Janet" }`
- **Response**: `{ "success": true, "profile": { ... } }`

### Update Education / Experience / Skills / Certifications / Location
Dedicated CRUD routes are provided for individual records:
- `GET|POST /api/v1/individual/profile/education`, `GET|PATCH|DELETE /api/v1/individual/profile/education/{id}`
- `GET|POST /api/v1/individual/profile/experience`, `GET|PATCH|DELETE /api/v1/individual/profile/experience/{id}`
- `GET|POST /api/v1/individual/profile/skills`, `PATCH|DELETE /api/v1/individual/profile/skills/{id}`
- `GET|POST /api/v1/individual/profile/certifications`, `PATCH|DELETE /api/v1/individual/profile/certifications/{id}`
- `GET /api/v1/individual/profile/career-targets`, `PUT /api/v1/individual/profile/career-target`, `DELETE /api/v1/individual/profile/career-target/{id}`
- `PUT /api/v1/individual/profile/location` with `{ "location": "..." }`

All record routes scope by the authenticated individual account; an ID from another account returns `404`.

---

## C. Resume Intelligence

### Upload Resume
- **Method**: `POST`
- **Route**: `/api/v1/intelligence/resume/upload`
- **Auth**: Required (Individual)
- **Request**: `multipart/form-data` with `file` field.
- **Response**:
  ```json
  {
    "success": true,
    "resumeId": "uuid",
    "fileName": "resume.pdf",
    "contentType": "application/pdf",
    "fileSizeBytes": 12345,
    "status": "completed",
    "analysisStatus": "completed",
    "parsedData": { "extractedText": "...", "sections": {}, "characterCount": 123, "extractedSkills": [] }
  }
  ```
- Only PDF and DOCX are accepted. Files are size-limited, validated by extension/content signature, stored under a generated account-scoped key, and deduplicated by SHA-256 content hash.
- Pass 5 adds career-agnostic NLP extraction. `skills` contain canonical names, taxonomy categories, confidence, and short evidence; `education` and `experience` are conservative structured detections. Pass 6 adds deterministic career recommendations, readiness, and skill-gap scoring. Pass 8 adds explicitly simulated/reference market signals, and Pass 9 adds reference-based demand estimates.
- `GET /api/v1/intelligence/resume/` lists the authenticated individual's uploads; `GET /api/v1/intelligence/resume/{resumeId}` reads one owned upload and its analysis status.

### Analyze Resume
- **Methods**: `POST` to trigger/re-run; `GET` to retrieve the latest result.
- **Routes**: `/api/v1/resumes/{resumeId}/analyze`, `/api/v1/resumes/{resumeId}/analysis`
- **Aliases**: `/api/v1/intelligence/resume/{resumeId}/analyze` and `/api/v1/intelligence/resume/{resumeId}/analysis`
- **Auth**: Required (Individual)
- **Response**: `{ "success": true, "resumeId": "uuid", "status": "analyzed", "analysisStatus": "completed", "analysisVersion": "nlp-skill-extraction-v1", "skills": [], "education": [], "experience": [], "summary": {} }`
- Resume ownership is resolved from the authenticated individual account. Another individual's resume returns `404`; organisation tokens are rejected.

---

## D. Career Intelligence

All endpoints require Individual Authentication. They must accept a `CareerContext` to remain agnostic.
Context can be passed via Query Parameters `?domain=...&targetCareer=...` or inferred from the user's profile if omitted.

### Career Recommendations
- **Method**: `GET`
- **Route**: `/api/v1/career/recommendations`
- **Query Params**: `domain` (optional), `targetCareer` (optional)
- **Response**: `{ "recommendations": [ { "id": "...", "role": "...", "domain": "Engineering", "matchScore": 78, "components": { "skillMatch": 82, "educationAlignment": 70, "experienceAlignment": 40, "interestAlignment": 80, "targetAlignment": 50 }, "missingSkills": [], "matchedSkills": [], "reasons": [], "explanation": "...", "careerDescription": "..." } ] }`

Recommendations are ranked deterministic profile-based estimates across the seeded multi-domain career taxonomy. They are not labour-market claims or hiring predictions.

### Career Match Details
- **Method**: `GET`
- **Route**: `/api/v1/career/{careerId}/match`
- **Auth**: Required (Individual)
- **Response**: A single recommendation with career description and typical experience level.

### Career Skill Gaps
- **Method**: `GET`
- **Route**: `/api/v1/career/{careerId}/skill-gaps`
- **Auth**: Required (Individual)
- **Response**: `{ "careerId": "...", "career": "...", "gaps": [ { "skillId": "...", "skill": "...", "category": "...", "importance": "high", "requirementType": "required", "currentLevel": null, "targetLevel": "proficient", "gap": 1, "priority": "critical", "rationale": "..." } ] }`

Missing proficiency is represented as `null`; the service does not invent a current level.

### Skill Strength
- **Method**: `GET`
- **Route**: `/api/v1/career/skill-strength`
- **Auth**: Required (Individual)
- **Response**: `{ "skills": [ { "skill": "Python", "level": "Intermediate", "percent": 72, "evidence": ["2 projects", "7 resume mentions"] } ] }`, strongest first

`percent` starts from the level the person chose. Published projects, resume mentions,
work experience and certificates move it up, at most halfway to the next level. It is
`null` when no level is set. It is for display; match and readiness use the chosen level.

### Career Readiness
- **Method**: `GET`
- **Route**: `/api/v1/career/{careerId}/readiness`
- **Auth**: Required (Individual)
- **Response**: Includes `overallScore`, required skill coverage, proficiency, education and experience alignment, evidence, strengths, blockers, and improvement opportunities.
- **Limitation**: This is a profile readiness estimate, not a probability of employment or a hiring prediction.
- **Side effect**: a changed score for the main target career is added to the history.
- `GET /api/v1/career/readiness-history` returns `career` and `points` (`capturedAt`,
  `readiness`, `skillLevel`), oldest first. Points are recorded, never estimated.

### Personalized Recommendations (Pass 7)

All recommendation endpoints require Individual Authentication. The target
career is resolved from the authenticated profile's active target when omitted;
callers may provide `targetCareer` or `careerId` to request a different shared
career taxonomy target. No account ID is accepted from the client.

- `GET /api/v1/recommendations/learning`
- `PATCH /api/v1/recommendations/learning/{id}`
- `GET /api/v1/recommendations/certifications`
- `PATCH /api/v1/recommendations/certifications/{id}`
- `GET /api/v1/recommendations/projects`
- `PATCH /api/v1/recommendations/projects/{id}`
- `GET /api/v1/recommendations/pathway`
- `GET /api/v1/recommendations/next-best-move`
- `PATCH /api/v1/recommendations/next-best-move/{id}`

Learning, certification, project, and next-move responses expose typed
recommendations with `title`, `description`, `priority`, `status`, target
career, related skills, reason, impact, and reference-data provenance. Status
updates accept `recommended`, `saved`, `started`, `completed`, or `dismissed`.
The pathway response contains current state, near-term, intermediate, advanced,
and career-ready stages.

Recommendations are deterministic profile-based guidance, not verified course
reviews, employment guarantees, or an optimally validated strategy. The
project ideas are written for GLIDE; certifications and courses link to official
pages that were reviewed by hand.

The older `/api/v1/intelligence/career/*` shapes below are **not implemented**.
They are early proposals kept for reference, and requests to them return `404`.
Pass 7's `/api/v1/recommendations/*`
routes above are the current backend endpoints.

### Reserved Career Intelligence Compatibility Shapes
- **Method**: `GET`
- **Route**: `/api/v1/intelligence/career/pathways`
- **Query Params**: `domain`, `targetCareer`
- **Response**: `{ "title": "...", "steps": [ { "phase": "...", "title": "...", "milestones": [] } ] }`

### Career Readiness & Skill Gaps
- **Method**: `GET`
- **Route**: `/api/v1/intelligence/career/readiness`
- **Query Params**: `domain`, `targetCareer`
- **Response**: `{ "overallScore": 75, "skillGaps": [ { "skill": "...", "importance": "High", "currentLevel": "Beginner", "targetLevel": "Advanced" } ] }`

### Learning Roadmap
- **Method**: `GET`
- **Route**: `/api/v1/intelligence/career/roadmap`
- **Query Params**: `domain`, `targetCareer`
- **Response**: `{ "phases": [ { "title": "...", "duration": "...", "modules": [] } ] }`

### Certifications
- **Method**: `GET`
- **Route**: `/api/v1/intelligence/career/certifications`
- **Query Params**: `domain`, `targetCareer`
- **Response**: `{ "certifications": [ { "name": "...", "issuer": "...", "difficulty": "...", "timeToComplete": "..." } ] }`

### Next Best Moves
- **Method**: `GET`
- **Route**: `/api/v1/intelligence/career/next-best-moves`
- **Query Params**: `domain`, `targetCareer`
- **Response**: `{ "moves": [ { "type": "skill", "title": "...", "impact": "High" } ] }`

### Portfolio/Project Recommendations
- **Method**: `GET`
- **Route**: `/api/v1/intelligence/career/projects`
- **Query Params**: `domain`, `targetCareer`
- **Response**: `{ "projects": [ { "title": "...", "description": "...", "tech": [] } ] }`

### Career Simulation
- **Method**: `POST`
- **Route**: `/api/v1/intelligence/career/simulate`
- **Request**: `{ "domain": "...", "targetCareer": "...", "addedSkills": ["GraphQL"] }`
- **Response**: `{ "newMatchScore": 85, "salaryImpact": "+10%", "projectedReadiness": "High" }`

---

## E. Market Intelligence (Pass 8)

These endpoints require Individual Authentication. They are profile-scoped and
accept optional `location`, `domain`, `career`, `experience_level`, repeated or
comma-separated `skills`, `period_start`, `period_end`, and `limit` query
parameters. If `location` is omitted, the authenticated individual's profile
location is used. Known aliases such as `Bangalore` and `Bengaluru` resolve to
the same canonical location; unsupported cities return an explicit empty
reference result and never substitute another city.

All responses include source/freshness metadata and a `referenceDataNotice`.
Current records are controlled development reference/simulation data with
abstract demand indexes; they are not live vacancy counts, salary claims,
forecasts, or verified labour-market statistics.

### Market Pulse
- **Method**: `GET`
- **Route**: `/api/v1/market/pulse`
- **Response**: location, resolved career/domain, demand index/level/trend,
  `topRoles`, `topSkills`, `emergingSkills`, source metadata, and the explicit
  reference-data notice.

### Published hiring figures
- **Method**: `GET`
- **Route**: `/api/v1/market/hiring?location=&career=`
- **Response**: `city` (`name`, `changePercent`, twelve months of `series`, and a six-month
  `forecast` with its `typicalErrorPercent`; `null`
  when the report does not cover the place), `indiaChangePercent`, `career` and
  `related` with the closest published `category` and its `changePercent`,
  `skills` with `careerCount` and the average change of the careers that use them,
  and `source`. Every change compares with the same months a year earlier.
- The figures come from the public Naukri JobSpeak report. They follow activity on
  one job site and are kept in `services/market/india_hiring.py`.

### Role Demand
- **Method**: `GET`
- **Route**: `/api/v1/market/roles`
- **Response**: typed role demand records with career, domain, demand
  index/level/trend, relevant skills, source metadata, and the reference-data
  notice.

### Skill Demand
- **Method**: `GET`
- **Route**: `/api/v1/market/skills`
- **Response**: typed skill demand records with category, related careers,
  demand index/level/trend, source metadata, and the reference-data notice.

### Future-Skill Signals
- **Method**: `GET`
- **Route**: `/api/v1/market/future-skills`
- **Response**: typed emerging-skill signals with related careers, trend,
  horizon, confidence, rationale, source metadata, and the reference-data
  notice. These are signals, not forecasts or certainty claims.

The provider boundary is `app.services.market.data_sources.MarketDataProvider`.
No paid API or live labour-market integration is part of Pass 8.

### Demand Forecasting (Pass 9)

These endpoints require Individual Authentication and use the same
profile-aware location, domain, career, and skill context as the market routes.
Supported `horizon_months` values are `3`, `6`, `12`, and `24`. Optional
`period_start` and `period_end` parameters bound the historical data window.

- **Method**: `GET`
- **Routes**: `/api/v1/market/forecast/roles` and
  `/api/v1/market/forecast/skills`
- **Role query**: `location`, `domain`, `career`, `horizon_months`, historical
  period, and `limit`.
- **Skill query**: the same parameters plus optional `skill`.
- **Response**: `{ "location": {}, "forecasts": [ { "target": "Data Analyst", "targetType": "career", "horizonMonths": 12, "forecast": [ { "periodStart": "2026-02-01", "demandIndex": 86.4, "lowerBound": null, "upperBound": null } ], "trend": "up", "method": "linear_trend_reference_fallback", "confidence": null, "dataQuality": "good", "historicalPeriodStart": "2025-08-01", "historicalPeriodEnd": "2026-01-01", "source": "...", "sourceType": "reference", "sourceFreshness": "controlled_reference", "providerStatus": "reference_fallback", "isSimulation": true, "isReferenceData": true, "explanation": "...", "limitations": [] } ], "referenceDataNotice": "..." }`

Pass 9 uses a transparent linear-trend fallback over contiguous monthly
reference history. It requires at least three ordered monthly points, resolves
duplicate periods deterministically, and rejects gaps instead of inventing
values. The current controlled dataset is simulation/reference data, so model
confidence intervals are not reported and `confidence` remains `null`.
Insufficient history returns an explicit empty forecast with
`dataQuality=insufficient_data`; it is not converted into a fabricated
prediction.

## G. Pass 12 source-aware intelligence and simulator

Market responses continue to expose `source`, `sourceType`, `isSimulation`,
and `isReferenceData`. They may also include `sourceUrl`, `retrievedAt`,
`freshness`, and `providerStatus`; role and skill items may include
`openingsCount` only when a provider supplies a raw count. `providerStatus` is
`verified_live`, `mixed`, `reference_fallback`, `not_configured`,
`provider_auth_failed`, `temporarily_unavailable`, or `no_data`. The local
default is a controlled reference feed, so clients must display
`REFERENCE / SIMULATION`.
A provider response may be displayed as `LIVE / VERIFIED` only when
`sourceType=verified`, `isSimulation=false`, and `providerStatus=verified_live`.

The optional provider is configured server-side with `MARKET_PROVIDER` and
provider credentials. Provider failure returns the safe reference result or an
explicit no-data result; it never fabricates a vacancy count, salary, or
confidence value. Location aliases such as Bangalore/Bengaluru resolve to the
canonical Bengaluru record. Any city can be saved; one without reference signals
returns an empty Individual market result rather than another city's data.

### Career simulator

- **Method**: `POST`
- **Route**: `/api/v1/simulator/run`
- **Authentication**: Individual only; organisation tokens are rejected.
- **Request**: `{ "targetCareer": "AI/ML Engineer", "hypotheticalSkills": ["Cloud Computing"], "hypotheticalSkillLevels": { "Cloud Computing": "proficient" }, "experienceMonths": 3, "horizonMonths": 6, "location": "Bengaluru" }`
- **Response**: includes `baselineReadiness`, `projectedReadiness`,
  `readinessImprovement`, `studyPlan` (`totalHours`, `hoursPerWeek`, `rating`,
  `message`), `skillGapReduction`, deterministic market-alignment
  and career-fit metrics, `compensation`, `methodology`, and `limitations`.
  `compensation.available=false` with `currency=INR` and `symbol=₹` is a
  supported result when India is resolved but no sourced compensation data is
  available. Hypothetical skills are assumptions and are never added to the
  profile. They are stored only as inputs of a scenario the user saves.
- **Related routes**: `GET /api/v1/simulator/options` returns the
  target career, all careers and the skills to choose from; `targetCareer` selects
  another career. `GET|POST /api/v1/simulator/scenarios` and
  `DELETE /api/v1/simulator/scenarios/{scenarioId}` manage saved scenarios. Saving
  calculates the result on the server and stores it as `result`. Saving under a
  name that exists updates that scenario.

### Goals

`GET/POST /api/v1/individual/goals` and `PUT/DELETE /api/v1/individual/goals/{goalId}`
use `title`, `description`, `targetDate`, `status` (`active` or `completed`) and
`milestones` (`id`, `title`, `completed`). Another account's goal returns 404.

### Free courses

Learning recommendations include `courses`: `title`, `provider`, `url`, `level`,
`certificate`, `freeToStudy` and `reviewedOn`. The list is written by hand and
checked on the `reviewedOn` date; it is not a live feed.

### Certification source metadata

`GET /api/v1/recommendations/certifications` returns provider, official
`sourceUrl`, `source`, `retrievedAt`, `freshness`, `verified`, `price`,
`currency`, `prerequisites`, and `examStatus` fields where available. A
source-linked official record has `verified=false` until current availability
is independently checked. `matchScore` (0 to 100) is the fit of that certification
for the person. A `price` of 0 means free; no price means the page states none.

---

## F. Organisation Intelligence (Pass 10)

All endpoints require Organisation Authentication. Individual tokens are
rejected. Results are scoped to the authenticated organisation's own profile;
no organisation ID is accepted from the client. Optional `location` and
`limit` query parameters are validated. A location query is an exploration
override and does not change account ownership.

The authenticated organisation may read or update its own settings through
`GET/PATCH /api/v1/organisation/profile`. Updates accept `companyName`,
`industry`, `size`, `location` (any city; one without reference signals uses
the overall baseline), and JSON `settings`. No account or profile ID is accepted
from the client.

The current database has no employee/workforce table. Pass 10 therefore uses
deterministic anonymized reference scenarios derived from organisation type,
industry, size, location, and shared market/career signals. Responses mark
`sourceType=reference`, `isSimulation=true`, `isReferenceData=true`, and
include a limitation notice. They do not expose individual profiles, resumes,
employee counts, or private capability evidence.

`GET /api/v1/organisation/profile` also returns `organisationType` (`business`,
`employer` or `institution`).

### Colleges

These routes accept no organisation ID and return 404 for organisations that are
not of type `institution` or have no setup.

- `GET /api/v1/organisation/institution` returns `configured`, `shortName`,
  `approximateStudents`, `programmes` (`id`, `name`, `code`, `careers`,
  `durationYears`, `students` for each year, `countSource`, `approvedSeats`, `placements`),
  `recordedResults`, `placementSourceUrl` and `careerOptions`. Before setup it returns `configured=false`.
- `PUT /api/v1/organisation/institution` replaces the setup. Each programme needs
  a different name and code. `durationYears` is 1 to 5 (4 for a new programme) and
  `students` needs one number for each year. Without `careerIds`, careers are suggested from the
  programme name. Without `students`, GLIDE splits the approximate total: by
  `approvedSeats` when all those programmes have them (`countSource=seats`),
  otherwise as `countSource=demonstration`. `placements` holds published totals for
  each academic year: `academicYear` (such as `2025-26`), `eligible`, `placed`, and
  optionally `offers`, `companies`, `highestLakh` and `medianLakh`. Seats, placements
  and the source link stay as they are when a request leaves them out.
- `GET .../analytics?programmeId=&year=` returns totals, programmes, years, skills,
  categories, roles, priorities with free courses, emerging themes, `placements`
  (latest year, or `null`) and `market` (city hiring).
  `resultSource` is `recorded` or `demonstration`; `countSource` is `provided`,
  `seats`, `demonstration` or `mixed`; `notice` states this in words. The two kinds of
  result are never combined.
- `POST .../results` accepts a CSV with exactly these columns:
  `programme_code,year,measure,skill,students_assessed,students_meeting,average_level`.
  `measure` is `skill`, `project`, `certification` or `learning` (students on track
  with planned learning). `skill` and `average_level` (0 to 100) are used only for
  `skill`. Groups under 10 students, other columns, files over 1 MB and more than
  10,000 lines are refused with 422, and stored results stay unchanged.

### Command Center
- **Method**: `GET`
- **Route**: `/api/v1/organisation/command-center`
- **Response**: Organisation context, capability coverage, critical skill gaps,
  high-priority talent needs, role-demand indicators, emerging skills,
  readiness trend, metadata, and the simulation notice.

### Talent Intelligence
- **Method**: `GET`
- **Route**: `/api/v1/organisation/talent-intelligence`
- **Response**: Shared-taxonomy skill distribution, category capability
  coverage, concentration, gap severity (same scale as Talent Gap Radar),
  priority capabilities, metadata, and limitations.

### Role and Skill Demand
- **Method**: `GET`
- **Route**: `/api/v1/organisation/role-demand`
- **Response**: Role demand with trend/relevant skills and skill demand with
  trend, importance, related roles, and source metadata. `market`, `hiring`,
  `hiringChangePercent` and `careerCount` hold the published hiring figures.

### Workforce Insights
- **Method**: `GET`
- **Route**: `/api/v1/organisation/workforce-insights`
- **Response**: Reference capability coverage, readiness/coverage trend,
  capability breakdown, workforce indicators, metadata, and limitations.

### Future Skills
- **Method**: `GET`
- **Route**: `/api/v1/organisation/future-skills`
- **Response**: Skill, domain, related roles, trend, horizon, rationale,
  confidence/source metadata, monthly reference demand `history`
  (`period`, `demandIndex`), and simulation/reference status.

### Talent Gap Radar
- **Method**: `GET`
- **Route**: `/api/v1/organisation/talent-gap-radar`
- **Response**: Capability, current level, required level, gap, severity
  (`Critical`, `High`, `Moderate`, or `Healthy`), related roles, recommended
  action category, coverage, metadata, and limitations.

---

## H. ATS Resume Export

Individual authentication. Nothing from a draft or an export is stored, and
responses are sent with `Cache-Control: no-store`.

### Draft

- **Route**: `GET /api/v1/intelligence/resume/{resumeId}/ats-draft`
- **Response**: `{ resumeId, fileName, resume, sources, strengths, missing, keywords, unplaced }`
  - `resume`: `contact`, `summary`, `skills`, and lists of
    `{ heading, details, bullets }` for `experience`, `internships`,
    `projects`, `education`, `certifications` and `achievements`.
  - `sources`: whether each section came from the `resume`, the `profile` or
    `resume_and_profile`.
  - `missing`: sections or details that were not found. They are never filled in.
  - `keywords`: target-career skills found, or not found, in the resume.
  - `unplaced`: resume lines that did not fit a section, for the user to review.
- **Errors**: `404` when the resume does not exist or belongs to someone else.

### Export

- **Route**: `POST /api/v1/intelligence/resume/ats-export?format=docx|pdf`
- **Request**: the reviewed `resume` object.
- **Response**: the file as a download. Empty sections are left out.

## I. Portfolio

Owner routes need Individual authentication.

| Route | Purpose |
| --- | --- |
| `GET /api/v1/individual/portfolio` | Page details, all items and a preview of the public page |
| `PATCH /api/v1/individual/portfolio` | Change `slug`, `headline` or `bio`; `409` when the address is taken |
| `POST /api/v1/individual/portfolio/publish` | Publish; needs at least one included item |
| `POST /api/v1/individual/portfolio/unpublish` | Take the page down |
| `POST /api/v1/individual/portfolio/projects` | Add an item |
| `PATCH /api/v1/individual/portfolio/projects/{projectId}` | Change only the fields sent |
| `DELETE /api/v1/individual/portfolio/projects/{projectId}` | Delete an item |
| `GET /api/v1/public/portfolios/{slug}` | The published page, without sign-in |

Item fields: `title`, `description`, `content`, `outcomes`, `category`, `role`,
`dateLabel`, `url`, `repositoryUrl`, `skills`, `imageUrls`, `extraSections` and
`isPublic`. Links must start with `http://` or `https://`.

The public response contains `name`, `headline`, `bio`, `skills`,
`certifications` and included `projects`. It never contains an email address,
phone number or resume. Unpublished and unknown addresses both return `404`.
