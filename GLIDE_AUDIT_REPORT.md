# GLIDE engineering report

Date: 22 December 2026. Nothing has been committed, pushed or published.

## A. Audit: main problems found

| Problem | Result |
| --- | --- |
| "Generate ATS Optimized Version" did nothing | Built and tested |
| Portfolio lived only in the browser and showed samples as real work | Moved to the account; samples are labelled |
| One fixed, fake portfolio address for everyone | Removed; each portfolio has its own address |
| Stop GLIDE could stop a database it had not started | Stops only what GLIDE started |
| Running `pytest` used the real database | Tests use a separate database and refuse any other |
| Accent colours were defined in a form the browser ignored | Five colour definitions corrected |
| Organisations could only use eight cities | Any city works; cities without data say so |
| No certifications for an entry-level Data Scientist | Three added from official pages |
| Copilot answered before its data had loaded | It now waits |
| Text described rule-based features as predictive or LLM-powered | Corrected |
| Packages with known security advisories | Updated within the same major versions |

### Found in the final review and fixed

| Problem | Result |
| --- | --- |
| For a resume without a work section, skills, degrees and languages could be read as jobs, and these could reach the ATS resume | Such text is no longer read as work history, and the export ignores detected records |
| The ATS resume could print the internal text `source=resume:nlp` | Removed |
| A resume line holding only a bullet stopped the analysis | Fixed |
| "Curriculum Vitae" at the top was used as the person's name | Fixed |
| `%` or `_` in a city name could match a different city | Exact match only |
| A rejected production setting could be printed at startup, including secrets | Values are no longer printed |
| The landing page showed invented figures, a version badge and fake "live" events | Labelled as example data, or replaced with feature names |
| Older documents described the frontend as not connected and listed an error format the API does not use | Corrected |
| Minimum versions allowed releases of `pypdf` and `PyJWT` with known advisories | Minimums raised |

### Found with synthetic accounts and resumes

Twenty-four more problems were fixed. They are listed in the
[synthetic test report](docs/SYNTHETIC_TEST_REPORT.md).

## B. Implementation

- **ATS resume:** draft, review, edit, then download as Word or PDF. It uses only
  the resume and profile, lists missing information and stores nothing.
- **Portfolio:** create, edit, preview, publish, share, update and unpublish.
  Older browser-only items can be copied to the account; the browser copy stays.
  Public GitHub repositories can be imported as drafts.
- **First migration:** `e5c1a7d93b42`, additive. It was rehearsed on a
  restored copy, including downgrade, and then applied. All 4,805 existing rows
  were identical before and after.
- **Colleges:** programmes, year groups, analysis with filters, and upload of group
  totals. Without uploaded results, a labelled demonstration is shown.
- **Goals and courses:** goals are saved to the account; 147 free courses are linked
  to skills.
- **Second migration:** `f6b2d8a40c17` adds six tables, 13 careers, 38 skills and 112
  requirements. It was rehearsed on a restored copy, then applied. All existing rows
  were identical before and after.
- **All fields of study:** migration `a7c4e9d21f58` adds 4 career fields, 64 careers, 96
  skills and 517 requirements, so GLIDE covers 102 careers from civil engineering to
  law, pharmacy, MBA, media and agriculture. Existing rows were not changed.
- **Certifications:** 137 entries from official pages, each with its own fit score.
- **Skill levels:** people record their own levels in the Skill Matrix.
- **Real figures:** migration `b8d5f0e36a79` adds placement results, readiness history
  and saved simulation results. Market pages use published Indian hiring figures.
- **Protection:** sign-in and sign-up limits, security headers, and
  `scripts/backup_database.py` for verified backups.
- **Forecast and programmes:** the dashboard forecast uses published city figures with a
  stated error. Migration `c9e6a1f47b80` allows programmes of one to five years.
- **Configuration:** a staging or production server refuses to start with
  development defaults.

### Visible design changes

Layout, sky background, type and spacing are unchanged. At the owner's request the
bright blue and purple accents became one calm navy, set in `src/index.css`. The
clearest example is the "Next Best Move" card on the dashboard. Pale neutral surfaces have
the same type of fault, but correcting them would change the look of most
screens, so they were left alone.

## C. Code quality

- Frontend pages are grouped by portal, and feature parts sit beside each other.
- Unused files, demo figures and packages were removed.
- Ruff and Prettier formatting is applied throughout.
- Documentation was written for a reader new to the project and checked against
  the code.
- The first planning documents moved to `docs/history`.

## D. Tests

Final run on the finished code, 22 December 2026.

| Suite | Tests | Passed | Failed |
| --- | --- | --- | --- |
| Backend | 260 | 260 | 0 |
| Frontend unit | 11 | 11 | 0 |
| Browser | 47 | 47 | 0 |

