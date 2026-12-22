# Development Plan

## Stage 1 — Architecture (current)

Document product scope, monorepo boundaries, domain entities, API contracts, provider interfaces, testing strategy, and seeded-data rules. Create no application features.

## Five-Day Vertical Slice

1. **Day 1 — Foundation:** initialize frontend/backend packages, environment loading, database connection, API client, lint/format/test tooling, and health endpoints.
2. **Day 2 — Profile and resume boundary:** add user/profile schemas, upload validation, storage abstraction, and a demo resume parser that returns labeled sample output.
3. **Day 3 — Readiness workflow:** implement skills, roles, readiness, gaps, and recommendation schemas/services backed by seed data; expose typed endpoints.
4. **Day 4 — Demand and dashboard:** add business/location/demand/forecast reads and build the first responsive dashboard with loading, empty, error, and demo-state messaging.
5. **Day 5 — Integration and hardening:** run migrations and seeds, add contract/integration tests, verify responsive/accessibility behavior, document setup, and record known limitations.

## Later Stages

Stage 2 adds the first complete UI shell and vertical-slice APIs. Stage 3 replaces selected demo providers with deterministic NLP and scoring pipelines. Stage 4 adds demand ingestion and forecasting evaluation. Stage 5 hardens authentication, privacy, observability, deployment, and model governance.

## Exit Criteria

Each stage must have reproducible setup, passing automated checks, documented limitations, and no future work represented as completed functionality.
