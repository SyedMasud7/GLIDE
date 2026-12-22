# API documentation

All 87 endpoints, listed from the application itself. Run the API and open
`/docs` to see every field and try requests. [API_CONTRACT.md](API_CONTRACT.md)
describes the shapes the website relies on.

## Conventions

- Paths start with `/api/v1`. Fields use `camelCase`, dates use ISO 8601 and IDs
  are UUIDs.
- Errors look like `{"detail": "message"}`. For invalid fields, `detail` is a list.
- "Token" shows whether a signed-in account is needed.

| Status | Meaning |
| --- | --- |
| 401 | Not signed in, or the session ended |
| 403 | Signed in with the wrong type of account |
| 404 | Not found, or owned by another account |
| 409 | Conflicts with an existing record |
| 422 | The input is not valid |

## Accounts

Registration and sign-in return a token. Send it as `Authorization: Bearer <token>`. Signing out ends every session of that account.

| Method | Path | Purpose | Token |
| --- | --- | --- | --- |
| POST | `/api/v1/auth/individual/register` | Register individual account | No |
| POST | `/api/v1/auth/individual/login` | Login individual | No |
| POST | `/api/v1/auth/individual/logout` | Logout current individual | Yes |
| GET | `/api/v1/auth/individual/session` | Current individual | Yes |
| GET | `/api/v1/auth/individual/me` | Current individual | Yes |
| GET | `/api/v1/auth/individual/profile/{profile_id}` | Get individual profile | Yes |
| POST | `/api/v1/auth/organisation/register` | Register organisation account | No |
| POST | `/api/v1/auth/organisation/login` | Login organisation | No |
| POST | `/api/v1/auth/organisation/logout` | Logout current organisation | Yes |
| GET | `/api/v1/auth/organisation/session` | Current organisation | Yes |
| GET | `/api/v1/auth/organisation/me` | Current organisation | Yes |
| GET | `/api/v1/auth/organisation/profile/{profile_id}` | Get organisation profile | Yes |

## Individual profile

Always the signed-in person's own profile. Requires an individual account.

| Method | Path | Purpose | Token |
| --- | --- | --- | --- |
| GET | `/api/v1/individual/profile` | Get profile | Yes |
| PATCH | `/api/v1/individual/profile` | Update profile | Yes |
| GET | `/api/v1/individual/profile/education` | List education | Yes |
| POST | `/api/v1/individual/profile/education` | Create education | Yes |
| GET | `/api/v1/individual/profile/education/{education_id}` | Get education | Yes |
| PATCH | `/api/v1/individual/profile/education/{education_id}` | Update education | Yes |
| DELETE | `/api/v1/individual/profile/education/{education_id}` | Delete education | Yes |
| GET | `/api/v1/individual/profile/experience` | List experience | Yes |
| POST | `/api/v1/individual/profile/experience` | Create experience | Yes |
| GET | `/api/v1/individual/profile/experience/{experience_id}` | Get experience | Yes |
| PATCH | `/api/v1/individual/profile/experience/{experience_id}` | Update experience | Yes |
| DELETE | `/api/v1/individual/profile/experience/{experience_id}` | Delete experience | Yes |
| GET | `/api/v1/individual/profile/skills` | List skills | Yes |
| POST | `/api/v1/individual/profile/skills` | Create skill | Yes |
| PATCH | `/api/v1/individual/profile/skills/{association_id}` | Update skill | Yes |
| DELETE | `/api/v1/individual/profile/skills/{association_id}` | Delete skill | Yes |
| GET | `/api/v1/individual/profile/certifications` | List certifications | Yes |
| POST | `/api/v1/individual/profile/certifications` | Create certification | Yes |
| PATCH | `/api/v1/individual/profile/certifications/{association_id}` | Update certification | Yes |
| DELETE | `/api/v1/individual/profile/certifications/{association_id}` | Delete certification | Yes |
| GET | `/api/v1/individual/profile/career-targets` | List career targets | Yes |
| PUT | `/api/v1/individual/profile/career-target` | Upsert career target | Yes |
| DELETE | `/api/v1/individual/profile/career-target/{target_id}` | Delete career target | Yes |
| PUT | `/api/v1/individual/profile/location` | Update location | Yes |

## Goals

Goals belong to the signed-in individual.

| Method | Path | Purpose | Token |
| --- | --- | --- | --- |
| GET | `/api/v1/individual/goals` | List goals | Yes |
| POST | `/api/v1/individual/goals` | Create goal | Yes |
| PUT | `/api/v1/individual/goals/{goal_id}` | Update goal | Yes |
| DELETE | `/api/v1/individual/goals/{goal_id}` | Delete goal | Yes |

## Portfolio

Private to the owner. Publishing needs at least one included item.

| Method | Path | Purpose | Token |
| --- | --- | --- | --- |
| GET | `/api/v1/individual/portfolio` | Get portfolio | Yes |
| PATCH | `/api/v1/individual/portfolio` | Update portfolio | Yes |
| POST | `/api/v1/individual/portfolio/publish` | Publish portfolio | Yes |
| POST | `/api/v1/individual/portfolio/unpublish` | Unpublish portfolio | Yes |
| POST | `/api/v1/individual/portfolio/projects` | Create project | Yes |
| PATCH | `/api/v1/individual/portfolio/projects/{project_id}` | Update project | Yes |
| DELETE | `/api/v1/individual/portfolio/projects/{project_id}` | Delete project | Yes |

## Public portfolio

No sign-in. Returns included items only and never contact details.

| Method | Path | Purpose | Token |
| --- | --- | --- | --- |
| GET | `/api/v1/public/portfolios/{slug}` | Get public portfolio | No |

## Resume and ATS export

