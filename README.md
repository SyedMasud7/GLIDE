# GLIDE

GLIDE is a career and local business intelligence platform. It turns a person's
education, skills and resume into explainable career matches, a readiness
estimate and a learning plan. Organisations get a separate portal with demand
and talent-gap views.

It is built for any field of study, not only software roles. The catalogue has 102
careers in 15 fields, including engineering, business, finance, law, healthcare,
science, teaching, design, media, hospitality and agriculture.

## What it does

**Individual portal**

- Reads a PDF or Word resume and extracts skills, education and experience.
- Scores career matches and readiness with a documented, repeatable formula.
- Shows skill gaps, a roadmap, projects, certifications and a next best move.
- Lets people record their own skill levels.
- Links skills to free courses from official providers.
- Keeps goals and milestones in the account.
- Simulates "what if I learn this?" without changing the real profile.
- Builds an ATS-friendly resume to review, edit and download as Word or PDF.
- Publishes a portfolio at its own address, which can be taken down any time.

**Organisation portal**

- Command Center, Talent Intelligence, Role and Skill Demand, Workforce
  Insights, Future Skill Signals and Talent Gap Radar.
- Colleges can add their programmes and student numbers, then compare skills and
  readiness by programme and year. They can upload group totals; student details
  are refused.

## What is real and what is simulated

| Area | Source |
| --- | --- |
| Profile, resume, portfolio, scenarios | Real data entered by the signed-in user |
| Career match, readiness, recommendations | Fixed rules over that data. No trained model and no LLM |
| Copilot in both portals | A small classifier trained on example questions finds the topic; fixed rules write the answer from the account's own data. No LLM |
| Hiring in your city, fields and skills | Published figures from the Naukri JobSpeak report, updated by hand |
| College placement results | Totals the college enters from its own published records |
| Six-month hiring forecast | Calculated from those published city figures; its usual error is shown |
| Older demand indexes, organisation skill levels | Reference data written for this project, labelled as simulated in the app |
| College analysis | Group totals uploaded by the college, or a demonstration labelled as synthetic |
| Free courses | Hand-checked links, last reviewed on 22 December 2026 |
| Certifications | Hand-checked links to official provider pages; prices are not live |

A readiness score is an estimate based on a profile. It does not predict or
guarantee employment.

## Technology

| Layer | Tools |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Recharts, MapLibre |
| Backend | Python, FastAPI, SQLAlchemy, Alembic, Pydantic |
| Database | PostgreSQL |
| Text processing | spaCy phrase matching, pypdf, python-docx, reportlab |
| Tests | pytest, Node test runner, Playwright |

## Quick start

You need Python 3.13, Node.js 24 and PostgreSQL. Full steps, including the
database, are in the [setup guide](docs/SETUP_GUIDE.md).

```sh
# Terminal 1: API on port 8000
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # then set DATABASE_URL and SECRET_KEY
alembic upgrade head
uvicorn app.main:app --reload
```

```sh
# Terminal 2: website on port 5173
cd frontend
npm ci
cp .env.example .env
npm run dev
```

Open <http://localhost:5173>. Interactive API documentation is at
<http://localhost:8000/docs>.

## Documentation

| Document | Read it for |
| --- | --- |
| [Architecture](docs/ARCHITECTURE.md) | How the parts fit together, with diagrams |
| [Project structure](docs/PROJECT_STRUCTURE.md) | Where to find things |
| [API documentation](docs/API_DOCUMENTATION.md) | Every endpoint |
| [Database schema](docs/DATABASE_SCHEMA.md) | Tables and relationships |
| [Setup guide](docs/SETUP_GUIDE.md) | Installation, configuration and deployment |
| [Testing guide](docs/TESTING_GUIDE.md) | Running and writing tests |
| [Development guidelines](docs/DEVELOPMENT_GUIDELINES.md) | Coding rules and workflow |
| [Mentor review checklist](docs/MENTOR_REVIEW_CHECKLIST.md) | A guided demonstration |

## Known limits

- Organisation skill figures are simulated until a live provider
  is configured.
- Copilot chat history is kept in the browser, not in the account.
- Custom domains for portfolios are not available.
- Uploaded resumes are stored on the server's disk, so hosting needs a
  persistent disk or an object-storage adapter.

## Credits

Designed and developed by Syed Masud. Project teammate: Ullas K Gowda. Department of
Artificial Intelligence and Data Science, Global Academy of Technology, Bengaluru.

## License

[MIT](LICENSE). The hiring figures from Naukri JobSpeak, the linked courses and
certifications, and the libraries GLIDE uses keep their own terms.
