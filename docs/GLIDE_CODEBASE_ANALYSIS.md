# GLIDE Codebase Analysis

**Purpose:** presentation and viva reference for the current partial implementation.

**Audit basis:** source code, package manifests, Alembic revisions, registered
OpenAPI routes, tests, and the repository documentation were inspected after
Pass 11. Source behavior is authoritative when it differs from older planning
documents.

**Scope:** documentation only. No application source, frontend behavior,
database schema, migration, dependency, authentication behavior, NLP behavior,
API behavior, or configuration was changed to create this report.

## 1. Project overview

### GLIDE in simple language

GLIDE is a career-intelligence platform for people who want to understand what
they can do today, which skills they need for a target career, and what actions
could improve their readiness. A user can create an account, maintain profile
evidence, upload a PDF or DOCX resume, inspect extracted skills, compare the
profile with a career taxonomy, receive deterministic learning/certification/
project suggestions, and view clearly labelled market reference signals.

GLIDE also has an organisation portal. It presents organisation-contextualised
role demand, capability coverage, future-skill signals, workforce indicators,
and a talent-gap radar. The current organisation layer is an anonymised,
deterministic reference/simulation layer; it is not connected to a real
employee directory or verified workforce dataset.

The repository does not define an official expansion of the acronym “GLIDE”.
The source and README use **GLIDE** as the product name, described as an
“AI-driven career and local business intelligence ecosystem/platform.”

### Problem statement

Career evidence is usually spread across resumes, education, work history,
skills, interests, and projects. It is difficult to turn that evidence into a
transparent plan. GLIDE addresses this by creating a profile-centred path from
evidence to skill requirements, readiness, gaps, actions, and contextual demand
signals.

### Proposed solution

GLIDE combines:

- a React/Vite individual and organisation interface;
- a versioned FastAPI REST API;
- PostgreSQL-backed account, profile, career, resume, recommendation, market,
  and organisation data;
- safe PDF/DOCX text extraction;
- spaCy tokenisation and phrase matching against a controlled cross-domain
  skill taxonomy;
- deterministic, explainable scoring and recommendation algorithms; and
- explicit provenance labels so reference data is not presented as live truth.

### Target users and portals

| User | Portal | Current value |
| --- | --- | --- |
| Students, graduates, and individual job seekers | Individual portal | Profile evidence, resume intelligence, career match, readiness, skill gaps, recommendations, market signals |
| Employers, institutions, and organisations | Organisation portal | Organisation-contextualised capability and role-demand indicators, future-skill signals, and talent-gap views |
| Educators/career staff | Not a separate account role yet | The data model and organisation/reference layers leave room for later aggregated use |

### Major features and status

| Feature | Current status |
| --- | --- |
| Individual/organisation registration and login | Implemented with PostgreSQL, Argon2, JWT, token versioning |
| Profile CRUD and account isolation | Implemented for individual evidence and organisation profile |
| PDF/DOCX upload and extraction | Implemented synchronously with local storage |
| Resume NLP | Implemented as taxonomy/rule-based extraction using spaCy blank English pipeline |
| Career matching, readiness, and skill gaps | Implemented as deterministic scoring |
| Learning/certification/project/next-best-move recommendations | Implemented with controlled reference catalogs and persisted statuses |
| Market demand and future-skill signals | Implemented as PostgreSQL reference/simulation data |
| Demand forecasting | Implemented as transparent linear-trend reference fallback, not ARIMA |
| Organisation intelligence | Implemented as anonymised deterministic reference/simulation views |
| Frontend API integration | Implemented in Pass 11 for the main authenticated flows |
| LLM, transformer, advanced ML, live labour-market ingestion | Not implemented |
| Production deployment, rate limiting, monitoring, object storage | Not implemented as production infrastructure |

## 2. Complete technology stack

The following table distinguishes declared dependencies from actual source use.
Backend version ranges come from `backend/requirements.txt`; installed versions
observed during the audit are included where useful.

| Technology | What it is | Why GLIDE uses it | Where it is used | Current status |
| --- | --- | --- | --- | --- |
| React 19 | Component-based browser UI library | Builds both portals from reusable components | `frontend/src`, `App.tsx`, pages/layouts | Implemented |
| TypeScript | Typed JavaScript | Catches UI/API shape mistakes at build time | `.tsx` and `.ts` source | Implemented |
| Vite 8 | Frontend dev server/bundler | Fast local development and production build | `frontend/vite.config.ts`, scripts | Implemented |
| Tailwind CSS 4 | Utility CSS framework | Fast, consistent styling and design tokens | `frontend/src/index.css`, class names | Implemented |
| `@tailwindcss/vite` | Tailwind Vite plugin | Integrates Tailwind 4 with Vite | `vite.config.ts` | Implemented |
| Lucide React | SVG icon component library | Consistent interface icons | layouts and pages | Implemented |
| Framer Motion | React animation library | Page transitions and interaction motion | pages, layouts, effects, `Reveal` | Implemented |
| Recharts | React chart library | Renders readiness, market, forecast, and organisation charts | individual/org pages | Implemented |
| React Router DOM 7 | Browser routing | Separates public, individual, and organisation routes | `frontend/src/App.tsx` | Implemented |
| React Hook Form | Form state library | Intended form helper | package manifest only | Declared, not imported by current source |
| Zod | Runtime schema validation library | Intended client-side contract validation | package manifest only | Declared, not imported by current source |
| TanStack React Query | Server-state/cache library | Provider is ready for query caching | `App.tsx` creates `QueryClient` | Provider mounted; no `useQuery`/`useMutation` calls found |
| MapLibre GL | Open map renderer | Displays the market map without a proprietary map provider | `MarketIntelligence.tsx`, `react-map-gl/maplibre` | Implemented in frontend; current map view is UI-oriented |
| `components.json` / shadcn conventions | Component generator configuration | Records intended aliases/style conventions | `frontend/components.json`, `lib/utils.ts` | Configuration exists; no shadcn package/generated primitive set was found |
| Python 3.13 runtime observed | Backend language/runtime | Mature web, data, and parsing ecosystem | `backend/app` | Implemented |
| FastAPI | Python ASGI web framework | Typed HTTP routes, dependency injection, OpenAPI | `backend/app/main.py`, routers | Implemented |
| Uvicorn | ASGI server | Runs FastAPI locally/deployed | requirements and run commands | Implemented dependency; deployment command is not committed as infrastructure |
| Pydantic v2 | Typed validation/serialization | Validates API inputs and shapes responses | `backend/app/schemas` | Implemented |
| pydantic-settings | Environment-backed settings | Keeps database, CORS, JWT, and storage configuration out of source | `app/core/config.py` | Implemented |
| SQLAlchemy 2.x | Python ORM/SQL toolkit | Maps relational domain entities and manages sessions | `app/models`, `app/db` | Implemented |
| psycopg 3 | PostgreSQL driver | Connects SQLAlchemy/Alembic to PostgreSQL | `postgresql+psycopg://` URL | Implemented |
| PostgreSQL | Relational database | System of record for accounts, profile evidence, reference data, and recommendations | local `glide` database | Implemented locally |
| Alembic | SQLAlchemy migration tool | Reproducible schema history | `backend/migrations`, `alembic.ini` | Implemented; current head is `f29a6c7d8e90` in the established local runtime |
| Argon2 via `argon2-cffi` | Password hashing algorithm/library | Protects stored passwords with a modern password hash | `app/core/security.py` | Implemented |
| PyJWT | JWT encode/decode library | Issues short-lived bearer tokens | `app/core/security.py` | Implemented |
| `python-multipart` | Multipart parser | Enables FastAPI `UploadFile` resume uploads | resume router | Implemented |
| pypdf | PDF text extraction | Extracts text from supported PDF resumes | `services/resume/parser.py` | Implemented |
| python-docx | DOCX extraction | Reads paragraphs and tables from DOCX resumes | `services/resume/parser.py` | Implemented |
| spaCy 3.8 | NLP toolkit | Tokenisation and `PhraseMatcher` around a controlled taxonomy | `services/nlp` | Implemented; uses `spacy.blank("en")` |
| pytest | Python test runner | Runs backend unit/API/integration tests | `backend/tests` | Implemented |
| httpx / Starlette TestClient | HTTP test support | Exercises FastAPI endpoints | tests and requirements | Implemented |
| `hashlib` SHA-256 | Standard-library digest | Deduplicates identical resume content per profile | `resume/storage.py`, `resume/service.py` | Implemented |
| `zipfile`, `tempfile`, `shutil`, `pathlib` | Standard-library file safety tools | Validates DOCX containers and atomically manages local uploads | resume storage | Implemented |

### Declared but deferred technologies

The repository explicitly keeps heavier intelligence dependencies out of the
current backend. No `scikit-learn`, `numpy`, `pandas`, `NLTK`, `transformers`,
`statsmodels`, ARIMA package, vector database, Redis, LLM SDK, or external
labour-market provider is used by the current implementation.

## 3. Why the major technologies were chosen

### React, TypeScript, and Vite

React is a library for composing an interface from components. GLIDE has many
related screens—dashboard, resume, readiness, skills, market, recommendations,
and two portal layouts—so component composition is a good fit. TypeScript adds
static checks to frontend code and API-client helpers. Vite supplies a quick
development server and a production bundler for the existing frontend.

### Tailwind CSS, Lucide, Framer Motion, and Recharts

Tailwind provides utility classes and CSS variables for the existing visual
system. Lucide supplies consistent icons. Framer Motion handles the deliberate
motion used in the interface. Recharts turns normalized API/reference values
into visual charts. These libraries affect presentation; they do not implement
career intelligence.

### React Router

React Router maps URLs to pages and lets GLIDE place authentication gates around
individual and organisation areas. `RequireAuth`, `RequireOnboarding`, and
`RequireOrgOnboarding` are the current route-boundary components.

### FastAPI and Uvicorn

FastAPI is a Python web framework with typed request validation, dependency
injection, and generated OpenAPI. GLIDE uses it to keep routers thin and call
typed service functions. Uvicorn is the ASGI process that serves the FastAPI
application.

### PostgreSQL, SQLAlchemy, and Alembic

PostgreSQL stores relational records and enforces constraints. SQLAlchemy maps
Python model classes to tables and provides the session/unit-of-work boundary.
Alembic stores ordered schema changes so another environment can reproduce the
database without calling `Base.metadata.create_all()` in application startup.

### Pydantic and pydantic-settings

Pydantic validates incoming JSON and serializes response models. The API uses
camel-case aliases in several schemas for frontend compatibility. Settings are
loaded from environment variables and `.env` using `BaseSettings`; secrets are
not returned through settings representations.

### Argon2 and JWT

Argon2 is a password-hashing algorithm designed to make offline guessing
expensive. JWT is a signed, time-limited bearer-token format. GLIDE uses Argon2
for stored password hashes and JWT claims for account identity, account type,
token version, issue time, and expiry.

