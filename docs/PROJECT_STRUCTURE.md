# Project structure

```text
GLIDE/
├── backend/
│   ├── app/
│   │   ├── main.py              Application entry point
│   │   ├── api/
│   │   │   ├── dependencies.py  Finds the signed-in account
│   │   │   └── v1/routers/      One file per feature area
│   │   ├── core/                Settings, password and token helpers
│   │   ├── db/                  Database engine and sessions
│   │   ├── models/              Database tables
│   │   ├── schemas/             Request and response shapes
│   │   └── services/            Business rules, one folder per feature
│   ├── migrations/versions/     Database changes, applied in order
│   └── tests/                   Backend tests and synthetic resumes
├── frontend/
│   ├── e2e/                     Browser tests
│   ├── tests/                   Unit tests
│   └── src/
│       ├── App.tsx              Routes and route guards
│       ├── pages/               One component per screen
│       │   ├── public/          Landing, login, published portfolio
│       │   ├── individual/      Individual portal
│       │   └── organisation/    Organisation portal
│       ├── features/            Parts used by one feature
│       ├── components/          Parts shared by many screens
│       ├── layouts/             Sidebar and header for each portal
│       ├── lib/api/             API client and one service per area
│       ├── lib/data/            Copilot rules and fixed lists
│       └── types/               Shared TypeScript types
├── scripts/                     Start and stop scripts for macOS
└── docs/                        Documentation
```

`data/`, `ml/` and `tests/` at the top level are empty placeholders from the
first plan, and `routers/users.py` has no endpoints yet.

## Backend services

| Folder | Purpose |
| --- | --- |
| `authentication` | Registration, sign-in, sign-out |
| `career` | Career catalogue, name matching, match, readiness and gaps |
| `certifications` | Curated links to official certification pages |
| `forecasting` | Linear trend over reference history |
| `institution` | College programmes, group results and analysis |
| `learning` | List of free courses |
| `market` | Locations, market signals and providers |
| `nlp` | Skill, education and experience extraction |
| `organisation` | Organisation insights |
| `portfolio` | Portfolio items and publishing |
| `recommendations` | Learning, projects, pathways, next best move |
| `resume` | Upload, text extraction and ATS export |
| `simulator` | What-if scenarios |

## Following a request

To see how a feature works, read it in this order. For ATS export:

1. `frontend/src/features/resume/AtsResumeBuilder.tsx`: the screen
2. `frontend/src/lib/api/services/atsResumeService.ts`: the API call
3. `backend/app/api/v1/routers/resume.py`: the endpoint
4. `backend/app/services/resume/ats_service.py`: the work
5. `backend/tests/test_ats_resume.py`: the expected behaviour