The backend suite also passed on a fresh install with the newest allowed package
versions. Types, lint, formatting, the production build and `alembic check` pass.

| Area | Where it is tested |
| --- | --- |
| Sign-in, tokens and separation of accounts | `test_auth.py`, `test_access_control.py`, `accounts.spec.ts` |
| Seven people and three organisations, whole portals | 11 browser tests in `acceptance.spec.ts` |
| Resume reading | `test_nlp.py`, `test_profiles_resume.py`, `test_resume_files.py` |
| ATS export | 16 backend, 3 browser |
| Portfolio | 18 backend, 3 browser |
| Career, recommendations, simulator | 23 backend tests in four files, plus browser tests in `career-tools.spec.ts` |
| Market and forecasts | 9 backend |
| Organisation portal | 7 backend, plus the page tests |
| Colleges, goals and free courses | `test_institution.py`, `test_goals_and_courses.py`, 5 browser tests in `institution.spec.ts` |
| Every page at desktop, tablet and phone size | 12 browser tests in `pages.spec.ts` |

Further checks on a running copy:

- **ATS:** five synthetic resumes and one extra student resume were uploaded, and
  each was downloaded as Word and PDF. The files were read back. No word was
  invented, no source text was lost, and both formats carry the same text.
- **Portfolio:** publish, update, address change, un-include, unpublish and access
  from a second account, an organisation and a signed-out visitor. The public
  reply holds no email, phone, resume, draft or account ID.
- **Setup guide:** followed on a clean copy of the files Git would upload, with an
  empty database.
- **Launcher:** started and stopped GLIDE without touching the running PostgreSQL.
- **Mentor checklist:** the demo steps for both portals were carried out in a browser
  with new accounts. This corrected two instructions in the checklist.

## E. Module status

| Module | Status |
| --- | --- |
| Accounts, onboarding, settings | Fully implemented and verified |
| Resume analysis and ATS export | Fully implemented and verified |
| Career match, readiness, gaps, roadmap | Fully implemented and verified |
| Career Simulator, Career Copilot | Fully implemented and verified; rule-based |
| Portfolio publishing | Fully implemented and verified locally |
| GitHub import | Implemented but partially verified: tested with simulated GitHub replies |
| Organisation portal | Fully implemented and verified, using simulated reference data |
| College analysis | Fully implemented and verified; real figures need group totals from the college |
| Goals and free courses | Fully implemented and verified |
| Market and forecasts | Published hiring figures for India; forecasts use reference data |
| Live job data (Adzuna) | Blocked by external dependency: needs an Adzuna account |
| Custom portfolio domains | Not implemented |
| Start and stop scripts | Fully implemented and verified |

## F. GitHub and mentor readiness

- Every file Git would upload was compared with the local secrets, account
  details and stored resume text, and searched for keys and tokens. Nothing
  private was found. Test passwords and example addresses are made up.
- The three commits on `main` contain no secret, resume, log or database file.
- Two local notes about a real account and resume are ignored by Git:
  `docs/PASS_12_2_MARKET_PROVIDER_PROFILE_TEST.md` and
  `docs/REAL_USER_ACCEPTANCE_TEST.md`.
- The local Python packages were upgraded on 22 December 2026. The backend and
  browser tests were run again afterwards and passed.
- `npm audit` reports no known vulnerabilities. `pip-audit` on the upgraded
  packages reports Pillow (no fixed version yet), and pytest and pip, which are not used
  while GLIDE serves users.
- The database was backed up before and after each migration. Each backup was
  restored to a temporary copy and compared; all were identical.
- For a mentor: start with the
  [mentor review checklist](docs/MENTOR_REVIEW_CHECKLIST.md).

## G. Remaining work

### Before publishing on GitHub

1. License: MIT, in `LICENSE`.
2. The author email stored in the three commits becomes public. Decide whether
   that is acceptable before the first push.
3. Push only the `main` branch, for example `git push origin main`. A local tool
   checkpoint (`refs/codex/...`) contains the two private notes, and
   `git push --mirror` would upload it.
4. Decide whether `backend/check_domains.py` and
   `backend/check_upload_response.py`, two small scratch scripts, belong in the
   repository.

### Before production

1. Deploy, following the checklist in `docs/SETUP_GUIDE.md`. GLIDE has only run
   on one computer.
2. Give resume files persistent, private storage.
3. Limit general request rates at the host; GLIDE limits sign-in and sign-up itself.
4. Schedule the backup script and add monitoring.
5. Install the packages fresh from `backend/requirements.txt`, and update Pillow
   when a version that fixes CVE-2026-137940 is released.