### spaCy and lightweight NLP

spaCy supplies robust tokenisation and phrase matching without requiring a large
downloaded language model. GLIDE deliberately uses `spacy.blank("en")` and a
controlled taxonomy, which keeps the foundation reproducible and free-first.
The current pipeline is explainable extraction, not a trained semantic model.

## 4. Complete system architecture

```text
                           User
                            │
                            ▼
                 React + TypeScript + Vite frontend
                 ┌──────────────┴──────────────┐
                 │ Individual portal            │ Organisation portal
                 └──────────────┬──────────────┘
                                │
                                ▼
                    frontend/src/lib/api/client.ts
                    base URL + JSON/FormData + Bearer JWT
                                │ HTTP/CORS
                                ▼
                     FastAPI application (GLIDE)
                     /health and /api/v1 routers
                                │
                    auth + account-type dependencies
                    Pydantic validation/serialization
                                │
                                ▼
                 domain service layer / deterministic engines
       ┌─────────┬─────────┬────────┬──────────┬──────────┬─────────┐
       │ auth    │ profile │ resume │ NLP      │ career   │ reco    │
       │         │         │        │          │ readiness│         │
       │         │         │        │          │ gaps     │         │
       └─────────┴─────────┴────────┴──────────┴──────────┴─────────┘
                    ┌──────────────┴──────────────┐
                    │ market + forecasting        │ organisation │
                    └──────────────┬──────────────┘
                                   ▼
                     SQLAlchemy sessions/models
                                   │
                                   ▼
                            PostgreSQL
                                   │
                    generated local resume files
                    PDF/DOCX parser and NLP analysis
```

Layer boundaries are intentional:

- **Frontend:** collects input, renders state, and calls the API. It should not
  reproduce security or business scoring.
- **API client:** centralizes base URL, request encoding, bearer tokens, and
  HTTP error conversion.
- **FastAPI routers:** select dependencies, validate request models, call
  services, and map service results to response schemas.
- **Dependencies:** open/close database sessions and authenticate the account
  context.
- **Services:** contain orchestration, extraction, scoring, provider contracts,
  and persistence decisions.
- **Models:** define PostgreSQL-backed entities and relationships.
- **PostgreSQL:** is the system of record. Resume bytes are stored under a
  configured local storage root rather than in a database blob column.

## 5. Complete directory structure

```text
GLIDE/
├── frontend/
│   ├── src/
│   │   ├── App.tsx                 # Browser routes and route gates
│   │   ├── main.tsx                # React entry point
│   │   ├── pages/                  # Individual pages and org/ pages
│   │   ├── layouts/                # AppLayout and OrgAppLayout
│   │   ├── components/             # Effects, widgets, and reusable UI
│   │   ├── features/               # Profile/landing widgets
│   │   ├── lib/api/                # API client and service adapters
│   │   ├── lib/data/               # Current local UI/demo state helpers
│   │   ├── lib/auth.tsx            # Session/profile context
│   │   ├── types/                  # Frontend auth/domain types
│   │   └── *.css                   # Design tokens and global styles
│   ├── package.json                # Runtime/dev dependencies and scripts
│   ├── vite.config.ts              # React, Tailwind, alias, MapLibre config
│   └── components.json             # shadcn-style configuration metadata
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI composition root
│   │   ├── core/                   # Settings and security
│   │   ├── db/                     # Base, engine, session dependency
│   │   ├── models/                 # SQLAlchemy entities
│   │   ├── schemas/                # Pydantic request/response contracts
│   │   ├── api/                    # health and versioned routers
│   │   └── services/               # Domain orchestration and algorithms
│   ├── migrations/                 # Alembic environment and revisions
│   ├── tests/                      # PostgreSQL-backed pytest suite
│   ├── alembic.ini
│   ├── requirements.txt
│   └── .env.example
├── docs/                           # Contracts, plans, architecture, analysis
├── data/                           # Reserved data boundary; no runtime data tree yet
├── tests/                          # Reserved cross-service test boundary
├── ARCHITECTURE.md, PROJECT_SPEC.md, README.md
└── AGENTS.md                       # Repository working rules
```

`node_modules`, build output, caches, and local upload storage are intentionally
omitted from this presentation tree.

## 6. Important source file analysis

The following are the files a presenter should understand first. Function and
class names are taken from the current source.

### Application and configuration

| Path | Purpose | Main symbols | Inputs/outputs | Called by / calls |
| --- | --- | --- | --- | --- |
| `backend/app/main.py` | Creates the FastAPI application | `app`, `settings` | Settings in; FastAPI app out | Uvicorn/tests; calls CORS and router registration |
| `backend/app/core/config.py` | Typed environment configuration | `Settings`, `get_settings`, `cors_origins` | Environment/`.env` in; settings out | App, DB, security, storage |
| `backend/app/core/security.py` | Password and token primitives | `hash_password`, `verify_password`, `create_access_token`, `decode_access_token` | Password/claims in; hash/token/claims out | Auth service and auth dependencies |
| `backend/app/api/v1/router.py` | API composition root | `api_router` | Domain routers in; `/api/v1` router out | `main.py` |
| `backend/app/api/dependencies.py` | Authentication/account boundary | `get_current_individual`, `get_current_organisation` | Bearer token + DB; account or HTTP error | Protected routers; calls JWT decode and `db.get` |

### Database and models

| Path | Purpose | Main symbols | Why it matters |
| --- | --- | --- | --- |
| `backend/app/db/base.py` | Declarative base and naming convention | `Base`, `NAMING_CONVENTION` | Alembic reads `Base.metadata` |
| `backend/app/db/session.py` | SQLAlchemy engine/session factory | `engine`, `SessionLocal` | Uses `DATABASE_URL`; import does not connect |
| `backend/app/db/dependencies.py` | Request-scoped session | `get_db` | Yields one session and closes it in `finally` |
| `backend/app/models/__init__.py` | Registers model imports | `Base` and all model classes | Ensures Alembic sees all 23 tables |
| `backend/app/models/individual.py` | Individual account/profile evidence | `IndividualAccount`, `IndividualProfile`, `Education`, `Experience`, `Skill`, `IndividualSkill`, `Certification`, `IndividualCertification`, `CareerTarget`, `SkillGap`, `PortfolioProject` | Stores owned career evidence and relationships |
| `backend/app/models/organisation.py` | Organisation account/profile | `OrganisationAccount`, `OrganisationProfile` | Separate organisation ownership boundary |
| `backend/app/models/career.py` | Shared career taxonomy | `CareerDomain`, `Career`, `CareerSkillRequirement` | Defines target career requirements |
| `backend/app/models/learning.py` | Recommendation persistence | `LearningItem`, `Recommendation` | Stores generated catalog links and lifecycle status |
| `backend/app/models/market.py` | Location and signal data | `Location`, `MarketSignal` | Stores labelled reference market signals/history |
| `backend/app/models/resume.py` | Resume metadata/analysis | `Resume`, `ResumeAnalysis` | Stores file metadata and extracted JSON/text |
| `backend/app/models/analytics.py` | Readiness snapshot schema | `CareerReadinessSnapshot` | Prepared historical score storage; current engine returns live estimates rather than writing snapshots |

### Routers and schemas

| Path | Purpose | Main symbols |
| --- | --- | --- |
| `backend/app/api/v1/routers/auth.py` | Individual and organisation auth | `register_individual_account`, `login_individual`, `logout_current_individual`, `current_individual`, organisation equivalents |
| `backend/app/api/v1/routers/profiles.py` | Individual evidence CRUD | `_get_profile`, `_profile_response`, profile/education/experience/skills/certification/career-target/location endpoints |
| `backend/app/api/v1/routers/resume.py` | Upload/list/analyse owned resumes | `upload_resume_file`, `list_uploaded_resumes`, `analyze_uploaded_resume`, `_analysis_response` |
| `backend/app/api/v1/routers/career.py` | Match, readiness, and gap HTTP mapping | `career_recommendations`, `career_match`, `career_skill_gaps`, `career_readiness` |
| `backend/app/api/v1/routers/recommendations.py` | Persisted personalized recommendations | `learning_recommendations`, `certification_recommendations`, `project_recommendations`, `career_pathway`, `next_best_move`, `_update_status` |
| `backend/app/api/v1/routers/market.py` | Individual market and forecast reads | `role_demand`, `skill_demand`, `future_skills`, `role_forecast`, `skill_forecast`, `market_pulse` |
| `backend/app/api/v1/routers/organisation.py` | Organisation-only intelligence | `get_own_profile`, `update_own_profile`, `command_center`, `talent_intelligence`, `role_demand`, `workforce_insights`, `future_skills`, `talent_gap_radar` |
| `backend/app/schemas/*.py` | Typed input/output boundary | Account, profile, career, recommendation, resume, market, and organisation schema classes |

### Resume and NLP

| Path | Purpose | Main symbols |
| --- | --- | --- |
| `backend/app/services/resume/storage.py` | Safe local upload storage | `LocalResumeStorage.store`, `_validate_signature`, `remove`, `StoredUpload` |
| `backend/app/services/resume/parser.py` | PDF/DOCX text extraction | `extract_resume_text`, `normalize_text`, `detect_sections`, `ResumeExtractionError` |
| `backend/app/services/resume/service.py` | Upload orchestration and ownership reads | `upload_resume`, `get_resume_for_profile`, `list_resumes_for_profile` |
| `backend/app/services/nlp/pipeline.py` | NLP orchestration | `analyze_resume_text`, `ExtractionResult`, `PIPELINE_VERSION` |
| `backend/app/services/nlp/skill_extractor.py` | Taxonomy phrase matching | `taxonomy`, `extract_skills`, `SkillDefinition`, `ExtractedSkill` |
| `backend/app/services/nlp/normalizer.py` | Text cleanup/comparison keys | `clean_resume_text`, `matching_text`, `normalized_key`, `slugify`, `mostly_latin` |
| `backend/app/services/nlp/education_extractor.py` | Conservative degree/institution/year extraction | `extract_education`, `EducationRecord` |
| `backend/app/services/nlp/experience_extractor.py` | Conservative role/org/date extraction | `extract_experience`, `ExperienceRecord` |
| `backend/app/services/nlp/service.py` | Persist NLP output into profile evidence | `analyze_resume`, `get_resume_analysis`, `_persist_skills`, `_persist_education`, `_persist_experience` |

### Intelligence services

