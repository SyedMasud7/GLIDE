# GLIDE Pass 12 — Real-World Intelligence Report

Status: implemented and validated locally against PostgreSQL. Pass 13 has not
started.

## Scope and truth labels

Pass 12 keeps the existing UI layout and authentication boundaries. Market and
certification outputs now carry provider/source/freshness metadata, and the
frontend distinguishes `REFERENCE / SIMULATION` from `LIVE / VERIFIED`.
No salary, job-opening count, forecast confidence, or certification status is
fabricated.

The default local environment remains `MARKET_PROVIDER=reference`. This means
the local market cards intentionally remain reference/simulation output unless
an operator explicitly configures an external provider. The optional Adzuna
adapter is in `backend/app/services/market/providers.py`; it sends only role,
canonical city, country code, and page size, caches results in process for the
configured TTL, and falls back gracefully when credentials or the provider are
unavailable.

## Implemented changes

- Added market provenance columns for source URL, external ID, retrieval time,
  freshness, employment type, and raw opening count.
- Added canonical city normalization and coordinates for the existing location
  catalog. `Bangalore`, `Bengaluru`, and `Bengaluru, Karnataka` resolve to
  `Bengaluru`; unknown cities remain no-data rather than being substituted.
- Added deterministic AI/ML reference history for the eight AI career records
  so the existing forecast validator has contiguous monthly history. It is
  deliberately labelled reference/simulation and has no statistical
  confidence interval.
- Added an opt-in Adzuna provider adapter with bounded in-process caching and
  no sensitive profile data sent externally.
- Added official-source certification records for Google Cloud, AWS, NVIDIA,
  and Microsoft. Official links are supplied with provider notes and explicit
  `verified=false`/`source_linked_not_live_verified` until a current provider
  check is recorded. Prices are included only for records with an explicit
  source price; otherwise price/currency are null.
- Preserved the pre-existing GLIDE certification catalog only as a labelled
  `reference_catalog` fallback for careers without a configured official
  provider record.
- Added authenticated `POST /api/v1/simulator/run`. It uses the existing
  readiness, matching, and skill-gap engines against an in-memory scenario,
  never persists hypothetical skills, and returns deterministic baseline vs
  scenario metrics. India is represented as INR/₹ context; compensation is
  explicitly unavailable unless sourced data is added later.
- Hardened the existing browser session persistence boundary with a
  per-portal local/session-storage fallback while retaining the server-side
  `/api/v1/auth/{context}/session` validation. Invalid tokens still clear and
  redirect; no alternate authentication mechanism was introduced.

## Official source links

- [Google Cloud Professional Machine Learning Engineer](https://cloud.google.com/learn/certification/machine-learning-engineer)
- [AWS Certified Machine Learning Engineer — Associate](https://aws.amazon.com/certification/certified-machine-learning-engineer-associate/)
- [NVIDIA-Certified Associate: Generative AI LLMs](https://www.nvidia.com/en-us/learn/certification/generative-ai-llm-associate/)
- [Microsoft Azure AI Cloud Developer Associate](https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-cloud-developer-associate/)
- [Adzuna developer documentation](https://developer.adzuna.com/)

These links are provider sources, not a claim that GLIDE independently
verified current availability during this local run.

## Migration and validation

Migration `b2c7e9f1a4d8_add_pass12_market_metadata_and_ai_history.py` was
applied to the existing local `glide` PostgreSQL database without dropping or
resetting data. It adds metadata columns and reference history only.

The following checks were run during this pass:

- Backend import/compile: passed.
- Full backend `pytest -q`: 51 passed against the local PostgreSQL database.
- New Pass 12 PostgreSQL tests: 4 passed.
- Previously failing regression tests: 2 passed after preserving the explicit
  reference certification fallback.
- Frontend `npm run typecheck`: passed.
- `alembic upgrade head`: passed and applied the Pass 12 revision.
- `alembic current`: `b2c7e9f1a4d8 (head)`.
- `alembic check`: passed with no new upgrade operations.
- Frontend `npm run lint`: passed.
- Frontend `npm run build`: passed; Vite emitted only the existing large-chunk
  warning.
- Backend `/health`: returned `{"status":"ok","service":"GLIDE"...}`.
- Browser verification: market pulse and forecast returned Bengaluru
  reference data for AI/ML Engineer; simulator returned deterministic
  baseline/scenario output with INR/₹ and no compensation amount;
  certification cards linked to official NVIDIA and Google Cloud sources;
  refresh after a fresh local login remained on `/dashboard`.
- The temporary local browser-test account was removed after verification.

The existing one-click launcher was inspected and reused unchanged. Its report
log confirmed PostgreSQL/glide reuse, backend port 8000 reuse, frontend port
5173 reuse, readiness checks, and browser opening. No launcher source was
modified.

## Known limitations

- The local default is not live market data. An operator must configure a
  legally permitted provider and credentials to obtain verified observations.
- Forecasts use controlled contiguous reference history for the current local
  fallback. They are not a labour-market prediction and expose no fabricated
  confidence interval.
- Certification records are official-source linked but intentionally not
  independently verified in this run; users are directed to the provider page
  before purchase.
- No reliable location-specific compensation source is configured, so the
  simulator does not output salary amounts.
- The browser build still reports a non-blocking Vite large-chunk warning; no
  Pass 12 functionality depends on code splitting.
