# GLIDE Architecture

## Monorepo Layout

```text
frontend/                 React + TypeScript + Vite application
backend/                  FastAPI service and database integration
ml/                       extraction, scoring, recommendation, forecasting boundaries
data/                     versioned seed/reference data; no secrets or raw PII
scripts/                  setup, seed, migration, and validation utilities
docs/                     deeper design notes and API examples
tests/                    cross-service and contract tests
```

Each runtime owns its dependencies. `frontend` uses Tailwind, shadcn/ui, Lucide, Framer Motion, Recharts, React Router, React Hook Form, Zod, and TanStack Query. `backend` uses FastAPI, Pydantic, SQLAlchemy, Alembic, and Uvicorn. PostgreSQL is the target database.

## Frontend

Routes: `/`, `/dashboard`, `/profile`, `/resume`, `/readiness`, `/skills`, `/demand`, `/recommendations`, and `/settings`. Use an authenticated app shell with responsive sidebar and a public landing/error boundary. Organize `src/pages`, `src/layouts`, `src/components/ui`, `src/components/features`, `src/lib/api`, `src/hooks`, `src/forms`, and `src/types`.

TanStack Query owns server state and cache invalidation; local UI state stays in components or small feature stores. Use a typed API client, Zod boundary validation, query-specific loading/error/empty states, skeletons, and toast feedback. Recharts gets normalized view models rather than raw API payloads. Theme tokens live in CSS variables with light/dark modes. Motion is limited to navigation, state transitions, and meaningful feedback.

## Backend

Version endpoints under `/api/v1`. Keep thin routers in `backend/app/api/routers`, Pydantic request/response schemas in `schemas`, SQLAlchemy models in `models`, database access in `repositories`, business logic in `services`, configuration in `core`, and integrations in `integrations`. Authentication is a boundary around user-scoped services; it can begin as a stub in demo mode. Resume parsing is an isolated file-processing service. ML calls go through provider interfaces so seeded, local, and future hosted implementations are interchangeable.

## Database Model

Use UUID primary keys, UTC timestamps, and explicit provenance fields. Core relationships are: `users` own `student_profiles` and `resumes`; resumes produce `extracted_skills`; `skills` connect to `career_roles` through `role_skills`; profiles receive `career_predictions`, `readiness_scores`, `skill_gaps`, and `recommendations`; `businesses` belong to `locations` and emit time-bucketed `demand_data`; `forecasts` project demand series; `courses`, `certifications`, and `projects` are recommendation targets. Keep reference entities (`skills`, roles, locations, offerings) distinct from user evidence and generated assessments. Store model/provider version and confidence on generated records.

## Initial API Contract

All endpoints are under `/api/v1`, return `{ data, meta }` on success and `{ error: { code, message, details? }, request_id }` on failure.

| Area | Endpoint | Purpose |
| --- | --- | --- |
| System | `GET /health` | Service and dependency status |
| Profile | `GET/PATCH /me/profile` | Read or update student profile |
| Resume | `POST /resumes`, `GET /resumes/{id}` | Upload metadata and processing status |
| Skills | `GET /me/skills` | Evidence-backed extracted skills |
| Career | `GET /me/predictions`, `GET /roles` | Predictions and role catalog |
| Readiness | `GET /me/readiness`, `GET /me/gaps` | Score and prioritized gaps |
| Demand | `GET /demand`, `GET /forecasts` | Filtered local demand and projections |
| Recommendations | `GET /me/recommendations` | Courses, certifications, or projects |

Upload endpoints validate MIME type, size, ownership, and processing state; they never expose raw files by default.

## ML and Data Providers

Provider interfaces cover skill extraction, career prediction, readiness scoring, gaps, recommendations, demand aggregation, forecasting, and explanations. `Demo*Provider` implementations return clearly labeled seeded results. Future providers may use spaCy/NLTK, scikit-learn/XGBoost, sentence-transformers, SHAP, and statsmodels/ARIMA, but no model is assumed trained yet.

## API and Operations

Return consistent envelopes with `data`, optional `meta`, and structured `error`. Add request IDs, health checks, structured logs, CORS configuration, and file-size/type validation. Secrets come only from environment variables; commit `.env.example`, never real `.env` files.

## Testing Strategy

Use backend unit tests for services and provider behavior, API contract tests for schemas/status codes, repository integration tests against disposable PostgreSQL, and frontend unit/component tests for states and accessibility. Add one end-to-end seeded-data smoke path after the vertical slice exists. Test deterministic demo providers exactly like future providers; do not use coverage as a substitute for meaningful cases. CI should run formatting, linting, type checks, unit tests, migrations, and contract tests.

## Git and Project Hygiene

Keep commits small and imperative, review schema changes with migrations, and exclude `.env*` (except `.env.example`), uploads, caches, model binaries, and build output. Synthetic seed data belongs in version control; raw personal data does not. Record architecture changes in `DECISIONS.md` and progress truthfully in `PROGRESS.md`.
