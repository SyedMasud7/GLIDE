# GLIDE Development Plan

This roadmap reflects the current repository state. It is intentionally
separate from the API contract and backend architecture documentation.

## Completed

### Frontend

- [x] Frontend implementation
- [x] Career-agnostic frontend readiness
- [x] API contract
- [x] Final frontend integration-readiness audit
- [x] Pass 11 — frontend API integration

### Backend

- [x] Pass 1 — backend foundation
- [x] Pass 2 — database schema and Alembic
- [x] Pass 3 — authentication and account isolation
- [x] Pass 4 — profile and resume ingestion
- [x] Pass 5 — NLP and skill extraction
- [x] Pass 6 — career matching, readiness, and skill gaps
- [x] Pass 7 — personalized recommendations
- [x] Pass 8 — market intelligence foundation
- [x] Pass 9 — demand forecasting engine
- [x] Pass 10 — organisation intelligence engine
- [x] Environment and dependency verification
- [x] Pass 12 — real-world intelligence foundation and source-aware fallback
- [x] Pass 13 — backend, unit and browser tests (load testing not done)
- [x] Pass 15 — local macOS launcher

## Current state

- Frontend: complete and visually frozen.
- PostgreSQL: local development database operational.
- Backend foundation: complete.
- Authentication: complete.
- Resume ingestion: complete.
- NLP extraction: complete.
- Career matching, readiness, and skill-gap engine: complete.
- ATS resume export, portfolio publishing, browser tests and project
  documentation: complete (December 2026).
- Next: Pass 14 deployment. Requirements are in the
  [setup guide](SETUP_GUIDE.md#deployment-checklist).

## Stages

### Pass 7 — Personalized Recommendations (Complete)

Learning roadmaps, certifications, portfolio/projects, career pathways, and
the Next Best Move.

### Pass 8 — Market Intelligence (Complete)

Location-aware reference/simulation signals, role demand, skill demand, and
future-skill signals. Live market providers remain future work; forecasting is
completed in Pass 9.

### Pass 9 — Demand Forecasting (Complete)

Transparent location/domain-aware role and skill demand estimates over
controlled monthly reference history. Forecasts expose method, data quality,
source/simulation metadata, and explicit uncertainty limitations; they are not
guaranteed predictions.

### Pass 10 — Organisation Intelligence (Complete)

Organisation command center, talent intelligence, role and skill demand,
workforce insights, future skill signals, and talent gap radar. Current
outputs are privacy-safe anonymized reference/simulation intelligence because
the schema does not yet contain an employee/workforce table.

### Pass 11 — Frontend API Integration (Complete)

Replace demo services with real backend APIs while preserving the current UI;
add loading, error, and empty states plus auth/session integration.

### Higher-Education Support (Complete)

College programmes, year groups, analysis by programme and year, and upload of
group results. Goals moved into the account, free courses added, and the career
catalogue extended with engineering careers.

### Security and Production Hardening (Partly complete)

Done: production settings checks, CORS, upload validation, and an npm
dependency audit. Remaining: persistent resume
storage, a Python dependency audit, monitoring, and a schedule for
`scripts/backup_database.py`.

### Pass 12 — Real-World Intelligence (Complete)

Provider adapters, source/freshness metadata, canonical location handling,
controlled-history forecast coverage for AI careers, official-source
certification records, deterministic backend-backed simulation, and explicit
reference/verified labelling are documented in
`docs/PASS_12_REAL_WORLD_INTELLIGENCE_REPORT.md`.

### Pass 13 — Testing and Performance (Testing complete)

Unit, integration, and end-to-end coverage are described in the
[testing guide](TESTING_GUIDE.md). Load and performance testing remain.

### Pass 14 — Free Deployment

Target free-tier frontend hosting, backend hosting, and free/free-tier
PostgreSQL with environment configuration, HTTPS, and a public URL. The
architecture must not depend on the user's Mac being online.

Free deployment is the target, not a promise of unlimited or permanently free
availability. Free-tier quotas, cold starts, and other limits must be
respected, and the system should degrade gracefully when external limits are
reached.

### Pass 15 — One-Click Local Launcher (Complete)

`scripts/launch_glide.sh` and `scripts/stop_glide.sh` start and stop the local
services on macOS.

### Pass 16 — Final Public Release

Production configuration, final security review, smoke tests, documentation,
and public accessibility.