| Path | Purpose | Main symbols |
| --- | --- | --- |
| `backend/app/services/career/engine.py` | Central deterministic career calculations | `load_profile_evidence`, `evaluate_career`, `calculate_skill_gaps`, `calculate_readiness`, `MATCH_WEIGHTS`, `READINESS_WEIGHTS`, `LEVEL_SCORES` |
| `backend/app/services/recommendations/recommendation_engine.py` | Central recommendation context/ranking/persistence | `build_recommendation_context`, `generate_recommendation_set`, `persist_recommendations`, `RANKING_WEIGHTS`, `RECOMMENDATION_STATUSES` |
| `backend/app/services/market/location_service.py` | Location normalization | `normalize_location_name`, `resolve_market_location` |
| `backend/app/services/market/data_sources.py` | Provider contract/reference provider | `MarketDataProvider`, `ReferenceMarketDataProvider` |
| `backend/app/services/market/reference_data.py` | Synthetic/reference seeds | `REFERENCE_LOCATIONS`, `CAREER_BASE_INDEX`, `FUTURE_SKILL_SIGNALS`, `reference_signal_seeds` |
| `backend/app/services/forecasting/forecast_service.py` | Forecast orchestration | `forecast_role_demand`, `forecast_skill_demand`, `_forecast_one`, `FORECAST_METHOD` |
| `backend/app/services/forecasting/validation.py` | History quality and trend method | `validate_history`, `linear_trend`, `add_months`, `clamp_demand` |
| `backend/app/services/organisation/service.py` | Organisation context and anonymised scenarios | `build_organisation_context`, `metadata`, `load_reference_roles`, `load_reference_skills`, `make_talent_gaps`, `coverage_percent` |
| `backend/app/services/organisation/*.py` | Organisation views | `get_command_center`, `get_talent_intelligence`, `get_role_demand`, `get_workforce_insights`, `get_future_skills`, `get_talent_gap_radar` |

### Frontend boundary files

| Path | Purpose | Main symbols |
| --- | --- | --- |
| `frontend/src/main.tsx` | Browser entry point | `createRoot`, `StrictMode` |
| `frontend/src/App.tsx` | Route tree and guards | `RequireAuth`, `RequireOnboarding`, `RequireOrgOnboarding`, `App` |
| `frontend/src/lib/api/client.ts` | Shared HTTP client | `apiClient`, `ApiError`, `getAccessToken`, `setAccessToken`, `clearAccessToken` |
| `frontend/src/lib/api/services/authService.ts` | Backend auth adapter | login/register/session restore/logout |
| `frontend/src/lib/auth.tsx` | Session/profile provider | `AuthProvider`, `useAuth`, portal isolation and restoration |
| `frontend/src/lib/api/services/careerService.ts` | Career/recommendation adapter | match, gaps, readiness, learning, certification, projects, next move |
| `frontend/src/lib/api/services/resumeService.ts` | Resume adapter | list, upload, analyze |
| `frontend/src/lib/api/services/marketService.ts` | Market adapter | pulse, roles, skills, forecast |
| `frontend/src/lib/api/services/organisationService.ts` | Organisation intelligence adapter | command center, talent, demand, workforce, future skills, radar |
| `frontend/src/pages/*.tsx` | Individual views | Dashboard, ResumeIntelligence, CareerReadiness, SkillIntelligence, Recommendations, MarketIntelligence and more |
| `frontend/src/pages/org/*.tsx` | Organisation views | OrgDashboard and intelligence screens |

## 7. Frontend architecture

`main.tsx` mounts `App` and imports global CSS and Geist fonts. `App.tsx`
creates a `QueryClient`, wraps the tree with `QueryClientProvider`, then
`AuthProvider` and `BrowserRouter`. `Routes` defines the public landing/login
screens, individual portal, and organisation portal.

### Routing and layouts

- `/` and `/login` are public.
- Individual routes include `/dashboard`, `/resume`, `/career`, `/readiness`,
  `/skills`, `/market`, `/recommendations`, `/roadmap`, `/certifications`,
  `/next-best-move`, settings, analytics, portfolio, and supporting screens.
- Organisation routes are under `/organisation-portal`, including `talent`,
  `demand`, `workforce`, `market`, `signals`, `radar`, `settings`, and
  onboarding.
- `AppLayout` and `OrgAppLayout` provide separate navigation shells.
- Route guards check the relevant session and onboarding state before rendering.

### State and service layer

`AuthProvider` owns session/profile state, restores both token contexts on load,
fetches owned profiles, and exposes login, account creation, logout, profile
updates, and portal switching. The API client uses `fetch`, an environment-based
`VITE_API_BASE_URL`, JSON or `FormData`, and one bearer token key per portal.

The frontend has a TanStack Query provider, but current service calls are mostly
plain `useEffect` plus `useState`. No React Query hooks were found. Local UI
helpers under `frontend/src/lib/data` still power several presentation/demo
features.

### Real, reference, UI-only, and deferred boundaries

**Real API-backed features:** authentication/session restore, individual and
organisation profile reads/updates, resume listing/upload/analyse, career
recommendations, readiness, skill gaps, learning/certification/project/next
move reads and status updates, individual market pulse/roles/skills/future
skills/forecast, and organisation intelligence routes.

**Reference/simulation-backed features:** market signals, forecast history and
outputs, certification/project catalog entries, and organisation capability/
workforce views. The API includes provenance and notices for these.

**UI-only or local-state features:** AI Copilot conversation simulation,
Career Simulator, goals, analytics timeframes, portfolio/project studio state,
some learning-roadmap display state, and several fallback cards. These are not
currently backend persistence or LLM features.

**Deferred:** live market providers, real workforce/employee data, LLM copilot,
transformer/NLP model, advanced recommender learning, hosted object storage,
production operations, and any claims of employment prediction.

## 8. Backend architecture

`main.py` imports settings, constructs `FastAPI(title="GLIDE", version="0.1.0")`,
adds CORS from `FRONTEND_URL`, exposes `/health` and `/api/v1/health`, and
includes the version-one router.

The router composition includes `auth`, `users`, `profiles`, `career`,
`recommendations`, `resume`, `market`, and `organisation`, plus the two resume
analysis aliases. The `users` module is retained as a router boundary but has no
additional OpenAPI path in the current app.

Typical request flow:

1. The browser sends JSON or multipart data to `/api/v1`.
2. CORS middleware handles the configured frontend origin.
3. FastAPI validates a Pydantic request model and resolves `get_db`.
4. Protected routes resolve `get_current_individual` or
   `get_current_organisation`.
5. The router scopes database queries to the authenticated account/profile and
   calls a domain service.
6. The service loads SQLAlchemy models, computes or persists the result, and
   commits when appropriate.
7. The router maps the result to a Pydantic response model.
8. The client converts non-2xx responses to `ApiError`; pages render data,
   loading, empty, or error state.

Error handling is explicit HTTP status handling: invalid credentials return
401, account conflicts return 409, missing owned records generally return 404,
invalid upload format/size can return 400/413/415, and Pydantic validation
returns FastAPI 422. The current API does not implement the old planned
`{error: {code, message}}` envelope consistently; this is a contract/document
discrepancy described later.

## 9. Database architecture

### Database facts

- PostgreSQL is the runtime system of record.
- SQLAlchemy 2.x uses UUID application-generated primary keys through
  `UUIDPrimaryKeyMixin`.
- `TimestampMixin` supplies timezone-aware `created_at` and `updated_at`.
- PostgreSQL `JSONB` stores flexible interests, sections, extracted data,
  provenance, and organisation settings.
- Alembic imports `app.models` and sets `target_metadata = Base.metadata`.
- The registered metadata contains **23 tables**.
- The current application import creates an engine but does not establish a
  connection until a session is used.

### Logical table groups

| Group | Actual tables |
| --- | --- |
| Account/auth | `individual_accounts`, `organisation_accounts` |
| Individual profile/evidence | `individual_profiles`, `educations`, `experiences`, `skills`, `individual_skills`, `certifications`, `individual_certifications`, `career_targets`, `portfolio_projects` |
| Shared location | `locations` |
| Resume | `resumes`, `resume_analyses` |
| Career taxonomy | `career_domains`, `careers`, `career_skill_requirements` |
| Career assessment | `skill_gaps`, `career_readiness_snapshots` |
| Recommendations | `learning_items`, `recommendations` |
| Market/forecast source records | `market_signals` |
| Organisation profile | `organisation_profiles` |

### Entity relationship overview

```text
individual_accounts 1 ─── 1 individual_profiles
organisation_accounts 1 ─ 1 organisation_profiles

individual_profiles 1 ─── * educations
individual_profiles 1 ─── * experiences ─── * locations (optional)
individual_profiles 1 ─── * resumes 1 ─── 0..1 resume_analyses
individual_profiles * ─── * skills through individual_skills
individual_profiles * ─── * certifications through individual_certifications
individual_profiles * ─── * careers through career_targets
individual_profiles 1 ─── * portfolio_projects
individual_profiles 1 ─── * recommendations ─── 0..1 learning_items

career_domains 1 ─── * careers 1 ─── * career_skill_requirements * ─── 1 skills
careers 1 ─── * skill_gaps * ─── 1 skills
individual_profiles 1 ─── * skill_gaps
individual_profiles 1 ─── * career_readiness_snapshots * ─── 1 careers

locations 1 ─── * market_signals
careers/skills/domains optionally ─── * market_signals
locations 1 ─── * organisation_profiles
```

The diagram shows only relationships represented by SQLAlchemy foreign keys and
`relationship()` declarations. There is no employee table, organisation-user
membership table, vacancy table, external provider table, or vector table.

### Constraints and ownership

Email fields are unique within each account table. Organisation company names
are unique. Skills and career names/slugs are unique. Join/evidence records use
unique constraints such as profile/skill, profile/certification, profile/career,
career/skill, and profile/career/skill. Resume storage keys are unique and
content hashes are indexed. Market signal period and location/signal indexes
support signal reads.

Foreign keys use explicit delete behavior, including profile-owned cascade
relationships and `SET NULL` for optional location/career/skill references.
Ownership is enforced in query predicates, not only by accepting an arbitrary
resource ID.

### Alembic strategy

The revisions are ordered from the initial schema through auth, profile/resume,
skill taxonomy, career reference data, market signals, and forecast history.
`migrations/env.py` uses the configured `DATABASE_URL`, imports all models, and
passes `Base.metadata` to Alembic. No `create_all()` call is part of startup.

## 10. Authentication and security

### Registration and login

`register_individual` and `register_organisation` normalize email to lowercase,
check for duplicate accounts, hash the supplied password, create an account and
profile in one ORM graph, commit, and return a signed token plus safe account
data. Plain passwords and password hashes are not included in response models.

Login queries the appropriate account table, checks active state, and calls
`verify_password`. Invalid credentials are deliberately collapsed to the same
401 response for account enumeration resistance.

### Argon2

`PasswordHasher()` from `argon2-cffi` hashes passwords. `verify_password` catches
`InvalidHashError`, `VerificationError`, and `VerifyMismatchError` and returns
false. The current import is the supported `argon2.exceptions` API; the project
environment audit previously resolved the compatibility issue by using
`argon2-cffi` 25.1.0 with its matching API.

