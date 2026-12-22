# Synthetic test report

Date: 22 December 2026. Every person, organisation and resume here is invented.
Tests ran on separate databases with `example.test` addresses and random
passwords that are not stored. No real account was used.

## Result

| Suite | Passed | Failed |
| --- | --- | --- |
| Backend | 260 | 0 |
| Browser | 47 | 0 |
| Frontend unit | 11 | 0 |

No finding is open.

## Individual accounts

Each person completed all steps below in a browser.

| Person | Resume | Target career | Career match | Readiness | First missing skills |
| --- | --- | --- | --- | --- | --- |
| AI/ML student | Word | AI/ML Engineer | 60 | 77 | Artificial Intelligence, Prompt Engineering |
| Data analyst | PDF | Data Analyst | 68 | 90 | Communication |
| Software developer | Word | Full-Stack Developer | 53 | 71 | Git, Node.js, HTML |
| Entry-level student | PDF | Data Scientist | 39 | 32 | Python, SQL, Data Analysis |
| Experienced job seeker | Word | Cloud Engineer | 51 | 59 | Cloud Computing, Problem Solving |
| Civil engineering student | Word | Structural Engineer | 46 | 51 | Finite Element Analysis, Problem Solving |
| MBA student | PDF | Brand Manager | 50 | 67 | Communication, Strategic Planning |

Scores are out of 100 and were recorded with the Word version of each resume. The
target career ranked first for six people. The experienced job seeker has eight
years in software, so Software Developer (53) ranks just above Cloud Engineer (51).

| Step | Result |
| --- | --- |
| Sign up and onboarding | Passed |
| Resume upload and skill extraction, with no invented skill level | Passed |
| Target career and location kept after a reload | Passed |
| Career Explorer, Skill Matrix and readiness | Passed after one fix |
| Skill level recorded, skill added and removed, kept after a reload | Passed |
| Certifications are real and have different scores | Passed |
| Learning recommendations | Passed |
| ATS resume as Word and PDF; both read back with the person's name, employer and skill | Passed |
| Simulation run, saved and still there after a reload | Passed |
| Copilot answer about the chosen career, and small talk | Passed |
| Published Bengaluru hiring figures and the person's own recorded progress | Passed |
| Portfolio item added, edited, published, visited signed out, unpublished | Passed |
| Sign out ends the session; signing in restores the profile | Passed |

Backend tests repeat the main steps for twelve backgrounds: civil and mechanical
engineering, MBA finance and marketing, commerce, law, pharmacy, architecture,
agriculture, journalism, hotel management and teaching. The target career ranked
first for each one, with free courses and at least five certifications.

![Dashboard of the synthetic civil engineering student](images/synthetic-individual.jpg)

## Organisation accounts

| Organisation | Type | Result |
| --- | --- | --- |
| Higher education institution | Institution | Passed |
| Engineering college | Institution | Passed |
| Technology company | Business | Passed after one fix |

Each one signed up, completed onboarding, opened all seven insight pages, changed
its location, reloaded, signed out and signed in again. The colleges also added
programmes.

Separate college tests cover ten programmes in 40 year groups adding up to exactly
3,500 students, filters by programme and year, agreement of figures between pages,
upload of group results, and refusal of files with student details or groups under
10 students.

![Command Center of a synthetic college](images/synthetic-college.jpg)

## Resumes

| Resume | Word | PDF |
| --- | --- | --- |
| AI/ML engineer | Passed | Passed |
| Data analyst | Passed | Passed |
| Software developer | Passed | Passed |
| Entry-level student | Passed | Passed |
| Experienced software engineer, three jobs with descriptions over several lines | Passed | Passed |
| Data science student | Passed | Passed |
| Civil engineering student | Passed | Passed |
| MBA student | Passed | Passed |
| Unusual formatting | Passed | Passed, with the limit below |
| Bullet-only experience | Passed; no job is invented | Passed; no job is invented |
| Incomplete, with missing sections | Passed | Passed |

Nine unreadable files were refused with a clear message: empty Word and PDF, damaged
Word and PDF, plain text named as Word or PDF, a ZIP named as PDF, `.txt` and `.exe`.

## Security

| Check | Result |
| --- | --- |
| Every protected endpoint refuses a missing or invalid token | Passed |
| Individual tokens are refused by the Organisation portal, and the reverse | Passed |
| Expired, forged, altered and unsigned tokens are refused | Passed |
| Signing out ends earlier sessions | Passed |
| Another account's profile, resume, portfolio, goal or scenario cannot be read or changed | Passed |
| Public portfolio shows no email address or other contact details | Passed |
| A college's setup and results are not visible to other organisations | Passed |

## Bugs found and fixed

| Problem | Fix |
| --- | --- |
| A college's Settings showed "Business", and saving would have changed its type | The organisation type is now returned and kept |
| Bullets wrapped over several lines were saved as jobs | Undated bullets and sentence fragments are ignored |
| "College of Engineering" and similar names were cut short | The full name is kept |
| Tabs and unusual bullet characters broke resume lines | Converted before reading |
| `scikit-learn` and Communication were not recognised | Recognised; Communication only when listed as a skill |
| C, C++ and C# were treated as one skill | Kept apart |
| Onboarding let an organisation continue without an industry, and Settings then refused to save | Industry, city and name are now needed to continue |
| Skill Matrix could leave out skills the target career needs, such as React | Between equal levels, needed skills come first |
| A college letterhead was printed as the person's name in the ATS resume, and a qualifications table was read in the wrong order | The account name is looked for first; each qualification is its own entry |
| The dashboard and Pathways could name a skill with an unknown level as the largest gap, before a missing one | Missing required skills come first |
| Saving Settings could overwrite the degree with the field of study | Each is saved in its own field |
| A suitable degree earned only part of the education score, because every listed field was expected | One matching field of study is enough |
| Work experience was compared by single words, ignoring years and duties | Job title, duties and length now count; unrelated work never lowers the score |
| A role with its dates on the next line could be saved twice, and duties ending in a full stop were lost | Read once, with all duties |
| Skill levels could not be recorded, so every skill stayed "Level not recorded" | Levels, new skills and removal are in the Skill Matrix |
| Every certification showed the person's overall readiness, and some careers got made-up "GLIDE" certificates | Each has its own fit score; all come from official pages |
| Suggestions assumed technology: Python projects, a mechanical design review for all engineers, "UI/UX" labels | Suggestions fit the person's own field |
| Analytics showed the same invented "Skill Growth" for everyone | It shows recorded scores of the person's own profile |
| Skills in one category all had the same market value | Published Indian hiring figures replaced them |
| A college saw the market of the education industry | It sees the fields its programmes lead to |
| Scores took over 130 ms to calculate for people with work experience | A language tool was rebuilt for every job; it is now built once (about 40 ms) |
| A PDF job without a separator was not saved | It is split after the job title |
| AWS did not count towards Cloud Computing | Tools count partly towards their wider skill |
| Target Role in Settings gave no hint about available careers | It now suggests them |

## Open findings

None from these scenarios.

Not tested: Safari, Firefox, screen readers, heavy load, a deployed copy, live job
data and the real GitHub service.

## Real accounts

The real database was compared before and after the synthetic tests with a checksum
of every table. Nothing changed.

## Repeat the tests

See the [testing guide](TESTING_GUIDE.md). The browser scenarios are in
`frontend/e2e/acceptance.spec.ts`.
