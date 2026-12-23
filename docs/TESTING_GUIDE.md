# Testing guide

Tests use made-up people, reserved `example.test` addresses and synthetic
resumes. They never use the development database.

| Suite | Command | Folder |
| --- | --- | --- |
| Backend | `python3 -m pytest -q` | `backend/` |
| Frontend unit | `npm test` | `frontend/` |
| Browser | `npm run test:e2e` | `frontend/` |
| Types, lint, format, build | `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run build` | `frontend/` |
| Migrations match models | `alembic check` | `backend/` |

## Test databases

`backend/tests/database.py` creates a separate database named after the
development one with `_test` added, such as `glide_test`. It refuses any
database whose name does not end in `_test`. Set `TEST_DATABASE_URL` to choose
another one. Your PostgreSQL user must be allowed to create databases.

Browser tests use their own database (`glide_e2e_test`) and ports 8001 and 5174.
Stop GLIDE first with `scripts/stop_glide.sh`, because Vite runs only one
development server for a project. Set `GLIDE_PYTHON` if the backend packages
are not in the default `python3`.

## What the browser tests cover

| File | Behaviour |
| --- | --- |
| `acceptance.spec.ts` | Seven people and three organisations, each through a whole portal |
| `accounts.spec.ts` | Sign-up, onboarding with a resume upload, sign-out, settings, separation between accounts |
| `ats-resume.spec.ts` | Generate, edit and download an ATS resume |
| `career-tools.spec.ts` | Simulator, Copilot, skill levels, certifications, landing page |
| `institution.spec.ts` | College setup, filters, group results, goals, free courses and the Organisation Copilot |
| `portfolio.spec.ts` | Create, publish, visit while signed out, unpublish, import |
| `pages.spec.ts` | Every page on desktop, tablet and phone: no errors, failed requests or sideways scrolling |

## Synthetic resumes

`backend/tests/resume_samples.py` defines eleven invented resumes: AI/ML
engineer, data analyst, software developer, entry-level student, experienced
engineer, data science student, civil engineering student, MBA student, unusual formatting, bullet-only experience and an
incomplete resume. Word and PDF versions are in `backend/tests/fixtures/resumes`.
Unreadable files (empty, damaged, wrong type) are made inside
`test_resume_files.py`.

Results of the full synthetic run are in
[SYNTHETIC_TEST_REPORT.md](SYNTHETIC_TEST_REPORT.md).

## Adding a test

- Backend: use the `auth_fixture` fixture, which provides two individuals and two
  organisations. For any new record type, check that account B cannot read or
  change account A's record.
- Browser: create accounts with `e2e/support/accounts.ts` and find elements by
  their visible name or label.
