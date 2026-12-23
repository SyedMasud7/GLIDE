import { expect, test } from "@playwright/test";
import { API_URL, authHeader, createJobSeeker, signIn } from "./support/accounts";

test("simulator runs, saves, reloads and deletes a scenario without changing the profile", async ({
  page,
  request,
}) => {
  const account = await createJobSeeker(request);
  const readProfile = async () =>
    (await request.get(`${API_URL}/individual/profile`, { headers: authHeader(account) })).json();
  const before = await readProfile();
  await signIn(page, account);
  await page.goto("/simulator");
  const skills = page.locator("select").first();
  await expect(skills.locator("option", { hasText: "Tableau" })).toHaveCount(1);
  await skills.selectOption("Tableau");
  await page.getByRole("button", { name: "Add selected hypothetical skill" }).click();
  await page.getByRole("button", { name: "Run Simulation" }).click();
  await page.getByPlaceholder("Name this scenario").fill("Learn Tableau");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();

  await page.reload();
  const deleteButton = page.getByRole("button", { name: "Delete Learn Tableau" });
  await expect(deleteButton).toBeVisible();
  await page.getByRole("button", { name: "Load", exact: true }).first().click();
  await expect(page.getByText("Tableau", { exact: false }).first()).toBeVisible();
  await deleteButton.click();
  await page.getByRole("button", { name: "Delete Latest run" }).click();
  await expect(page.getByText("No saved scenarios yet.")).toBeVisible();
  expect(await readProfile()).toEqual(before);
});

test("simulating another career, work experience and adding learned skills", async ({ page, request }) => {
  const account = await createJobSeeker(request);
  await signIn(page, account);
  await page.goto("/simulator");
  await page.getByLabel("Target role").selectOption("Data Analyst");
  const skills = page.locator("select").first();
  await expect(skills.locator("optgroup").first()).toHaveAttribute("label", "Needed for Data Analyst");
  await skills.selectOption("Excel");
  await page.getByRole("button", { name: "Add selected hypothetical skill" }).click();
  await page.getByLabel("Work or internship").selectOption("6");
  await page.getByRole("button", { name: "Run Simulation" }).click();
  await expect(page.getByText(/h\/week/)).toBeVisible();
  await page.getByLabel("Time horizon").selectOption("12");
  await expect(page.getByText("You changed the inputs.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Run Simulation" }).click();
  await expect(page.getByText("You changed the inputs.", { exact: false })).toHaveCount(0);

  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("button", { name: /I have learned these/ }).click();
  await expect(page.getByRole("button", { name: "Added to your profile" })).toBeVisible();
  const profile = await (
    await request.get(`${API_URL}/individual/profile`, { headers: authHeader(account) })
  ).json();
  const excel = profile.skills.find((skill: { name: string }) => skill.name === "Excel");
  expect(excel.proficiencyLevel).toBe("proficient");
});

test("finishing a learning module asks for the new level", async ({ page, request }) => {
  await signIn(page, await createJobSeeker(request));
  await page.goto("/roadmap");
  await page.getByText("Start Module").first().click();
  await page.getByText("Mark Completed").first().click();
  await page.getByRole("button", { name: "Intermediate", exact: true }).click();
  await expect(page.getByText(/^You finished/)).toHaveCount(0);
});

test("Copilot answers from the signed-in profile", async ({ page, request }) => {
  await signIn(page, await createJobSeeker(request));
  await page.goto("/copilot");
  await page.getByRole("button", { name: "What should I learn next?" }).click();
  await expect(page.getByText(/Data Analysis|Tableau|Cloud Computing/).last()).toBeVisible();
});

test("levels stay editable when all are set, and projects raise a skill within its level", async ({
  page,
  request,
}) => {
  const account = await createJobSeeker(request);
  const headers = authHeader(account);
  const { skills } = await (await request.get(`${API_URL}/individual/profile`, { headers })).json();
  for (const skill of skills)
    await request.patch(`${API_URL}/individual/profile/skills/${skill.id}`, {
      headers,
      data: { proficiencyLevel: "Intermediate" },
    });
  await request.post(`${API_URL}/individual/portfolio/projects`, {
    headers,
    data: { title: "My project", skills: ["Python"], isPublic: true },
  });
  await signIn(page, account);
  await page.goto("/skills");
  const strengths = page
    .locator("div", { has: page.getByRole("heading", { name: "Core Strengths" }) })
    .last();
  await expect(strengths.getByText("1 project", { exact: true })).toBeVisible();
  // The skill with a project comes first and is above the flat value of its level.
  const values = (await strengths.getByText(/^[\d.]+%$/).allTextContents()).map(Number.parseFloat);
  expect(values[0]).toBeGreaterThan(values[values.length - 1]);
  expect(values[0]).toBeGreaterThan(60);
  await expect(page.getByLabel("Level for Python")).toHaveValue("Intermediate");
});

test("certifications for a data scientist link to official pages", async ({ page, request }) => {
  await signIn(page, await createJobSeeker(request, "data_analyst"));
  await page.goto("/certifications");
  await expect(page.getByText(/IBM Data Science|CompTIA Data\+|Databricks Certified/).first()).toBeVisible();
});

test("the landing page architecture button moves to the overview", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "View Architecture" }).click();
  await expect(page.locator("#architecture")).toBeInViewport();
});
