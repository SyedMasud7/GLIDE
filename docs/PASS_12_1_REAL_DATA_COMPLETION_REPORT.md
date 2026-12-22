# GLIDE Pass 12.1 — Real Data Completion Report

## Scope

Pass 12.1 audited and tightened the existing provider-based market, forecast,
certification, simulator, and presentation layers. The existing architecture
was retained. No database schema, authentication behavior, frontend design
system, or launcher behavior was changed.

## Market provider status

No external provider was successfully connected in this local run. The local
configuration is intentionally:

```text
MARKET_PROVIDER=reference
ADZUNA_APP_ID=(not configured)
ADZUNA_APP_KEY=(not configured)
```

Therefore GLIDE correctly remains in `REFERENCE / SIMULATION` mode. No vacancy
count, salary, or forecast value is presented as live.

The existing optional adapter is for the [Adzuna Jobs API](https://developer.adzuna.com/).
It uses the documented search endpoint
`https://api.adzuna.com/v1/api/jobs/{country}/search/1` and requires both:

- `ADZUNA_APP_ID`
- `ADZUNA_APP_KEY`

Credentials are supplied only through the local ignored `backend/.env` file.
The adapter sends only role, canonical location, country code, page size, and
the required credentials; it does not send profile, resume, token, or password
data. For the current India profile it queries the canonical regional form
`Bengaluru, Karnataka, India` with country code `IN`; there is no San Francisco
fallback.

Adzuna's [search documentation](https://developer.adzuna.com/docs/search),
[signup page](https://developer.adzuna.com/signup), and
[terms](https://developer.adzuna.com/docs/terms_of_service) are the source of
the adapter requirements. The default terms document 25 hits/minute,
250/day, 1,000/week, and 2,500/month. The terms also distinguish personal
research/trial use from other commercial or academic use, so deployment must
review the current provider terms and obtain any required licence. The adapter
uses a bounded in-process cache (`MARKET_CACHE_TTL_SECONDS`, default six hours)
and fails closed to controlled reference data if credentials, the response, or
the provider request is unavailable.

Each market signal exposes source, source URL, retrieval time, freshness, and a
derived provider status:

- `verified_live`: a successful non-simulated provider observation;
- `mixed`: verified observations are present alongside reference signals;
- `reference_fallback`: controlled GLIDE reference/simulation data;
- `no_data`: no signal is available.

The frontend now uses those statuses explicitly. A missing provider result can
never default to `LIVE / VERIFIED`.

## Forecasting

The current Adzuna adapter provides current search counts only; it does not
provide a validated historical time series for GLIDE's forecast contract. The
forecast service therefore continues to use the controlled reference history
and labels it `REFERENCE ESTIMATE` with method
`linear_trend_reference_fallback`.

The method validates monthly continuity, keeps the latest signal for duplicate
periods, and linearly extrapolates the observed reference index. It does not
invent missing periods, confidence intervals, or forecast accuracy. When a
history is not contiguous or is insufficient, the API returns
`dataQuality=insufficient_data` or `gapped_history`, an empty forecast, and an
explanation rather than fabricated points.

## Certifications

The active catalogue remains conservative and official-source linked:

| Certification | Official provider | Price metadata |
| --- | --- | --- |
| Professional Machine Learning Engineer | [Google Cloud](https://cloud.google.com/learn/certification/machine-learning-engineer) | 200 USD recorded from the official page |
| AWS Certified Machine Learning Engineer - Associate | [Amazon Web Services](https://aws.amazon.com/certification/certified-machine-learning-engineer-associate/) | Not recorded when not unambiguous |
| NVIDIA-Certified Associate: Generative AI LLMs | [NVIDIA](https://www.nvidia.com/en-us/learn/certification/generative-ai-llm-associate/) | 125 USD recorded from the official page |
| Microsoft Certified: Azure AI Cloud Developer Associate | [Microsoft](https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-cloud-developer-associate/) | Not recorded when not unambiguous |

Every record carries provider, official URL, related careers, related skills,
prerequisites where available, price/currency where unambiguous,
`retrieved_at`, and a lifecycle note. Records are intentionally marked
`verified=false` and `source_linked_not_live_verified`; the API tells the user
to confirm current availability, pricing, and exam status at the provider.
This avoids incorrectly presenting a cached catalogue as a current provider
verification.

## Career simulator

The simulator remains a deterministic profile-based scenario comparison. It
compares the authenticated baseline with a scenario containing validated
hypothetical skills, target career, time horizon, and location. It returns:

- baseline and projected readiness;
- readiness change;
- skill-gap reduction;
- career-fit change;
- market-alignment proxy change;
- compensation only when a reliable source record exists.

For Bengaluru/India the response uses INR context (`₹`/`INR`). No reliable
compensation source is currently configured, so the tested response is
`available=false` with `Insufficient compensation data`; it does not invent a
salary estimate. Any future compensation value must remain labelled
`ESTIMATE` and carry source/freshness metadata.

## Presentation and location correctness

Market metadata now shows source, provider status, freshness, and retrieval
time where available. Bengaluru is rendered as `Bengaluru, Karnataka, India`
in the frontend metadata line while the API retains canonical city, region,
and country fields. Floating-point score displays use a shared formatter, so
values such as `29.810000000000002%` render as `29.81%`.

## Validation

Executed against the existing local PostgreSQL-backed development environment:

- `pytest -q`: **51 passed**
- Python application compile check: **passed**
- `pip check`: **passed** (`No broken requirements found`)
- `alembic current`: **b2c7e9f1a4d8 (head)**
- `alembic check`: **passed; no new upgrade operations**
- `GET /health`: **passed** (`status=ok`, GLIDE `0.1.0`)
- frontend `npm run typecheck`: **passed**
- frontend `npm run lint`: **passed**
- frontend `npm run build`: **passed**

The production build retains the existing non-blocking large-chunk warning.
The browser was inspected on the running GLIDE application; the current
profile context is AI/ML Engineer in Bengaluru and the trajectory page now
uses rounded score formatting. Because no Adzuna credentials are configured,
the browser correctly remains reference/simulation and no live-provider claim
was made.

## Remaining configuration

To run a genuine provider test, obtain Adzuna developer credentials, set
`MARKET_PROVIDER=adzuna`, `ADZUNA_APP_ID`, and `ADZUNA_APP_KEY` in the local
ignored `backend/.env`, restart the backend, and verify the returned source,
retrieval time, freshness, and provider status. No credential was added by
this pass, and no database migration is required for these derived metadata
fields.