### Known limits

- Jobs that earlier versions detected in a resume are still in the profile
  records, and some may be wrong. They are not used in the ATS resume.
- Copilot chat history stays in the browser.
- The main JavaScript file is large (1.26 MB, 346 KB compressed).
- Not tested: Safari, Firefox, screen readers, heavy load, a deployed copy, live
  Adzuna data or GitHub import against the real GitHub service.
- Scoring weights are product decisions and have not been validated against real
  hiring outcomes.

## H. File changes

Compared with the last commit (`d4d2079`): 124 files created, 111 modified, 42 moved
and 11 deleted. Deleted files remain in the Git history and the backup.

**Written by the project owner before this work and kept:** `AGENTS.md` changes,
`backend/check_domains.py`, `backend/check_upload_response.py`,
`docs/GLIDE_CODEBASE_ANALYSIS.md` and the `docs/PASS_12_...` reports.

### Created

| Files | Why |
| --- | --- |
| `services/resume/ats_*.py`, `sections.py`, `schemas/ats_resume.py`; `features/resume/*`, `atsResumeService.ts`, `downloadFile.ts` | ATS resume export |
| `routers/portfolio.py`, `schemas/portfolio.py`, `services/portfolio/*`, migration `e5c1a7d93b42`; `features/portfolio/*`, `portfolioService.ts`, `PublicPortfolio.tsx` | Portfolio publishing |
| `services/institution/*`, `services/learning/*`, `models/institution.py`, `routers/{institution,goals}.py`, `schemas/{institution,goals,learning}.py`, `engineering_reference_data.py`, migration `f6b2d8a40c17`; `features/institution/*`, `FreeCourseList.tsx`, `{institution,goal}Service.ts` | Colleges, goals, free courses and engineering careers |
| `scripts/*.sh` | Safe start and stop |
| `backend/tests/{database,e2e_server,resume_samples,test_ats_resume,test_portfolio}.py`, `test_{institution,goals_and_courses,resume_files,access_control}.py`, `tests/fixtures/resumes/*`, `frontend/e2e/*`, `playwright.config.ts` | Tests, a separate test database and synthetic resumes |
| `docs/{ARCHITECTURE,PROJECT_STRUCTURE,API_DOCUMENTATION,DATABASE_SCHEMA,SETUP_GUIDE,TESTING_GUIDE,DEVELOPMENT_GUIDELINES,MENTOR_REVIEW_CHECKLIST,SYNTHETIC_TEST_REPORT}.md`, `docs/images`, `docs/history/README.md`, both `GLIDE_AUDIT_*.md` files | Documentation |
| `frontend/.prettierrc.json`, `.prettierignore`, `services/simulator/__init__.py` | Formatting rules and package file |

### Modified

| Files | Why |
| --- | --- |
| `backend/app/services/{nlp,resume,market,organisation,certifications,career,recommendations}` | Bug fixes listed in section A; formatting |
| `backend/app/core/config.py`, `requirements.txt` | Production checks and safer minimum versions |
| `backend/app/{models,schemas}`, `api` | Portfolio tables and new routes; formatting |
| Existing backend tests | Separate database and new regression tests |
| `frontend/src/lib/api/*`, `auth.tsx`, `App.tsx`, `layouts` | Timeouts, expired sessions, error messages, new routes |
| `frontend/src/index.css`, `components/*` | Accent colours, search, status text |
| `package.json`, `package-lock.json` | Test tools, security updates, unused packages removed |
| `README.md`, `docs/API_CONTRACT.md`, `BACKEND_ARCHITECTURE.md`, `DEVELOPMENT_PLAN.md`, `FRONTEND_API_INTEGRATION.md` and folder READMEs | Match the current system |

Many backend files changed only in formatting.

### Moved

| From | To |
| --- | --- |
| `frontend/src/pages/*.tsx` | `pages/public` and `pages/individual` |
| `frontend/src/pages/org/*` | `pages/organisation` |
| `features/profile/components/DashboardWidgets.tsx` | `features/dashboard` |
| `features/landing/components/LandingWidgets.tsx` | `features/landing` |
| `lib/types/domain.ts` | `types/domain.ts` |
| `services/simulator.py` | `services/simulator/service.py` |
| Six planning files in the project root | `docs/history`, unchanged |

### Deleted

| Files | Why |
| --- | --- |
| `App.css`, `assets/{hero.png,react.svg,vite.svg}`, `components/effects/GridOverlay.tsx`, `features/profile/components/SkillWidgets.tsx`, `lib/utils.ts` | Not used anywhere |
| `lib/data/{certifications,next-best-move,portfolio,simulator}.ts` | Demo data replaced by the API |