### JWT and token invalidation

`create_access_token` signs HS256 by default with claims:

```text
sub          account UUID
account_type individual or organisation
ver          account token_version
iat          issued-at timestamp
exp          expiry timestamp
```

`decode_access_token` requires all five claim types/values, validates the UUID,
algorithm, signature, and expiry. `access_token_expire_minutes` defaults to 60.

Logout increments the account's `token_version` and stores `last_logout_at`.
Every protected request compares the token claim `ver` with the current account
row, so the old token becomes invalid without deleting profile data.

### Account isolation and IDOR prevention

`get_current_individual` only resolves `IndividualAccount`; an organisation JWT
gets a 403 account-type error. The reverse is true for organisation routes.
Protected resource queries add both the requested ID and the authenticated
account/profile owner. An ID from another account becomes a 404 rather than a
cross-account read. Tests cover cross-portal access and individual/organisation
IDOR attempts.

### Input and upload validation

Pydantic constrains input fields. Resume storage accepts only `.pdf` and `.docx`,
checks the expected MIME type when supplied, streams in 1 MiB chunks, enforces
`RESUME_MAX_SIZE_BYTES` (default 10 MB), verifies PDF `%PDF` or DOCX ZIP
signatures, strips user path components, and creates a generated account/profile
storage key. SHA-256 content hashing deduplicates identical content for the same
profile.

### CORS and secrets

`FRONTEND_URL` is comma-separated and becomes the allowed-origin list. Database
URL, `SECRET_KEY`, token settings, and storage path are environment-driven.
Production/staging signing keys must be at least 32 characters. The checked-in
`.env.example` contains placeholders, not credentials.

### Not currently implemented

There is no rate limiter, refresh-token rotation, email verification, MFA,
password reset, audit-log subsystem, CSRF model for bearer APIs, hosted secret
manager integration, upload malware scanning, or production security headers.
These are hardening items, not reasons to weaken the current authentication.

## 11. Resume processing pipeline

```text
multipart upload
      ↓
individual bearer dependency + owned profile
      ↓
extension/MIME/size/signature validation
      ↓
temporary local file + SHA-256 digest
      ↓
profile-scoped generated storage key
      ↓
PDF (pypdf) or DOCX (python-docx) text extraction
      ↓
text normalization and coarse labelled sections
      ↓
analysis record with basic-parser status
      ↓ POST /{resume_id}/analyze
spaCy blank-English taxonomy/rule pipeline
      ↓
skills, education, experience, summary payload
      ↓
canonical skill/evidence and profile records persisted
      ↓
frontend Resume Intelligence page
```

Supported formats are PDF and DOCX. The parser removes null bytes, normalizes
line endings/spacing, and detects simple headings such as Summary, Education,
Experience, Skills, Certifications, Projects, and Achievements. PDF extraction
uses `PdfReader`; DOCX extraction reads paragraphs and table rows.

On upload, the service stores and extracts text synchronously. A duplicate
content hash for the same profile removes the newly written file and returns the
existing `Resume`. The first upload creates a `ResumeAnalysis` with
`provider="basic-parser"`, persisted extracted text/sections, and completed
status if parsing succeeds. The explicit analyze endpoint re-runs NLP, updates
`model_version` to `nlp-skill-extraction-v1`, and persists canonical evidence.

The code supports re-analysis; it does not create a separate analysis-history
table. Existing canonical skills/education/experience are checked for matching
records before new evidence is inserted. Resume ownership is always resolved
through the authenticated individual profile.

## 12. NLP pipeline

### Actual stages

1. `clean_resume_text` applies Unicode NFKC normalization, removes unsafe
   control/null characters, normalizes whitespace, and truncates work to
   120,000 characters.
2. `mostly_latin` rejects unsupported predominantly non-Latin text for this
   English-focused implementation.
3. `spacy.blank("en")` tokenizes text. No downloaded language model is required.
4. `PhraseMatcher` matches canonical skill phrases and aliases from the
   taxonomy.
5. `extract_education` applies conservative regular expressions for degree,
   field, institution, and year.
6. `extract_experience` applies conservative role/organisation/date-range
   patterns and limited following-line responsibilities.
7. `nlp.service.analyze_resume` persists canonical skills with category,
   confidence, evidence, and source `resume:nlp` where applicable.

### Skill taxonomy and aliases

`skill_extractor.taxonomy()` is a cached tuple of cross-domain definitions. The
current source includes examples such as:

- Python with alias `py`;
- JavaScript with `js` and `ecmascript`;
- PostgreSQL with `postgres` and `pgsql`;
- Power BI with `powerbi`;
- Machine Learning with `ml` and `machine-learning`;
- React with `react.js` and `reactjs`;
- CAD with computer-aided-design variants;
- Recruiting with recruitment/talent acquisition;
- Project Management with project coordination;
- Teaching with instruction; and
- healthcare, education, engineering, design, finance, research, sales,
  operations, and communication skills.

Matching lowercases and normalizes punctuation. A match starts at confidence
0.76; it receives additional confidence when found in the Skills section or
when observed text equals the canonical form, capped at 0.99. Evidence is the
matched text span.

### What this is and is not

| Category | Current implementation |
| --- | --- |
| Rule-based extraction | Yes: regexes for education/experience and section headings |
| Taxonomy matching | Yes: canonical names, aliases, categories, PhraseMatcher |
| NLP processing | Yes: spaCy blank-English tokenisation and phrase matching |
| Trained ML | No |
| Transformer | No |
| LLM | No |
| Embeddings/vector search | No |
| Semantic skill inference | No; unsupported phrases are not invented |

## 13. Career intelligence engine

The shared career taxonomy is represented by `CareerDomain`, `Career`, and
`CareerSkillRequirement`. `load_profile_evidence` collects owned profile
skills, education, experience, certifications, projects, target careers,
latest resume text/status, and location.

### Career match formula

`evaluate_career` produces five 0–100 components:

```text
match_score =
    0.50 × skill
  + 0.15 × education
  + 0.15 × experience
  + 0.10 × interest
  + 0.10 × target
```

The skill component is a weighted coverage score. Required requirements receive
weight 2.0 and optional requirements weight 1.0; importance modifies that
weight (`high=1.2`, `medium=1.0`, `low=0.8`). Existing skill evidence earns a
quality value based on proficiency or confidence. Missing skills earn zero and
are listed as missing.

Education, experience, and interest use normalized token overlap against career
signals. Target alignment is 1.0 for a requested/profile target match, 0.25
for a non-target career when targets exist, and 0.5 when no target exists.
Explanations include matched-count, education/experience/target evidence, and
up to three main gaps.

Career switching is supported because the request may select any shared career
record; degree mismatch is not an absolute gate. The engine reports evidence
alignment and gaps instead of claiming a hiring prediction.

### Distinguishing the three outputs

- **Career Match Score:** weighted similarity/alignment between profile evidence
  and a career record; compares multiple careers.
- **Career Readiness Score:** weighted preparedness estimate for one selected
  career; emphasizes required-skill coverage and proficiency.
- **Skill Gap:** an individual requirement where evidence is missing or below
  the configured target proficiency.

## 14. Career readiness engine

`calculate_readiness` uses required skills and profile evidence:

```text
readiness =
    0.45 × required_skill_coverage
  + 0.20 × proficiency
  + 0.15 × education_alignment
  + 0.15 × experience_alignment
  + 0.05 × evidence
```

Coverage is the fraction of required skills present. Proficiency averages the
configured level quality; missing evidence contributes zero and evidence with
no reported level contributes 0.5. Education and experience reuse alignment
helpers. The evidence component checks career terms against certification and
portfolio text.

The response includes overall score, component scores, strengths, blockers, and
improvement opportunities. It is a profile-based estimate, not an employment
probability, salary forecast, interview guarantee, or calibrated predictive
model. The score is deterministic and depends on taxonomy/reference data and
the completeness of profile evidence.

## 15. Skill-gap engine

For each ordered career requirement, `calculate_skill_gaps` compares current
profile evidence with the requirement target. The target level defaults to
`proficient` when no target is configured. Level values map through
`LEVEL_SCORES`, for example `beginner/novice=.25`, `basic=.35`, `working=.50`,
`intermediate=.60`, `proficient=.75`, `advanced=.90`, and `expert=1.0`.

| Condition | Output |
| --- | --- |
| No current skill evidence | `gap=1.0`, current level `null`, priority from requirement metadata |
| Evidence exists but proficiency is not reported | `gap=null`, priority `moderate`, explanation says level is unreported |
| Current level below target | `gap=target_score-current_score`, rounded to 2 decimals |
| Current level meets target | No open gap returned |

Priority is `critical` for a required, priority-1 requirement; `high` for other
required/high-importance requirements; `moderate` for medium importance; and
`low` otherwise. The API also returns category, requirement type, target level,
and rationale. It does not invent a current level when only a skill name exists.

## 16. Personalized recommendation engine

`recommendation_engine.py` builds a `RecommendationContext` containing profile
evidence, selected career, match evaluation, gaps, readiness, strengths,
blockers, improvements, and an entry/experienced heuristic.

### Ranking formula

The current heuristic weights are:

```text
recommendation_score =
    0.35 × gap_severity
  + 0.25 × career_importance
  + 0.20 × readiness_blocker
  + 0.10 × prerequisite_order
  + 0.10 × current_proficiency
```

The score is converted to an integer from 1 to 100. The source explicitly says
these are product heuristics, not a scientifically validated optimum.

### Generated categories

- **Learning:** up to six top gaps, with controlled learning references or a
  generic applied development plan.
- **Certifications:** career-specific controlled references, filtered when the
  certification already appears in evidence; capped at three.
- **Projects:** up to three gap-oriented project references, avoiding projects
  whose skills already appear in portfolio evidence.
- **Pathway:** staged current/near-term/intermediate/advanced/career-ready
  presentation built from the recommendation context.
- **Next Best Move:** top three across learning, project, and certification,
  relabelled as immediate “Next:” actions.

### Persistence and lifecycle

The `Recommendation` model stores profile, career, learning item, target skill,
type, title, rationale, status, and priority. `persist_recommendations` reuses
matching rows, creates learning items for learning/certification candidates,
and commits. `owned_recommendation` joins through `IndividualProfile` and
account ID before a status update.

Supported statuses are `recommended`, `saved`, `started`, `completed`, and
`dismissed`. The database default historically uses `open`; response mapping
converts `open` to `recommended`.

Catalog entries and provider labels are controlled GLIDE reference data. They
are not verified course reviews or employment guarantees.

## 17. Market intelligence

`MarketContext` resolves requested location, profile location, domain, career,
experience level, skills, and period filters. `normalize_location_name` handles
known aliases; notably `Bangalore` and `Bengaluru` resolve to canonical
**Bengaluru**. Reference locations include Bengaluru, Mumbai, Delhi, Hyderabad,
Chennai, Pune, Kolkata, and London.