PDF and DOCX up to the configured size limit. ATS export takes `?format=docx` or `?format=pdf`, returns the file and stores nothing. `/resumes/...` paths are older aliases.

| Method | Path | Purpose | Token |
| --- | --- | --- | --- |
| POST | `/api/v1/intelligence/resume/upload` | Upload resume file | Yes |
| GET | `/api/v1/intelligence/resume/` | List uploaded resumes | Yes |
| GET | `/api/v1/intelligence/resume/{resume_id}/ats-draft` | Get ATS draft | Yes |
| POST | `/api/v1/intelligence/resume/ats-export` | Export ATS resume | Yes |
| GET | `/api/v1/intelligence/resume/{resume_id}` | Get uploaded resume | Yes |
| POST | `/api/v1/intelligence/resume/{resume_id}/analyze` | Analyze uploaded resume | Yes |
| GET | `/api/v1/intelligence/resume/{resume_id}/analysis` | Get uploaded resume analysis | Yes |
| POST | `/api/v1/resumes/{resume_id}/analyze` | Analyze resume alias | Yes |
| GET | `/api/v1/resumes/{resume_id}/analysis` | Get resume analysis alias | Yes |

## Career intelligence

Match, gaps and readiness, each with the reasons behind the score.

| Method | Path | Purpose | Token |
| --- | --- | --- | --- |
| GET | `/api/v1/career/recommendations` | Career recommendations | Yes |
| GET | `/api/v1/career/{career_id}/match` | Career match | Yes |
| GET | `/api/v1/career/{career_id}/skill-gaps` | Career skill gaps | Yes |
| GET | `/api/v1/career/{career_id}/readiness` | Career readiness | Yes |
| GET | `/api/v1/career/readiness-history` | Recorded readiness over time | Yes |

## Recommendations

`targetCareer` is optional and defaults to the saved target. `PATCH` saves progress on an item.

| Method | Path | Purpose | Token |
| --- | --- | --- | --- |
| GET | `/api/v1/recommendations/learning` | Learning recommendations | Yes |
| GET | `/api/v1/recommendations/certifications` | Certification recommendations | Yes |
| GET | `/api/v1/recommendations/projects` | Project recommendations | Yes |
| GET | `/api/v1/recommendations/pathway` | Career pathway | Yes |
| GET | `/api/v1/recommendations/next-best-move` | Next best move | Yes |
| PATCH | `/api/v1/recommendations/learning/{recommendation_id}` | Update learning status | Yes |
| PATCH | `/api/v1/recommendations/certifications/{recommendation_id}` | Update certification status | Yes |
| PATCH | `/api/v1/recommendations/projects/{recommendation_id}` | Update project status | Yes |
| PATCH | `/api/v1/recommendations/next-best-move/{recommendation_id}` | Update next best move status | Yes |

## Career Simulator

Runs on a temporary copy of the profile. Only the inputs of a saved scenario are stored.

| Method | Path | Purpose | Token |
| --- | --- | --- | --- |
| GET | `/api/v1/simulator/options` | Simulator options | Yes |
| GET | `/api/v1/simulator/scenarios` | List scenarios | Yes |
| POST | `/api/v1/simulator/scenarios` | Save scenario | Yes |
| DELETE | `/api/v1/simulator/scenarios/{scenario_id}` | Delete scenario | Yes |
| POST | `/api/v1/simulator/run` | Simulate | Yes |

## Market

Reference data unless a live provider is configured. Responses state source, freshness and whether data is simulated.

| Method | Path | Purpose | Token |
| --- | --- | --- | --- |
| GET | `/api/v1/market/roles` | Role demand | Yes |
| GET | `/api/v1/market/skills` | Skill demand | Yes |
| GET | `/api/v1/market/future-skills` | Future skills | Yes |
| GET | `/api/v1/market/forecast/roles` | Role forecast | Yes |
| GET | `/api/v1/market/forecast/skills` | Skill forecast | Yes |
| GET | `/api/v1/market/pulse` | Market pulse | Yes |
| GET | `/api/v1/market/hiring` | Published hiring figures for India | Yes |

## Organisation

Requires an organisation account. Insights are simulated reference data shaped by the organisation profile.

| Method | Path | Purpose | Token |
| --- | --- | --- | --- |
| GET | `/api/v1/organisation/profile` | Get own profile | Yes |
| PATCH | `/api/v1/organisation/profile` | Update own profile | Yes |
| GET | `/api/v1/organisation/command-center` | Command center | Yes |
| GET | `/api/v1/organisation/talent-intelligence` | Talent intelligence | Yes |
| GET | `/api/v1/organisation/role-demand` | Role demand | Yes |
| GET | `/api/v1/organisation/workforce-insights` | Workforce insights | Yes |
| GET | `/api/v1/organisation/future-skills` | Future skills | Yes |
| GET | `/api/v1/organisation/talent-gap-radar` | Talent gap radar | Yes |

### Colleges

For organisations of type Institution. Each account sees only its own setup.

| Method | Path | Purpose | Token |
| --- | --- | --- | --- |
| GET | `/api/v1/organisation/institution` | Programmes, student numbers and career options | Yes |
| PUT | `/api/v1/organisation/institution` | Save programmes and student numbers | Yes |
| GET | `/api/v1/organisation/institution/analytics` | Analysis, optionally by programme and year | Yes |
| GET | `/api/v1/organisation/institution/results/template` | Blank CSV for group results | Yes |
| POST | `/api/v1/organisation/institution/results` | Replace group results from a CSV | Yes |
| DELETE | `/api/v1/organisation/institution/results` | Remove uploaded results | Yes |

## System

Process health only. Does not check the database.

| Method | Path | Purpose | Token |
| --- | --- | --- | --- |
| GET | `/health` | Health check | No |
| GET | `/api/v1/health` | Health check | No |
