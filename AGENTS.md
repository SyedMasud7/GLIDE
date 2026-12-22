# GLIDE Project Instructions

This file is the authoritative, persistent engineering guidance for GLIDE.
Read it before starting project work, then read the relevant documentation for
the requested scope.

## Project

GLIDE is an AI-driven career and local business intelligence platform. It
supports users from any academic subject, professional field, career domain,
or career-switching background.

## Current stack

- Frontend: React, TypeScript, Vite, and the existing UI/design system.
- Backend: Python, FastAPI, SQLAlchemy 2.x, Alembic, PostgreSQL, and
  Pydantic/pydantic-settings.
- NLP/ML: spaCy and the current lightweight NLP pipeline, plus deterministic
  career-intelligence services. Add heavier ML/LLM dependencies only when
  genuinely justified by a later task.

## Architecture rules

- Individual and Organisation are separate authenticated account contexts.
- Authorization is server-side; never use frontend state, localStorage, or
  browser history as an authorization boundary.
- Enforce ownership on every account-scoped resource and prevent IDOR access.
- Keep the career taxonomy database-driven and career-agnostic.
- Never treat AI/ML or Software Engineering as a universal default.
- Education is a signal, not an absolute career restriction.
- Career recommendations must be explainable.
- Readiness scores are profile-based estimates, not employment guarantees.
- Preserve [docs/API_CONTRACT.md](docs/API_CONTRACT.md) as the
  frontend/backend contract.

## Frontend rules

- The current visual design is frozen unless a genuine bug or explicit visual
  task is requested.
- Do not redesign existing pages during backend work.
- Keep homepage and dashboard visual environments unchanged.
- Do not introduce unnecessary dependencies or broad refactors.
- Integrate the frontend with backend APIs only when explicitly requested.

## Backend rules

- Use the real PostgreSQL database for integration work; do not silently fall
  back to SQLite.
- Use Alembic for schema changes.
- Never fabricate test or migration success.
- Do not expose secrets, password hashes, or internal stack traces.
- Validate uploaded files and enforce ownership.
- Keep routers, schemas, services, models, and database dependencies within
  their existing module boundaries.

## Security

- Treat all external input as untrusted.
- Preserve authentication and authorization boundaries.
- Keep Individual and Organisation data isolated.
- Preserve the established secure password hashing and token validation.
- Never place secrets in source code or commit `.env` files.
- Keep production hardening in mind for every later deployment change.

## Free-first requirement

- Prefer free, local, and open-source technologies.
- Do not introduce paid APIs or services without explicit justification.
- Target a practical free-tier deployment where possible, while respecting
  quotas, cold starts, and service limits.
- Avoid vendor lock-in when a simple portable implementation is sufficient.

## Coding style

- Prefer simple, maintainable architecture and narrow changes.
- Reuse existing services, types, and models.
- Avoid duplicate logic and speculative abstractions.
- Do not rewrite working code for style alone.
- Use `snake_case` for Python functions/modules, `camelCase` for TypeScript
  functions and variables, and `PascalCase` for React components/classes.

## Validation

Backend validation includes:

- `pytest -q`
- Alembic `current`, `check`, and relevant migration validation
- Python import and compile checks

Frontend validation includes:

- `npm run typecheck`
- `npm run lint`
- `npm run build`

Run the checks relevant to the files changed. Do not skip failing tests.

## Environment

- Local backend development uses PostgreSQL on `localhost:5432`.
- The current local database is named `glide`.
- Backend configuration is loaded from `.env`; use `.env.example` as the
  tracked template.
- Never commit `.env`, credentials, tokens, or other secrets.

## Workflow

1. Read this file and the relevant docs before implementing.
2. Inspect the current architecture and reuse equivalent files/folders.
3. Implement only the requested scope.
4. Preserve existing behavior unless the task explicitly changes it.
5. Validate the result and report files changed, tests, migrations, and
   remaining issues.
6. Stop when the requested task is complete.

The current stage and future sequencing are maintained in
[docs/DEVELOPMENT_PLAN.md](docs/DEVELOPMENT_PLAN.md). Do not duplicate the
full API contract or backend architecture in this file.
