# GLIDE

GLIDE is an AI-driven career and local business intelligence ecosystem for skill-gap analysis and demand forecasting.

## Stage 1 Status

This repository currently contains architecture and planning documentation only. No complete application, trained model, live data pipeline, or production AI capability has been implemented.

## Repository Map

```text
frontend/  React/Vite client boundary
backend/   FastAPI and PostgreSQL boundary
ml/        model and provider boundary
data/      seed/reference data boundary
scripts/   development and data utilities
docs/      supporting design notes
tests/     cross-service tests
```

See [PROJECT_SPEC.md](PROJECT_SPEC.md) for scope, [ARCHITECTURE.md](ARCHITECTURE.md) for system design, [DEVELOPMENT_PLAN.md](DEVELOPMENT_PLAN.md) for sequencing, and [AGENTS.md](AGENTS.md) for contribution rules.

## Planned Stack

The frontend will use React, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router, TanStack Query, React Hook Form, Zod, Recharts, Lucide, and Framer Motion. The backend will use Python, FastAPI, Pydantic, SQLAlchemy, Alembic, Uvicorn, and PostgreSQL. ML/NLP and forecasting dependencies will be introduced only when their evaluation and provider contracts are defined.

## Development

There are no runnable commands yet because the packages have not been scaffolded. Follow the five-day plan before adding feature work. Once initialized, every package must document its install, dev, test, lint, format, migration, and seed commands here.

## Safety and Data

Do not commit secrets or real student/resume data. Seed data must be synthetic and clearly labeled. Any future career insight must distinguish evidence, estimates, model output, and demo output.