`MarketDataProvider` is a protocol. The current implementation is
`ReferenceMarketDataProvider`, which reads labelled `MarketSignal` rows from
PostgreSQL. The seeds in `reference_data.py` use location multipliers, career
base indexes, skill-category indexes, and future-skill signals. Values are
abstract demand indexes, not vacancy counts.

Each response carries source, source type, confidence, updated/period metadata,
simulation/reference flags, trend, and a notice. Unknown locations resolve to a
canonical display name but are marked unsupported and do not silently fall back
to a controlled city signal.

**Data classification:** current market data is local PostgreSQL reference/
simulation data. It is not live, external, scraped, verified labour-market
data. The provider protocol is the extension point for a future open/live
provider.

## 18. Demand forecasting

Forecast targets are role demand and skill demand. The input is historical
`MarketSignal` rows selected by location and optional career/domain/skill
filters. Supported horizons are validated by the market router; current seeded
history is intended to support 3, 6, 12, and 24-month requests.

`validate_history` sorts by period/update/id, resolves duplicate periods by the
latest updated row, requires at least three points, and rejects gaps between
contiguous monthly periods. It does not fill missing values.

`linear_trend` computes an ordinary least-squares line over the numeric signal
values. The forecast extrapolates:

```text
future_index = latest_index + slope × month_offset
```

Values are clamped to 0–100 and returned with period starts, trend, method,
data quality, history range, source metadata, and limitations. The method name
is `linear_trend_reference_fallback`.

Insufficient or gapped history returns an empty forecast with a reason and
`data_quality` such as `insufficient_data` or `gapped_history`. Forecast point
lower/upper fields exist in the typed model but remain `null`; confidence is
also `null` because this lightweight method does not calculate confidence
intervals.

**ARIMA/statsmodels:** not used. No statsmodels, ARIMA, scikit-learn, numpy, or
pandas dependency is present. The result is a transparent development estimate
over controlled reference history, not a verified forecast.

## 19. Organisation intelligence

Organisation routes require an organisation JWT and are separate from individual
market/career routes. `build_organisation_context` uses the organisation
profile, type, industry, size, location, and account UUID to produce a stable
scenario modifier. Service modules compose:

- command center;
- talent intelligence;
- role demand;
- workforce insights;
- future skills; and
- talent-gap radar.

`make_talent_gaps` derives current/required capability levels from reference
skills and classifies gap severity. `coverage_percent` reports average coverage.
Workforce trend points are explicitly generated reference indicators.

All responses include metadata and a notice explaining that values are
anonymised reference/simulation data, not actual employee counts, private
individual data, verified workforce statistics, or hiring guarantees.

The schema has `organisation_accounts` and `organisation_profiles`, but no
employee records, employee skills, organisation membership, HRIS integration,
or real workforce measurements. Therefore the portal cannot currently expose
real employee statistics; it correctly exposes scenario/reference indicators.

## 20. API architecture

The live application exposes **60 OpenAPI paths** including health, aliases,
and CRUD routes. The route matrix below groups exact registered paths without
listing every response field.

### System and authentication

| Method | Route | Auth | Purpose | Input → response/service |
| --- | --- | --- | --- | --- |
| GET | `/health`, `/api/v1/health` | None | Process health | None → `HealthResponse`; `health_check` |
| POST | `/api/v1/auth/individual/register` | None | Create individual account/profile | `IndividualRegistrationRequest` → token/user; `register_individual` |
| POST | `/api/v1/auth/individual/login` | None | Individual login | login request → token/user; `authenticate_individual` |
| POST | `/api/v1/auth/individual/logout` | Individual | Invalidate tokens | None → `LogoutResponse`; `logout_individual` |
| GET | `/api/v1/auth/individual/session`, `/me` | Individual | Current individual | None → session/user |
| GET | `/api/v1/auth/individual/profile/{profile_id}` | Individual | Owned profile summary | UUID → summary; scoped query |
| POST | `/api/v1/auth/organisation/register` | None | Create organisation account/profile | registration request → token/organisation; `register_organisation` |
| POST | `/api/v1/auth/organisation/login` | None | Organisation login | login request → token/organisation; `authenticate_organisation` |
| POST | `/api/v1/auth/organisation/logout` | Organisation | Invalidate tokens | None → `LogoutResponse`; `logout_organisation` |
| GET | `/api/v1/auth/organisation/session`, `/me` | Organisation | Current organisation | None → session/organisation |
| GET | `/api/v1/auth/organisation/profile/{profile_id}` | Organisation | Owned profile summary | UUID → summary; scoped query |

### Individual profile

| Method(s) | Route(s) | Auth | Purpose | Main service/operation |
| --- | --- | --- | --- | --- |
| GET, PATCH | `/api/v1/individual/profile` | Individual | Read/update own profile | `_get_profile`, `_profile_response` |
| GET, POST | `/api/v1/individual/profile/education` | Individual | List/create education | Owned profile query/ORM |
| GET, PATCH, DELETE | `/api/v1/individual/profile/education/{education_id}` | Individual | Owned education CRUD | profile-scoped query |
| GET, POST | `/api/v1/individual/profile/experience` | Individual | List/create experience | Owned profile query/ORM |
| GET, PATCH, DELETE | `/api/v1/individual/profile/experience/{experience_id}` | Individual | Owned experience CRUD | `_owned_experience` |
| GET, POST | `/api/v1/individual/profile/skills` | Individual | List/create canonical skill association | taxonomy/skill ORM |
| PATCH, DELETE | `/api/v1/individual/profile/skills/{association_id}` | Individual | Update/delete owned skill | profile-scoped association |
| GET, POST | `/api/v1/individual/profile/certifications` | Individual | List/create certification association | certification ORM |
| PATCH, DELETE | `/api/v1/individual/profile/certifications/{association_id}` | Individual | Update/delete association | profile-scoped association |
| GET | `/api/v1/individual/profile/career-targets` | Individual | List targets | career target query |
| PUT, DELETE | `/api/v1/individual/profile/career-target`, `.../{target_id}` | Individual | Upsert/delete career target | career taxonomy + profile scope |
| PUT | `/api/v1/individual/profile/location` | Individual | Set profile location | location reference lookup |

### Resume

| Method | Route | Auth | Input → response | Main service |
| --- | --- | --- | --- | --- |
| POST | `/api/v1/intelligence/resume/upload` | Individual | multipart file → upload response | `upload_resume` |
| GET | `/api/v1/intelligence/resume/` | Individual | none → owned list | `list_resumes_for_profile` |
| GET | `/api/v1/intelligence/resume/{resume_id}` | Individual | UUID → owned metadata/analysis | scoped ORM |
| POST | `/api/v1/intelligence/resume/{resume_id}/analyze` | Individual | UUID → analysis | `analyze_resume` |
| GET | `/api/v1/intelligence/resume/{resume_id}/analysis` | Individual | UUID → latest analysis | `get_resume_analysis` |
| POST, GET | `/api/v1/resumes/{resume_id}/analyze`, `/analysis` | Individual | compatibility aliases | same resume service |

### Career and recommendations

