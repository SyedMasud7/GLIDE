import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import {
  API_URL,
  authHeader,
  createAccountInBrowser,
  createInstitution,
  createJobSeeker,
  createOrganisation,
  resumePath,
  signIn,
} from "./support/accounts";

// Seven invented people with different goals. Each one goes through the whole Individual portal.
const PEOPLE = [
  {
    label: "AI and ML student",
    name: "Asha Example",
    journey: "I know my target career",
    major: "Computer Science",
    resume: resumePath("ai_ml_engineer"),
    skills: ["Python", "Machine Learning", "NLP", "SQL"],
    target: "AI/ML Engineer",
    employer: "Sample Analytics Labs",
    learn: "Computer Vision",
  },
  {
    label: "Data analyst",
    name: "Ravi Sample",
    journey: "I know my target career",
    major: "Business Analytics",
    resume: resumePath("data_analyst", "pdf"),
    skills: ["SQL", "Tableau", "Excel"],
    target: "Data Analyst",
    employer: "Example Retail Company",
    learn: "Python",
  },
  {
    label: "Software developer",
    name: "Meera Placeholder",
    journey: "I'm changing careers",
    major: "Information Science",
    resume: resumePath("software_developer"),
    skills: ["React", "TypeScript", "JavaScript", "Python", "REST APIs"],
    target: "Full Stack Developer",
    employer: "Example Software House",
    learn: "Docker",
  },
  {
    label: "Entry-level student",
    name: "Kiran Testperson",
    journey: "I have little/no experience",
    major: "Statistics",
    resume: resumePath("entry_level_student", "pdf"),
    skills: ["Statistics", "Excel", "Communication"],
    target: "Data Scientist",
    employer: "Example Community Library",
    learn: "Python",
  },
  {
    label: "Experienced job seeker",
    name: "Devika Fictional",
    journey: "I know my target career",
    major: "Computer Science",
    resume: resumePath("experienced_engineer"),
    skills: ["Docker", "Java", "Kubernetes", "AWS"],
    target: "Cloud Engineer",
    employer: "Sample Payments Platform",
    learn: "Automation",
  },
  {
    label: "Civil engineering student",
    name: "Farhan Pretend",
    journey: "I have little/no experience",
    major: "B.E. Civil Engineering",
    domain: "Engineering",
    resume: resumePath("civil_engineer"),
    skills: ["AutoCAD", "Structural Analysis", "Surveying"],
    target: "Structural Engineer",
    employer: "Sample Constructions",
    learn: "Finite Element Analysis",
  },
  {
    label: "MBA student",
    name: "Lavanya Madeup",
    journey: "I know my target career",
    major: "MBA Marketing",
    domain: "Marketing & Sales",
    resume: resumePath("mba_marketing", "pdf"),
    skills: ["Market Research", "Brand Management", "Negotiation"],
    target: "Brand Manager",
    employer: "Example Foods",
    learn: "Strategic Planning",
  },
];

const openPage = (page: Page, name: string) => page.getByRole("link", { name, exact: true }).first().click();

