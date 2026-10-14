# GLIDE Backend

FastAPI/PostgreSQL backend foundation for GLIDE. The backend currently includes
the initial schema, authentication, individual profile evidence CRUD, safe
PDF/DOCX resume text ingestion, career-agnostic NLP extraction, and deterministic
career matching/readiness/skill-gap analysis, and deterministic personalized
learning, certification, project, pathway, and next-best-move recommendations.
Market forecasting and organisation intelligence remain future work.

## Local setup

```sh
cd backend
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
cp .env.example .env
```

Set `DATABASE_URL` and `SECRET_KEY` in `.env` for the local environment. The
default URL targets PostgreSQL on `localhost:5432` and database `glide`.

## Commands

```sh
uvicorn app.main:app --reload
pytest -q
alembic history
alembic upgrade head
```

`GET /health` and `GET /api/v1/health` report API process health. Auth, profile,
resume, and analysis routes are listed in `docs/API_CONTRACT.md`. `alembic
upgrade head` requires a running PostgreSQL instance; the current database is
at the Pass 6 head revision.
