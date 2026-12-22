# Setup guide

## Requirements

- Python 3.13
- Node.js 24 with npm
- PostgreSQL (developed with version 18)
- Google Chrome, only for browser tests

## 1. Database

```sh
createdb glide
```

## 2. Backend

```sh
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Generate a secret and put it in `backend/.env` as `SECRET_KEY`:

```sh
python3 -c "import secrets; print(secrets.token_urlsafe(48))"
```

Set `DATABASE_URL` to match your PostgreSQL user, then create the tables and
start the API:

```sh
alembic upgrade head
uvicorn app.main:app --reload
```

Check it at <http://localhost:8000/health>.

## 3. Frontend

```sh
cd frontend
npm ci
cp .env.example .env
npm run dev
```

Open <http://localhost:5173> and create an account.

## Start and stop on macOS

`scripts/launch_glide.sh` starts the API and the website and opens the browser.
`scripts/stop_glide.sh` stops only what the launcher started. A database or
server that was already running is left alone.

| Variable | Purpose |
| --- | --- |
| `GLIDE_PYTHON` | Python program to use |
| `GLIDE_BACKEND_PORT`, `GLIDE_FRONTEND_PORT` | Different ports |
| `GLIDE_LOG_DIR` | Different log folder |
| `GLIDE_QUIET=1` | Do not open a browser or show dialogs |

## Configuration

Backend settings live in `backend/.env`:

| Setting | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection |
| `SECRET_KEY` | Signs session tokens; keep it private |
| `ENVIRONMENT` | `development`, `test`, `staging` or `production` |
| `FRONTEND_URL` | Website addresses allowed to call the API, separated by commas |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Session length |
| `RESUME_STORAGE_DIR`, `RESUME_MAX_SIZE_BYTES` | Upload folder and size limit |
| `MARKET_PROVIDER`, `ADZUNA_APP_ID`, `ADZUNA_APP_KEY` | Optional live job data |

Frontend settings live in `frontend/.env`. They are built into the website, so
never put secrets there.

| Setting | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Address of the API |
| `VITE_PUBLIC_SITE_URL` | Public website address, used in portfolio links |

## Deployment checklist

GLIDE has not been deployed yet. Before the first deployment:

1. Set `ENVIRONMENT=production`. The API then refuses to start with a weak
   `SECRET_KEY`, the default database address or a local `FRONTEND_URL`.
2. Run `alembic upgrade head` against the new database.
3. Start the API without `--reload`:
   `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
4. Point `RESUME_STORAGE_DIR` at a persistent, private disk. Many free hosts
   erase local files on restart; those need an object-storage adapter.
5. Build the website with both `VITE_` settings: `npm run build`, then host
   `frontend/dist`.
6. Send unknown website paths to `index.html`, otherwise refreshing a page such
   as `/dashboard` or a portfolio link returns 404.
7. Serve everything over HTTPS.
8. Use `/health` for uptime checks. It reports the API process only, not the
   database.
9. Sign-in and sign-up are limited by GLIDE. Limit other requests at the host or proxy.
10. Schedule `python scripts/backup_database.py` and test a restore.

## Common problems

| Problem | Fix |
| --- | --- |
| `relation ... does not exist` or `column ... does not exist` | Run `alembic upgrade head` |
| Website cannot reach the API | Check `VITE_API_BASE_URL` and that the website address is in `FRONTEND_URL` |
| Resume has no text | It is probably a scanned image; GLIDE does not run OCR |