| Method | Route | Auth | Input → response | Main service |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/career/recommendations` | Individual | optional `domain`, `targetCareer` → ranked careers | `load_profile_evidence`, `load_careers`, `evaluate_career` |
| GET | `/api/v1/career/{career_id}/match` | Individual | career UUID → match detail | `get_career`, `evaluate_career` |
| GET | `/api/v1/career/{career_id}/skill-gaps` | Individual | career UUID → gaps | `calculate_skill_gaps` |
| GET | `/api/v1/career/{career_id}/readiness` | Individual | career UUID → readiness | `calculate_readiness` |
| GET | `/api/v1/recommendations/learning` | Individual | optional target/career → persisted list | central recommendation engine |
| GET | `/api/v1/recommendations/certifications` | Individual | target context → persisted list | certification generation/persistence |
| GET | `/api/v1/recommendations/projects` | Individual | target context → persisted list | project generation/persistence |
| GET | `/api/v1/recommendations/pathway` | Individual | target context → staged pathway | `build_pathway` |
| GET | `/api/v1/recommendations/next-best-move` | Individual | target context → top actions | `build_next_best_moves` |
| PATCH | `/api/v1/recommendations/{learning,certifications,projects,next-best-move}/{recommendation_id}` | Individual | status request → owned updated record | `_update_status`, `owned_recommendation` |

### Market and forecasting

| Method | Route | Auth | Input → response | Main service |
| --- | --- | --- | --- | --- |
| GET | `/api/v1/market/roles` | Individual | location/domain/career/filters → role demand | `ReferenceMarketDataProvider`, `get_role_demand` |
| GET | `/api/v1/market/skills` | Individual | location/domain/career/skills → skill demand | `get_skill_demand` |
| GET | `/api/v1/market/future-skills` | Individual | context → future signals | `get_future_skill_signals` |
| GET | `/api/v1/market/forecast/roles` | Individual | context + `horizon_months` → forecast | `forecast_role_demand` |
| GET | `/api/v1/market/forecast/skills` | Individual | context + `horizon_months` → forecast | `forecast_skill_demand` |
| GET | `/api/v1/market/pulse` | Individual | context → combined role/skill/future pulse | market provider services |

### Organisation

| Method | Route | Auth | Purpose | Main service |
| --- | --- | --- | --- | --- |
| GET, PATCH | `/api/v1/organisation/profile` | Organisation | Own profile read/update | organisation profile ORM |
| GET | `/api/v1/organisation/command-center` | Organisation | Combined summary | `get_command_center` |
| GET | `/api/v1/organisation/talent-intelligence` | Organisation | Capability coverage | `get_talent_intelligence` |
| GET | `/api/v1/organisation/role-demand` | Organisation | Role/skill indicators | `get_role_demand` |
| GET | `/api/v1/organisation/workforce-insights` | Organisation | Reference trend/breakdown | `get_workforce_insights` |
| GET | `/api/v1/organisation/future-skills` | Organisation | Future-skill signals | `get_future_skills` |
| GET | `/api/v1/organisation/talent-gap-radar` | Organisation | Gaps and coverage | `get_talent_gap_radar` |

The route table intentionally excludes routes named in older contract text but
not registered in the current OpenAPI, such as `/api/v1/intelligence/career/*`
compatibility shapes.

## 21. Frontend ↔ backend integration

```text
React page
  ↓
domain service (careerService, resumeService, marketService, ...)
  ↓
apiClient.request()
  ↓
VITE_API_BASE_URL + endpoint
  ↓ Authorization: Bearer <portal token>
FastAPI route + Pydantic validation
  ↓ account dependency
domain service + PostgreSQL
  ↓ typed JSON response
apiClient / ApiError
  ↓
page state and rendered UI
```

The client base URL is `import.meta.env.VITE_API_BASE_URL`, defaulting to
`http://localhost:8000`. The checked-in frontend example sets that value.
Individual and organisation tokens are kept under separate local-storage keys:
`glide_access_token_individual` and `glide_access_token_organisation`.

`authService` calls registration/login/session/logout endpoints. `AuthProvider`
restores both contexts at startup, clears an invalid token when a session
request returns 401, loads the relevant owned profile, and maintains active
portal state. A 401 from the API client also clears the token for the selected
context.

Pages generally use `useEffect` and `useState`; they set loading/error state in
the service-call flow or display existing UI fallback data. This is a real
backend integration, but it is not a full typed client-schema generator or
React Query cache architecture.

## 22. End-to-end user flows

### A. Individual registration

1. Login page collects email/password and account context.
2. `authService.createAccount` posts `/api/v1/auth/individual/register`.
3. `auth.py` validates `IndividualRegistrationRequest` and calls
   `register_individual`.
4. The service hashes the password, creates account/profile, and commits.
5. Response returns token and safe user data.
6. Client stores individual token and loads `/api/v1/individual/profile`.

### B. Individual login

The same sequence uses `/api/v1/auth/individual/login` and
`authenticate_individual`. Invalid credentials stop at 401; successful login
stores a portal-specific token and redirects to the individual dashboard.

### C. Resume upload and analysis

`ResumeIntelligence` selects a file → `resumeService.upload` posts multipart to
`/api/v1/intelligence/resume/upload` → auth/profile scope is resolved → storage
validates and saves → pypdf/python-docx extracts text → `Resume` and basic
analysis persist → the page optionally calls `POST .../{id}/analyze` → spaCy
taxonomy and conservative extractors persist canonical evidence → analysis JSON
renders in the page.

### D. Career recommendation

Career Explorer calls `/api/v1/career/recommendations` with optional context →
router loads owned evidence → `evaluate_career` scores shared careers → results
are sorted/mapped to `CareerRecommendationsResponse` → page renders cards.

### E. Career readiness

Career Readiness first resolves a target career through the career service, then
calls `/api/v1/career/{career_id}/readiness` → `calculate_readiness` returns
component scores/blockers → Recharts/page cards render the estimate.

### F. Skill gap

Skill Intelligence resolves the leading career → calls
`/api/v1/career/{career_id}/skill-gaps` → requirement/evidence levels are
compared → missing or below-target gaps return → page maps them into nodes/cards.

### G. Learning recommendation

Roadmap/recommendation pages call `/api/v1/recommendations/learning` → context
is built from owned evidence → top gaps are ranked → controlled learning items
and `Recommendation` rows are persisted → response maps into roadmap cards.

### H. Certification recommendation

The certification page calls `/api/v1/recommendations/certifications` → the
engine filters career-specific reference certifications and existing evidence →
rows/statuses are persisted → the frontend maps the response to certification
cards.

### I. Project recommendation

Projects call `/api/v1/recommendations/projects` → the engine chooses gap-related
project references and avoids matching portfolio evidence → persisted response
is rendered as a project template/action.

### J. Next Best Move

The page calls `/api/v1/recommendations/next-best-move` → the central engine
combines learning, project, and certification candidates → ranks the top three
→ persists/returns them. A PATCH status route changes one owned item.

### K. Market Pulse

Dashboard/Market Intelligence calls `/api/v1/market/pulse` → context resolves
profile/requested location and filters → reference provider reads labelled
signals → response includes role, skill, future-skill, metadata, and notice →
cards/charts/map render the result.

### L. Forecast

Market Intelligence calls `/api/v1/market/forecast/roles` or `/skills` with a
supported horizon → provider loads history → validation removes duplicate
periods/rejects gaps → linear trend extrapolates → the page renders chart points
and the reference-data limitations.

### M. Organisation login

Organisation login uses the same auth flow with `/api/v1/auth/organisation/login`
and a separate token key. `RequireAuth` and `RequireOrgOnboarding` prevent an
individual session from entering the organisation portal.

### N. Organisation intelligence

An organisation page calls `organisationService` → an organisation bearer
dependency resolves the account → context uses organisation profile and
reference location/scenario → one of the organisation services composes data →
response includes metadata and simulation notice → the organisation page and
Recharts components render the view.

## 23. Testing architecture

The repository currently contains **12 test modules and 45 test functions** by
source enumeration. The established local PostgreSQL validation run reported
**45 passed, 63 warnings**. The test fixture uses the configured
`SessionLocal`, not SQLite; model/integration tests therefore exercise
PostgreSQL when run in the configured local environment.

| Test area | Actual coverage |
| --- | --- |
| App/import/health | `test_app.py`: import, `/health`, versioned health, OpenAPI route structure |
| Configuration | secret is loaded without appearing in representation |
| Authentication/security | individual/org registration/login/logout, duplicate accounts, cross-account type, IDOR |
| Models/database | model registration, relationships, ownership separation, uniqueness, migration revision |
| Profiles/resumes | CRUD/account scoping, career target ownership, PDF/DOCX validation/ownership |
| NLP | skill normalization/deduplication, education/experience extraction, owned analysis persistence |
| Career | multi-domain/profile-specific matching, career switching, deterministic readiness/gaps, auth |
| Recommendations | learning/project/pathway/next move personalization, certification relevance/lifecycle, boundaries |
| Market | location/city/career filtering, skills/future skills, unknown location behavior, security/validation |
| Forecasting | location awareness, domain/skill filters, invalid horizons, insufficient/gapped history, isolation |
| Organisation | typed/labelled responses, scenario variation, individual rejection, privacy boundaries |
| Frontend | TypeScript build, Vite build, lint, browser smoke were established in the Pass 11 validation context; no frontend test runner is configured |

The suite is strong for the current vertical slice but is not a production
load/performance, accessibility, security-penetration, or frontend component
test suite.

## 24. Current status table

| Feature | Status | Evidence | Notes |
| --- | --- | --- | --- |
| Monorepo boundaries/docs | COMPLETED | README, architecture/docs tree | Some original planning files are stale |
| FastAPI app/health/versioned routing | COMPLETED | `main.py`, OpenAPI, `test_app.py` | `/health` and `/api/v1/health` |
| Typed config/CORS | COMPLETED | `core/config.py`, `.env.example` | Environment driven |
| PostgreSQL/SQLAlchemy/Alembic | COMPLETED | 23 models, 8 revisions, env wiring | Local runtime established; deployment not configured |
| Separate account types | COMPLETED | account models, dependencies, auth tests | Individual and organisation boundaries |
| Profile/evidence CRUD | COMPLETED | profiles router/services/tests | Portfolio model exists but frontend portfolio is mostly local state |
| Resume upload/storage | COMPLETED | storage/parser/service/tests | Local filesystem, synchronous |
| Resume NLP | COMPLETED/PARTIAL | spaCy taxonomy and extractors | Lightweight English, not semantic ML |
| Career matching | COMPLETED/PARTIAL | `engine.py`, career tests | Deterministic heuristic estimate |
| Readiness | COMPLETED/PARTIAL | weighted components | Not employment probability; snapshots not actively written |
| Skill gaps | COMPLETED | engine/router/tests | Requirement-level deterministic gaps |
| Personalized recommendations | COMPLETED/PARTIAL | central engine/model/routes/tests | Reference catalog and heuristic ranking |
| Market intelligence | REFERENCE/SIMULATION | `reference_data.py`, provider, routes/tests | Not live labour-market data |
| Demand forecasting | REFERENCE/SIMULATION | linear trend service/tests | No ARIMA/statsmodels/confidence intervals |
| Organisation intelligence | REFERENCE/SIMULATION | organisation services/routes/tests | No employee records or private workforce data |
| Frontend authenticated API integration | COMPLETED/PARTIAL | API client/services/Pass 11 pages | Several UI/local-data pages remain |
| AI Copilot | UI-ONLY/DEFERRED | `lib/data/copilot.ts`, `AICopilot.tsx` | Simulated local responses, no LLM |
| Career Simulator | UI-ONLY | `lib/data/simulator.ts` | Local deterministic UI tool |
| Portfolio Studio | UI-ONLY/PARTIAL | `lib/data/portfolio.ts`, pages | No GitHub analysis or backend persistence |
| Live provider ingestion | DEFERRED | provider protocol only | No external data connector |
| Production deployment/hardening | PLANNED | `TODO.md`, deployment sections in architecture docs | No deployed infrastructure in repo |

## 25. Actual algorithms and methods used

| Method | What it does | Where | Input → output | Limitations |
| --- | --- | --- | --- | --- |
| Argon2id password hashing | One-way password protection | `core/security.py` | password → encoded hash | Needs secure production parameters/secret operations |
| JWT HS256 | Signed short-lived account token | `core/security.py` | account claims → bearer token | Symmetric key management, no refresh rotation |
| Token-version invalidation | Revokes all issued tokens after logout | auth models/service/dependency | account version + token `ver` → accept/reject | Coarse account-wide revocation |
| SHA-256 deduplication | Detects repeated resume bytes | resume storage/service | file stream → hex digest | Integrity/dedup, not malware scanning |
| Regex section detection | Groups labelled resume sections | resume parser | normalized lines → sections | Misses creative/unlabelled layouts |
| spaCy blank-English tokenisation | Tokenizes text | NLP pipeline | text → `Doc` | No language model semantics |
| PhraseMatcher taxonomy matching | Finds canonical skills/aliases | skill extractor | text + taxonomy → skills/confidence/evidence | Only known phrases; alias collisions possible |
| Regex education extraction | Finds degree/field/institution/year | education extractor | lines → education records | Conservative and format-sensitive |
| Regex experience extraction | Finds title/org/date/responsibilities | experience extractor | lines → role records | Not a full resume parser |
| Weighted career matching | Ranks profile-to-career fit | career engine | evidence + career requirements → 0–100 score/explanation | Heuristic token overlap, not trained prediction |
| Weighted readiness | Estimates preparedness | career engine | required skills/profile evidence → components/score | Depends on self-reported/parsed evidence |
| Level-score gap calculation | Compares proficiency to target | career engine | current/target levels → gap/priority | Discrete configured levels |
| Weighted recommendation ranking | Orders action candidates | recommendation engine | gap metadata → priority 1–100 | Product heuristics, no outcome calibration |
| Location normalization | Maps aliases such as Bangalore | market location service | city text → canonical context | Only known aliases get reference support |
| Location multipliers/base indexes | Generates controlled demand indexes | market reference data | seeded career/skill/location values → signals | Not observed market measurements |
| Duplicate-period resolution | Keeps latest history row | forecast validation | signal history → ordered unique series | Does not repair missing months |
| OLS linear trend | Extrapolates monthly signal | `linear_trend` | numeric history → slope/trend/points | Fragile to sparse/reference data; no intervals |
| Capability coverage average | Summarizes organisation gaps | organisation service | current/required levels → coverage percent | Scenario data, not employees |

## 26. What GLIDE does not currently use

The following claims must not be made in a presentation as current
implementation:

- transformer model, BERT, sentence-transformer, embeddings, or vector search;
- LLM career agent, paid AI API, or real AI Copilot backend;
- trained classifier, recommender model, XGBoost, scikit-learn, or neural model;
- ARIMA, statsmodels, Prophet, or a statistically validated forecasting model;
- live job board/labour-market API, web scraping, vacancy counts, or verified
  salary/outcome data;
- Redis, Celery, task queues, background workers, or streaming processing;
- vector database, object-storage provider, HRIS, GitHub analysis integration,
  payment system, email verification, or MFA;
- real employee-level organisation data;
- frontend Zod validation, React Hook Form flows, or React Query hooks—the
  packages/configuration are present or planned, but current source does not
  use them for the main flows.

## 27. Performance

### Existing choices

- SQLAlchemy uses `pool_pre_ping=True` and `expire_on_commit=False`.
- Alembic uses `NullPool` during migration execution.
- Selected profile queries use `selectinload` to avoid repeated relationship
  queries for common profile responses.
- Resume uploads stream in 1 MiB chunks and bound file size.
- Resume NLP bounds text work to 120,000 characters and caches the taxonomy and
  matcher with `lru_cache`.
- Resume extraction and NLP are synchronous in the request path.
- The database has primary-key/unique/index support; `content_hash` and market
  period-related fields are indexed where declared.
- Vite produces a bundled frontend; no explicit route-level code splitting was
  found.

### Potential bottlenecks

Large or malformed resumes, synchronous PDF/DOCX parsing, spaCy matcher work,
profile relationship loading, and repeated recommendation persistence can add
request latency. Forecasting and organisation calculations read reference rows
per request and do not use a cache. No measured latency, throughput, or memory
benchmark is committed, so no numerical performance claim is justified.

## 28. Security limitations and production hardening

Current safeguards are appropriate for the local foundation: Argon2 password
hashing, signed tokens, expiry, token-version logout, typed validation, account
type gates, owner-scoped queries, upload signature/size validation, generated
storage keys, environment secrets, and CORS configuration.

Before public deployment, the project should add or verify:

- a strong production `SECRET_KEY` from a secret manager and key rotation plan;
- HTTPS, secure proxy headers, restricted production CORS, security headers, and
  trusted-host configuration;
- rate limiting and brute-force monitoring for login/upload/analysis;
- refresh-token strategy or another explicit long-session model;
- password reset/email verification/MFA as required by product scope;
- malware/content scanning, retention limits, encryption/access control for
  resume storage, and private object storage;
- structured audit logs, request IDs, monitoring, alerts, and error reporting;
- dependency scanning, lockfile/reproducible Python environment, secret scan,
  backup/restore testing, and database least-privilege credentials;
- privacy/retention policy and review of any future organisation data;
- load, accessibility, security, and end-to-end tests.

These are hardening recommendations. They are not implemented by the current
repository and should not be described as complete.

## 29. Free-first and deployment architecture

### Current local development

- Frontend: Vite dev server, normally `localhost:5173`.
- Backend: Uvicorn/FastAPI, normally `localhost:8000`.
- Database: local PostgreSQL database `glide` through psycopg.
- Resume bytes: local `RESUME_STORAGE_DIR`.
- Reference career/market data: PostgreSQL migrations/seeds.
- Secrets/config: local uncommitted `.env` based on `.env.example`.

### Planned public deployment

The separation allows a free-first deployment to move the static frontend to a
static host, the FastAPI service to a Python-capable host, PostgreSQL to a
managed/free-tier-compatible service, and resumes to private object storage.
`VITE_API_BASE_URL`, `DATABASE_URL`, `FRONTEND_URL`, `SECRET_KEY`, and storage
configuration must be set per environment. Alembic must run against the hosted
database before the service starts.

Deployment is **not currently complete**. There is no committed hosting config,
CI/CD pipeline, production domain, object-storage adapter, or operational
runbook that proves a public deployment.

## 30. How to explain GLIDE to the panel

### Three-minute explanation

“GLIDE is a career-intelligence platform with an individual portal and an
organisation portal. An individual creates a profile or uploads a PDF/DOCX
resume. The backend extracts text, detects known skills, education, and
experience, and stores that evidence in PostgreSQL. A deterministic career
engine compares the evidence with a shared career taxonomy. It reports a match
score, a readiness estimate, and specific skill gaps. A recommendation engine
then ranks learning, certification, project, and next-action suggestions. The
market and forecast screens currently use clearly labelled reference data and a
transparent linear trend method, not live labour data. The organisation portal
uses separate authentication and presents anonymised capability/reference
indicators. The frontend is React/TypeScript/Vite, the backend is FastAPI, and
SQLAlchemy/Alembic manage PostgreSQL.”

### Five-minute technical explanation

Explain the request path: React page → API service → shared fetch client → JWT
Bearer request → FastAPI router → account dependency → SQLAlchemy session →
service → PostgreSQL → Pydantic response → page state. Then explain the resume
pipeline and the formulas for career matching and readiness. Emphasize that
spaCy is used for tokenisation/PhraseMatcher with a controlled taxonomy, while
education and experience use conservative regular expressions. Show that
recommendation weights are explicit heuristics and that source metadata marks
market/forecast/organisation data as reference or simulation.

### Ten-minute detailed explanation

Walk through one registration, one upload, one analysis, one career-readiness
request, one recommendation status update, and one market forecast. Show the
23-table ownership model, token version invalidation, owner-scoped query
predicates, Alembic revision chain, and tests. End with limitations: no live
provider, no trained ML/LLM, no real employees, no confidence intervals, and
production hardening still required.

## 31. Technology viva cheat sheet

| Question | Simple answer | GLIDE-specific answer |
| --- | --- | --- |
| What is React? | A library for building UI components. | It renders GLIDE pages, layouts, and the two portals. |
| Why TypeScript? | JavaScript with static types. | It checks frontend service and component code before Vite builds. |
| What is Vite? | A frontend dev server/bundler. | It runs the existing UI locally and creates the browser bundle. |
| What is FastAPI? | A typed Python web framework. | It exposes `/health` and `/api/v1` routes with dependencies/OpenAPI. |
| What is PostgreSQL? | A relational database. | It stores account, evidence, taxonomy, recommendations, and labelled signals. |
| What is SQLAlchemy? | A Python ORM/SQL toolkit. | It maps the 23 model tables and creates request sessions. |
| What is Alembic? | A database migration tool. | It applies ordered schema revisions and checks model metadata. |
| What is Pydantic? | Typed validation/serialization. | It validates request bodies/query values and shapes API responses. |
| What is spaCy? | An NLP toolkit. | GLIDE uses `blank("en")` tokenisation and PhraseMatcher, not a downloaded model. |
| What is NLP? | Processing human language with software. | GLIDE extracts known skills and conservative education/experience evidence. |
| What is Argon2? | A password hashing algorithm. | `argon2-cffi` hashes passwords; plaintext is never stored. |
| What is JWT? | A signed bearer-token format. | Claims identify UUID, portal account type, token version, issued-at, and expiry. |
| What is REST API? | Resource-oriented HTTP endpoints. | React calls versioned FastAPI routes with JSON/multipart and bearer auth. |
| What is Recharts? | A React chart library. | It renders readiness, demand, forecast, and organisation trends. |
| What is MapLibre? | An open map renderer. | Market Intelligence uses `react-map-gl/maplibre`; it is visualisation, not market data. |
| What is SHA-256? | A cryptographic digest. | GLIDE hashes uploaded bytes to deduplicate a profile’s identical resumes. |

## 32. Project-specific viva questions

### Why this project?

**Short:** Career evidence is fragmented; GLIDE turns it into explainable next
actions.

**Deeper:** The system joins profile/resume evidence, shared career
requirements, readiness, gaps, recommendations, and contextual signals while
keeping claims labelled as evidence, estimate, or reference data.

### Why FastAPI?

**Short:** It gives typed Python routes, validation, dependency injection, and
OpenAPI quickly.

**Deeper:** Those features support thin routers, reusable account/DB
dependencies, Pydantic contracts, and a clear path for future provider services.

### Why PostgreSQL and SQLAlchemy?

**Short:** GLIDE has relational ownership and many-to-many career/skill data.

**Deeper:** Foreign keys, unique constraints, JSONB provenance, indexes, and
transactions are more suitable than a document-only or SQLite substitute for
this system of record.

### Why spaCy and NLP?

**Short:** spaCy provides reliable tokenisation and phrase matching without a
large model download.

**Deeper:** The current taxonomy/alias approach is reproducible and explainable
for a partial implementation. It intentionally does not claim semantic ML.

### How does resume analysis work?

**Short:** Validate → store → extract text → normalize sections → match skills
and conservative education/experience patterns → persist evidence.

**Deeper:** PDF uses pypdf, DOCX uses python-docx, storage uses generated keys
and SHA-256, and explicit analysis updates the `ResumeAnalysis` JSON payload and
owned profile associations.

### How are skills extracted?

**Short:** `PhraseMatcher` checks canonical skill names and aliases against a
controlled taxonomy.

**Deeper:** Matches are normalized, deduplicated by canonical name, categorized,
given an evidence span and heuristic confidence, then associated to canonical
database `Skill` rows.

### How is career matching calculated?

**Short:** A weighted score combines skill, education, experience, interest, and
target alignment.

**Deeper:** The weights are 50/15/15/10/10 percent; skill requirements also
weight required/optional and importance. The result is a deterministic estimate
with matched/missing skills and explanation.

### How is readiness calculated?

**Short:** It measures preparedness for one career, not hiring probability.

**Deeper:** Required skill coverage is 45%, proficiency 20%, education 15%,
experience 15%, and evidence 5%.

### What is a skill gap?

**Short:** A required or useful career skill missing or below target level.

**Deeper:** The engine maps discrete levels to scores, subtracts current from
target when reported, uses `null` for unknown proficiency, and assigns priority
from requirement type/importance/order.

### How do recommendations work?

**Short:** The engine ranks observed gaps and maps them to controlled learning,
certification, project, and next-move references.

**Deeper:** It uses 35% gap severity, 25% career importance, 20% blocker, 10%
prerequisite, and 10% current proficiency, then persists profile-owned rows and
supports five lifecycle statuses.

### How does forecasting work?

**Short:** It validates contiguous reference history and extrapolates a linear
trend.

**Deeper:** It needs at least three monthly points, resolves duplicates, rejects
gaps, predicts 0–100 indexes, and returns null confidence intervals because no
statistical forecasting library is used.

### Is market data real?

**Short:** No. Current market outputs are labelled reference/simulation data.

**Deeper:** PostgreSQL stores controlled seeds with source/provenance metadata;
the provider protocol leaves room for future live/open providers.

### How do you prevent fake recommendations?

**Short:** Recommendations are labelled guidance, not guaranteed outcomes.

**Deeper:** They derive from profile evidence and taxonomy requirements, include
reasons/impact/reference flags, and do not claim that a course or action ensures
employment.

### How is authentication implemented?

**Short:** Argon2-hashed passwords plus signed, expiring JWT bearer tokens.

**Deeper:** Tokens contain account UUID/type/version and protected dependencies
load the matching account table and verify active state and token version.

### How are passwords protected?

**Short:** Only Argon2 hashes are stored.

**Deeper:** Verification catches malformed/mismatched hashes without exposing
hash details, and response models do not include password fields.

### How does JWT work here?

**Short:** The server signs claims; the client sends the token in Authorization.

**Deeper:** Each request decodes required claims, validates expiry/signature/type,
loads the UUID account, and checks `ver` against the database.

### How do you prevent IDOR?

**Short:** Every protected query includes the authenticated owner.

**Deeper:** Resource IDs alone are insufficient; cross-account IDs return 404,
and account-type dependencies prevent portal crossover.

### How do Individual and Organisation accounts differ?

**Short:** They have separate tables, token contexts, dependencies, and route
groups.

**Deeper:** Individual routes expose profile evidence/career guidance; organisation
routes expose contextual reference capability/demand views. There is no shared
employee directory in the current schema.

### What are the limitations?

**Short:** Deterministic reference data and heuristics are not live or trained AI.

**Deeper:** NLP is taxonomy-based, forecast confidence is unavailable, workforce
data is simulated, several UI features are local-only, and production security/
operations remain.

### What would you improve next?

**Short:** Add verified providers, stronger NLP/ML evaluation, production
hardening, and real organisation data governance.

**Deeper:** First add privacy/retention/security operations and provider
contracts, then evaluate models with labelled data and backtesting before making
stronger career/market claims.

### Why is the system career-agnostic?

**Short:** It matches evidence against a shared taxonomy instead of hardcoding
one profession.

**Deeper:** Career domains, careers, skills, and requirements are data rows, so
new domains can be seeded without changing the extraction/scoring algorithms.

## 33. TOP FILES I MUST UNDERSTAND FOR MY PRESENTATION

### LEVEL 1 — MUST KNOW

1. `backend/app/main.py` — `app`, CORS, health routes, router registration.
2. `backend/app/core/config.py` — `Settings`, environment values, CORS origins,
   storage limits.
3. `backend/app/core/security.py` — Argon2, JWT claims, decoding, token version.
4. `backend/app/api/dependencies.py` — portal type and account ownership gate.
5. `backend/app/api/v1/routers/auth.py` — registration, login, session, logout.
6. `backend/app/services/resume/storage.py` — file validation, size, signature,
   SHA-256, generated storage key.
7. `backend/app/services/resume/parser.py` — PDF/DOCX extraction and sections.
8. `backend/app/services/nlp/pipeline.py` and `skill_extractor.py` — actual
   spaCy/taxonomy pipeline.
9. `backend/app/services/career/engine.py` — match/readiness/gap formulas.
10. `backend/app/services/recommendations/recommendation_engine.py` — ranking,
    persistence, lifecycle.
11. `backend/app/services/forecasting/forecast_service.py` and
    `validation.py` — linear reference forecast and limitations.
12. `backend/app/services/organisation/service.py` — scenario/reference
    organisation intelligence and privacy boundary.
13. `frontend/src/App.tsx` — routes and portal guards.
14. `frontend/src/lib/api/client.ts` and `frontend/src/lib/auth.tsx` — real
    Pass 11 integration and token separation.

### LEVEL 2 — SHOULD KNOW

1. `backend/app/db/base.py`, `session.py`, `dependencies.py` — DB boundary.
2. `backend/app/models/individual.py`, `career.py`, `resume.py`, `learning.py`,
   `market.py`, `organisation.py` — entity relationships.
3. `backend/migrations/env.py` and latest revision — Alembic metadata/history.
4. `backend/app/api/v1/routers/career.py`, `recommendations.py`, `market.py`,
   `organisation.py` — HTTP/service mapping.
5. `frontend/src/lib/api/services/careerService.ts`, `resumeService.ts`,
   `marketService.ts`, `organisationService.ts` — endpoint adapters.
6. `frontend/src/pages/ResumeIntelligence.tsx`, `CareerReadiness.tsx`,
   `SkillIntelligence.tsx`, `MarketIntelligence.tsx` — primary individual flow.
7. `frontend/src/pages/org/OrgDashboard.tsx`, `TalentIntelligence.tsx`,
   `TalentGapRadar.tsx` — primary organisation flow.

### LEVEL 3 — NICE TO KNOW

1. `backend/app/services/*/reference_data.py` — seed catalogs and signal values.
2. `backend/app/schemas/*.py` — exact response field aliases.
3. `frontend/src/lib/data/*.ts` — local UI/demo state helpers.
4. `frontend/src/components/effects/*` and motion components — visual effects.
5. `docs/API_CONTRACT.md`, `docs/BACKEND_ARCHITECTURE.md`, and this document —
   intended boundaries and current-source discrepancies.

## 34. Final one-page summary

**GLIDE purpose:** turn individual career evidence into explainable match,
readiness, gap, and next-action guidance, while offering an organisation view of
reference capability and demand signals.

**Architecture:** React/TypeScript/Vite frontend → shared fetch API client →
FastAPI `/api/v1` → typed dependencies/schemas → domain services → SQLAlchemy
sessions/models → PostgreSQL. Resume bytes use configured local storage and
PDF/DOCX parsers.

**Frontend:** React 19, TypeScript, Vite, Tailwind 4, React Router, Lucide,
Framer Motion, Recharts, MapLibre. The API client supports separate individual
and organisation bearer tokens. Several UI features remain local/demo state.

**Backend:** FastAPI, Uvicorn, Pydantic, pydantic-settings, SQLAlchemy 2.x,
psycopg, Alembic, Argon2, PyJWT, pypdf, python-docx, spaCy, pytest.

**Database:** PostgreSQL with 23 registered tables covering accounts, profiles,
resume/analysis, skills, careers, recommendations, market signals, forecasts'
reference history, and organisation profiles. Alembic manages ordered revisions.

**NLP:** `spacy.blank("en")` tokenisation plus PhraseMatcher against a
career-agnostic canonical taxonomy and aliases. Education/experience use
conservative regex extraction. No trained ML, transformer, or LLM is used.

**Career engine:** deterministic weighted match score: skill 50%, education 15%,
experience 15%, interest 10%, target 10%. Readiness: required coverage 45%,
proficiency 20%, education 15%, experience 15%, evidence 5%. Skill gaps compare
discrete current/target levels and assign priority.

**Recommendation engine:** central context and deterministic ranking: gap
severity 35%, career importance 25%, readiness blocker 20%, prerequisite 10%,
current proficiency 10%. Outputs persist with recommended/saved/started/
completed/dismissed lifecycle statuses. Catalog entries are reference data.

**Market intelligence:** PostgreSQL-controlled, explicitly labelled reference/
simulation signals with location normalization, including Bangalore → Bengaluru.
No live labour-market provider is connected.

**Forecasting:** validated contiguous monthly reference history plus OLS linear
trend extrapolation; no ARIMA/statsmodels and no confidence intervals.

**Organisation intelligence:** separate organisation account/profile and JWT
boundary; deterministic scenario/reference capability, role, future-skill,
workforce, and gap views. No employee-level data exists in the schema.

**Security:** Argon2 password hashes, JWT expiry/signature/type/version checks,
logout token-version invalidation, owner-scoped queries, portal isolation,
Pydantic validation, upload MIME/signature/size checks, SHA-256 deduplication,
environment secrets, and configurable CORS.

**APIs:** 60 current OpenAPI paths including health, auth, profile CRUD, resume,
career, recommendations, market/forecast, and organisation routes. Legacy
planning routes and response-envelope claims should not be presented as live
unless registered in the current OpenAPI.

**Current limitations:** reference rather than live market data; lightweight
English NLP; deterministic heuristics rather than trained prediction; simulated
organisation workforce indicators; synchronous resume processing; no rate
limiting/production operations; and some UI-only local features.

**Current overall status:** a working, tested partial vertical slice with real
local PostgreSQL/API integration and explicit reference-data boundaries—not a
production AI/forecasting platform.

## Audit validation and discrepancies

### Repository facts verified for this report

- `backend/app` contains 94 Python files; `backend/tests` contains 12 Python test
  modules; `frontend/src` contains 67 TypeScript/TSX/CSS source files.
- `Base.metadata.tables` contains 23 tables after importing `app.models`.
- `app.openapi()["paths"]` contains 60 registered paths.
- Source enumeration contains 45 `test_*` functions.
- Backend imports and FastAPI OpenAPI generation succeeded in the inspection
  interpreter without opening a database connection.
- Installed package versions observed included SQLAlchemy 2.0.52, psycopg 3.3.5,
  FastAPI 0.141.1, Alembic 1.20.0, pydantic-settings 2.15.0, argon2-cffi
  25.1.0, PyJWT 2.14.0, pypdf 6.18.1, python-docx 1.2.0, spaCy 3.8.16,
  pytest 8.4.2, and httpx 0.28.1; all satisfy the current requirement ranges.
- The established local PostgreSQL validation context reported `45 passed,
  63 warnings`, Alembic `f29a6c7d8e90 (head)`, no pending upgrade operations,
  and successful upgrade-to-head. The current restricted inspection shell could
  not re-open localhost:5432 because loopback access is blocked by the sandbox;
  that restriction is not evidence that the configured local PostgreSQL service
  is down.

### Documentation/source discrepancies

1. `docs/API_CONTRACT.md` still calls the backend “future” and describes a
   consistent `{error: {code, message}}` envelope that the live routers do not
   consistently emit. It also lists reserved `/intelligence/career/*` shapes
   that are not registered in the current OpenAPI.
2. `docs/BACKEND_ARCHITECTURE.md` says frontend integration remains deferred,
   but Pass 11 added real frontend API services and route-page calls.
3. Root `README.md` still says market forecasting and organisation intelligence
   remain future work, although Passes 9–10 are implemented as reference/
   simulation layers.
4. `ARCHITECTURE.md` describes React Hook Form, Zod, TanStack Query hooks,
   broader provider/repository boundaries, and future ML libraries; current
   source confirms the packages/configuration but not those runtime usages.
5. Some frontend copy says “live market signals,” “advanced LLMs,” or “AI
   Copilot,” while the actual current backend reference implementation is
   deterministic and simulation/reference-labelled. Presentation language must
   follow source behavior.
6. `CareerReadinessSnapshot` is modelled and migrated, but current career
   calculation code returns live deterministic results and does not persist a
   snapshot on every request.

These discrepancies were recorded in this analysis only. No source or prior
documentation was modified.
