# GLIDE Backend

The FastAPI service behind GLIDE: accounts, profiles, resume reading and ATS
export, career scoring, recommendations, market and organisation views, the
simulator and portfolio publishing.

See [Architecture](../docs/ARCHITECTURE.md) for the design and the
[API documentation](../docs/API_DOCUMENTATION.md) for every endpoint.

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

`GET /health` and `GET /api/v1/health` report API process health, not database
health. `alembic upgrade head` needs a running PostgreSQL server. Tests use a
separate database; see the [testing guide](../docs/TESTING_GUIDE.md).
