# Mentor review checklist

A guided tour of about 20 minutes. Use a new account and the synthetic resumes
in `backend/tests/fixtures/resumes`, never a real resume.

## 1. Run GLIDE

- [ ] Follow the [setup guide](SETUP_GUIDE.md) once. On macOS, start later with
      `scripts/launch_glide.sh` and stop with `scripts/stop_glide.sh`.
- [ ] <http://localhost:8000/health> shows `"status":"ok"`.
- [ ] <http://localhost:5173> shows the landing page. Its product card is marked
      "Example data".

## 2. Individual portal

- [ ] **Launch Workspace > Continue as Individual > Create one**. Use an address
      such as `demo@example.test`.
- [ ] Complete onboarding and upload `data_analyst.docx`.
- [ ] In **Settings**, set **Location** to `Bengaluru` and **Target Role** to
      `Data Analyst`, then save. Market Pulse needs both.
- [ ] **Command Center**: readiness, career matches and skill gaps. Open a match
      to read why it was suggested.
- [ ] **Skill Matrix** and **Learning Roadmap**: what is missing and what to learn.
- [ ] **Market Pulse**: show the hiring figures for Bengaluru and open their source.
- [ ] **Career Simulator**: add a skill and choose **Run Simulation**. The real
      profile does not change.
- [ ] **AI Copilot**: ask "What should I learn next?" The answer uses the
      account's own results. In the Organisation portal, ask "How ready are final year
      CSE students?" and then "and third year?"

## 3. ATS resume export

- [ ] **Resume Intelligence > Generate ATS Optimized Version**.
- [ ] Read the list of missing information. GLIDE does not fill it in.
- [ ] Add a phone number and watch the preview change.
- [ ] **Download DOCX** and **Download PDF**, then open both.
- [ ] Reload the page. The phone number is gone, because drafts are not stored.

## 4. Portfolio publishing

- [ ] **Portfolio Studio > New Item**. Add a title and description, set the status
      to **Included on public page**, and choose **Save Changes**.
- [ ] Return to the portfolio and choose **Publish portfolio**.
- [ ] Open the link in a private browser window. It works without signing in and
      shows no email, phone or resume.
- [ ] Edit the item and refresh the private window to see the change.
- [ ] Choose **Unpublish**. The link now says the portfolio is not available.

A `localhost` link opens only on the same computer until GLIDE is deployed.

## 5. Organisation portal

- [ ] Sign out, then **Continue as Organisation > Create one** and complete
      onboarding with any city.
- [ ] Visit **Command Center**, **Talent Intelligence**, **Role Demand**,
      **Workforce Insights**, **Talent Gap Radar** and **Future Skill Signals**.
- [ ] Explain that these figures are simulated, except the published hiring figures
      on **Market Intelligence**. No employee data is collected.
- [ ] Open `/dashboard`. The organisation account cannot enter the Individual
      portal.

### College view

- [ ] Create another organisation account with the type **Institution**.
- [ ] In **College Settings**, enter an approximate number of students, choose **Add
      programme** (for example `Civil Engineering`, code `CV`) and **Save Programmes**.
- [ ] Open **Command Center** and change the **Programme** and **Year** filters.
- [ ] Open **Job Market**: city hiring, and placement results once they are entered.
- [ ] Point out the "Synthetic demonstration" notice. It stays until the college
      uploads its own group totals.

## 6. Explain the architecture

Use the diagram in [ARCHITECTURE.md](ARCHITECTURE.md).

1. The React website talks only to the FastAPI service. The service alone reads
   PostgreSQL.
2. Routers check the account, services hold the rules, and models describe the
   tables.
3. The owner always comes from the sign-in token, never from the browser.
4. Scores use fixed, documented weights, so every result can be explained and
   repeated.
5. To show one feature end to end, open the five files listed under "Following a
   request" in [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md).

## 7. Likely questions

| Question | Short answer |
| --- | --- |
| Is this machine learning? | No trained model. Text matching uses spaCy; scoring uses fixed rules; forecasts use a linear trend |
| Is the market data live? | No. It is labelled reference data. An Adzuna adapter exists but has not been tested with a real account |
| Are the student results real? | Only if the college uploads group totals. Otherwise they are a labelled demonstration |
| Is the score a hiring prediction? | No. It estimates how well a profile fits listed requirements |
| How is it tested? | Backend, unit and browser tests; see the [testing guide](TESTING_GUIDE.md) |
| What is left? | Section G of the [engineering report](../GLIDE_AUDIT_REPORT.md) |