for (const person of PEOPLE)
  test(`${person.label} completes the Individual portal`, async ({ page, browser, request }) => {
    test.setTimeout(60_000);
    page.setDefaultTimeout(10_000);
    const { email, password } = await createAccountInBrowser(page, "Individual");
    const token = () => page.evaluate(() => localStorage.getItem("glide_access_token_individual") ?? "");
    const getJson = async (path: string) =>
      (
        await request.get(`${API_URL}${path}`, { headers: { Authorization: `Bearer ${await token()}` } })
      ).json();

    await test.step("onboarding and resume upload", async () => {
      await page.getByPlaceholder("e.g. Jane Doe").fill(person.name);
      await page.getByRole("button", { name: "Continue" }).click();
      await page.getByText(person.journey).click();
      await page.getByPlaceholder("e.g. Civil Engineering, MBA, B.Com").fill(person.major);
      await page.getByRole("button", { name: "Continue" }).click();
      await page.getByText(person.domain ?? "Technology & Data").click();
      await page.getByRole("button", { name: "Continue" }).click();
      await page.locator('input[type="file"]').setInputFiles(person.resume);
      await page.getByRole("button", { name: "Process Information" }).click();
      await page.getByRole("button", { name: "Go to Dashboard" }).click();
    });

    await test.step("extracted skills are saved without an invented level", async () => {
      const { skills } = await getJson("/individual/profile");
      expect(skills.map((skill: { name: string }) => skill.name)).toEqual(
        expect.arrayContaining(person.skills),
      );
      expect(skills.every((skill: { proficiencyLevel: string | null }) => !skill.proficiencyLevel)).toBe(
        true,
      );
    });

    await test.step("target career and location persist", async () => {
      const before = (await getJson("/individual/profile")).education[0];
      await openPage(page, "Settings");
      await page.getByPlaceholder("e.g. Bengaluru").fill("Bengaluru");
      await page.getByPlaceholder("e.g. Civil Engineer", { exact: true }).fill(person.target);
      await page.getByRole("button", { name: "Save Changes" }).click();
      await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();
      await page.reload();
      await expect(page.getByPlaceholder("e.g. Bengaluru")).toHaveValue(/Bengaluru/);
      await expect(page.getByPlaceholder("e.g. Civil Engineer", { exact: true })).not.toHaveValue("");
      // Saving Settings must not overwrite the degree with the field of study.
      const after = (await getJson("/individual/profile")).education[0];
      expect([after.degree, after.fieldOfStudy]).toEqual([before.degree, before.fieldOfStudy]);
    });
    const target = await page.getByPlaceholder("e.g. Civil Engineer", { exact: true }).inputValue();

    await test.step("match, readiness and gaps agree between the pages and the API", async () => {
      const query = new URLSearchParams({ targetCareer: target });
      const { recommendations } = await getJson(`/career/recommendations?${query}`);
      const match = recommendations.find((item: { role: string }) => item.role === target);
      expect(match, `no match for ${target}`).toBeTruthy();
      expect(match.matchScore).toBeGreaterThan(0);
      expect(match.matchScore).toBeLessThanOrEqual(100);
      await openPage(page, "Career Explorer");
      await expect(page.getByRole("heading", { name: target }).first()).toBeVisible();
      await openPage(page, "Skill Matrix");
      await expect(
        page.getByText(person.skills[0], { exact: true }).filter({ visible: true }).first(),
      ).toBeVisible();
      await page.goto("/readiness");
      await expect(page.getByRole("heading", { name: "Readiness Score" })).toBeVisible();
    });

    await test.step("the person records a level and adds a skill", async () => {
      await openPage(page, "Skill Matrix");
      const level = page.getByLabel(`Level for ${person.skills[0]}`);
      await expect(level).toHaveValue("");
      await level.selectOption("Intermediate");
      // Intermediate starts at 60%, and evidence can raise it to 75% at most.
      await expect(page.getByText(/^(6\d|7[0-5])%$/).first()).toBeVisible();
      await page.getByLabel("Skill to add").selectOption({ label: "Mentoring" });
      await page.getByRole("button", { name: "Add skill" }).click();
      await expect(page.getByLabel("Level for Mentoring")).toBeVisible();
      await page.reload();
      await expect(page.getByLabel(`Level for ${person.skills[0]}`)).toHaveValue("Intermediate");
      await page.getByRole("button", { name: "Remove Mentoring" }).click();
      await expect(page.getByLabel("Level for Mentoring")).toHaveCount(0);
    });

    await test.step("certifications are real and have their own scores", async () => {
      await openPage(page, "Certifications");
      const scores = page.getByText("Fit for you").locator("xpath=preceding-sibling::span");
      await expect.poll(() => scores.count()).toBeGreaterThan(3);
      expect(new Set(await scores.allTextContents()).size).toBeGreaterThan(1);
      await expect(page.locator("main")).not.toContainText(/GLIDE .* Certificate/);
    });

    await test.step("learning recommendations", async () => {
      await openPage(page, "Learning Roadmap");
      await expect(page.getByText(/applied development plan/).first()).toBeVisible();
    });

    await test.step("ATS resume downloads contain the person's own details", async () => {
      await openPage(page, "Resume Intelligence");
      await page.getByRole("button", { name: "Generate ATS Optimized Version" }).click();
      await expect(page.getByRole("article", { name: "ATS resume preview" })).toContainText(person.name);
      for (const format of ["DOCX", "PDF"]) {
        const downloading = page.waitForEvent("download");
        await page.getByRole("button", { name: `Download ${format}` }).click();
        const file = await downloading;
        // Reading the file back proves that a resume reader can use it.
        const reader = await createJobSeeker(request);
        const upload = await request.post(`${API_URL}/intelligence/resume/upload`, {
          headers: authHeader(reader),
          multipart: {
            file: {
              name: file.suggestedFilename(),
              mimeType:
                format === "PDF"
                  ? "application/pdf"
                  : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
              buffer: await readFile(await file.path()),
            },
          },
        });
        expect(upload.status(), await upload.text()).toBe(201);
        const { resumeId } = await upload.json();
        const draft = await request.get(`${API_URL}/intelligence/resume/${resumeId}/ats-draft`, {
          headers: authHeader(reader),
        });
        const text = await draft.text();
        for (const detail of [person.name, person.employer, person.skills[0]]) expect(text).toContain(detail);
      }
    });

    await test.step("a simulation can be saved and is there after a reload", async () => {
      await openPage(page, "Career Simulator");
      await expect(
        page.locator("select").first().locator("option", { hasText: person.learn }),
      ).not.toHaveCount(0);
      await page.locator("select").first().selectOption(person.learn);
      await page.getByRole("button", { name: "Add selected hypothetical skill" }).click();
      await page.getByRole("button", { name: "Run Simulation" }).click();
      await page.getByPlaceholder("Name this scenario").fill("My plan");
      await page.getByRole("button", { name: "Save", exact: true }).click();
      await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();
      await page.reload();
      await expect(page.getByRole("button", { name: "Delete My plan" })).toBeVisible();
      // The last run is shown again without running it a second time.
      await expect(page.getByText("Readiness Change")).toBeVisible();
    });

    await test.step("Copilot answers about the chosen career", async () => {
      await openPage(page, "AI Copilot");
      await page.getByText("What should I learn next?").first().click();
      await expect(page.getByText(new RegExp(target.replace("/", "\\/"))).first()).toBeVisible();
      await page.getByLabel("Message Copilot").fill("thanks!");
      await page.getByRole("button", { name: "Send message" }).click();
      await expect(page.getByText(/welcome|Happy to help|Glad that/)).toBeVisible();
    });

    await test.step("market figures and progress are the person's own", async () => {
      await openPage(page, "Market Pulse");
      await expect(page.getByText(/hiring in Bengaluru/)).toBeVisible();
      await expect(page.getByText(/this rule missed by [\d.]+% on average/)).toBeVisible();
      await openPage(page, "Analytics");
      await expect(page.getByText("YOUR RECORDED SCORES")).toBeVisible();
      await expect(page.getByText(/since your first score/)).toBeVisible();
    });

    await test.step("a portfolio item can be edited, published and taken down", async () => {
      await openPage(page, "Portfolio Studio");
      await page.getByRole("button", { name: "New Item" }).click();
      await page.getByPlaceholder("Portfolio Item Title *").fill("Synthetic project");
      await page.getByPlaceholder("Short Description").fill("First text");
      await page.getByLabel("Status").selectOption("included");
      await page.getByRole("button", { name: "Save Changes" }).click();
      await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();
      await page.getByPlaceholder("Short Description").fill("Second text");
      await page.getByRole("button", { name: "Save Changes" }).click();
      await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();
      await openPage(page, "Portfolio Studio");
      await page.getByRole("button", { name: "Publish portfolio" }).click();
      const address = await page.getByRole("link", { name: /\/p\// }).getAttribute("href");
      const visitor = await (await browser.newContext()).newPage();
      await visitor.goto(address!);
      await expect(visitor.getByText("Second text")).toBeVisible();
      await expect(visitor.locator("body")).not.toContainText(email);
      await expect(visitor.locator("body")).not.toContainText("@example.test");
      await page.getByRole("button", { name: "Unpublish" }).click();
      await expect(page.getByText("Only you can see your portfolio.")).toBeVisible();
      await visitor.reload();
      await expect(visitor.getByRole("heading", { name: "This portfolio is not available" })).toBeVisible();
    });

    await test.step("signing out ends the session and signing in brings everything back", async () => {
      const oldToken = await token();
      await page.getByRole("button", { name: person.name[0], exact: true }).click();
      await page.getByText("Sign Out").click();
      await expect(async () => {
        const response = await request.get(`${API_URL}/individual/profile`, {
          headers: { Authorization: `Bearer ${oldToken}` },
        });
        expect(response.status()).toBe(401);
      }).toPass();
      await page.goto("/login?context=individual");
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password").fill(password);
      await page.getByRole("button", { name: "Sign In" }).click();
      await expect(page).toHaveURL(/\/dashboard/);
      await page.goto("/settings");
      await expect(page.getByPlaceholder("e.g. Civil Engineer", { exact: true })).toHaveValue(target);
    });
  });

const ORGANISATION_PAGES = [
  ["Command Center", ""],
  ["Talent Intelligence", "talent", "Student Skills"],
  ["Role Demand", "demand", "Career Outcomes"],
  ["Workforce Insights", "workforce", "Programme Readiness"],
  ["Market Intelligence", "market", "Job Market"],
  ["Talent Gap Radar", "radar", "Skill Gap Radar"],
  ["Future Skill Signals", "signals", "Future Skills"],
];

for (const organisation of [
  { label: "Higher education institution", type: "Institution", industry: "Higher Education" },
  { label: "Engineering college", type: "Institution", industry: "Engineering Education" },
  { label: "Technology company", type: "Business", industry: "Technology" },
])
  test(`${organisation.label} completes the Organisation portal`, async ({ page, request }) => {
    test.setTimeout(60_000);
    page.setDefaultTimeout(10_000);
    const { email, password } = await createAccountInBrowser(page, "Organisation");
    const name = `Synthetic ${organisation.label} ${randomUUID().slice(0, 6)}`;

    await test.step("onboarding", async () => {
      await page.getByPlaceholder("e.g. Acme Corp").fill(name);
      await page.getByText(organisation.type, { exact: true }).click();
      await page.getByRole("button", { name: "Continue" }).click();
      await page.getByLabel("Industry").fill(organisation.industry);
      await page.locator("select").selectOption({ index: 4 });
      await page.getByPlaceholder("City, e.g. Bengaluru").fill("Bengaluru");
      await page.getByRole("button", { name: "Continue" }).click();
      await page.getByText("Identify skill gaps").click();
      await page.getByRole("button", { name: "Continue" }).click();
      await page.getByRole("button", { name: "Go to Command Center" }).click();
    });

    const isInstitution = organisation.type === "Institution";
    if (isInstitution)
      await test.step("programme setup", async () => {
        await page.getByRole("link", { name: "Open Settings" }).click();
        await page.getByLabel("Approximate number of students").fill("1200");
        for (const [index, [programme, code]] of [
          ["Civil Engineering", "CV"],
          ["Computer Science and Engineering", "CSE"],
        ].entries()) {
          await page.getByRole("button", { name: "Add programme" }).click();
          await page.getByLabel(`Programme ${index + 1} name`).fill(programme);
          await page.getByLabel(`Programme ${index + 1} short code`).fill(code);
        }
        await page.getByRole("button", { name: "Save Programmes" }).click();
        await expect(page.getByText("Programmes saved")).toBeVisible();
      });

    await test.step("every page shows labelled content", async () => {
      for (const [businessName, path, collegeName] of ORGANISATION_PAGES) {
        const link = isInstitution ? (collegeName ?? businessName) : businessName;
        await openPage(page, link);
        await expect(page).toHaveURL(new RegExp(`/organisation-portal/?${path}$`));
        await expect(page.locator("main h1").first()).toBeVisible();
        await expect(
          page.getByText(/simulat|estimate|synthetic demonstration|reference|JobSpeak/i).first(),
          link,
        ).toBeVisible();
      }
      await openPage(page, "Command Center");
      if (isInstitution) await expect(page.getByText("1,200", { exact: true })).toBeVisible();
    });

    await test.step("changed settings are kept after a refresh", async () => {
      await openPage(page, isInstitution ? "College Settings" : "Org Settings");
      await page.getByLabel(/^Location/).fill("Mysuru");
      await page.getByRole("button", { name: "Save Profile" }).click();
      await expect(page.getByText("Profile updated successfully")).toBeVisible();
      await page.reload();
      await expect(page.getByLabel(/^Location/)).toHaveValue(/Mysuru/);
      await expect(page.getByLabel("Organisation Type")).toHaveValue(organisation.type);
    });

    await test.step("signing out ends the session", async () => {
      const token = await page.evaluate(() => localStorage.getItem("glide_access_token_organisation"));
      await page.getByRole("button", { name: "S", exact: true }).click();
      await page.getByText("Sign Out").click();
      await expect(async () => {
        const response = await request.get(`${API_URL}/organisation/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        expect(response.status()).toBe(401);
      }).toPass();
      await page.goto("/login?context=organisation");
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password").fill(password);
      await page.getByRole("button", { name: "Sign In" }).click();
      await expect(page.getByRole("heading", { name }).first()).toBeVisible();
    });
  });

test("one organisation never receives another organisation's figures", async ({ page, request }) => {
  const [college, company] = [await createInstitution(request), await createOrganisation(request)];
  const response = await request.get(`${API_URL}/organisation/institution/analytics`, {
    headers: authHeader(company),
  });
  expect(response.status()).toBe(404);
  await signIn(page, company);
  await page.goto("/organisation-portal");
  await expect(page.locator("main h1")).toBeVisible();
  await expect(page.locator("main")).not.toContainText("3,500");
  const own = await request.get(`${API_URL}/organisation/institution`, { headers: authHeader(college) });
  expect((await own.json()).programmes).toHaveLength(10);
});
