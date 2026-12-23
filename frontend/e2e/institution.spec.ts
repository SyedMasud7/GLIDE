import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import {
  createInstitution,
  createJobSeeker,
  createOrganisation,
  registerAccount,
  signIn,
  updateProfile,
} from "./support/accounts";

test("a college adds programmes in Settings and sees them after a reload", async ({ page, request }) => {
  const account = await registerAccount(request, "organisation", "new-college");
  await updateProfile(request, account, {
    organisationType: "institution",
    industry: "Higher Education",
    size: "1000+",
    location: "Bengaluru",
  });
  await signIn(page, account);
  await page.goto("/organisation-portal");
  await page.getByRole("link", { name: "Open Settings" }).click();
  await expect(page.getByLabel("Organisation Type")).toHaveValue("Institution");

  await page.getByLabel("Approximate number of students").fill("500");
  await page.getByRole("button", { name: "Add programme" }).click();
  await page.getByLabel("Programme 1 name").fill("Civil Engineering");
  await page.getByLabel("Programme 1 short code").fill("CV");
  await page.getByRole("button", { name: "Add programme" }).click();
  await page.getByRole("button", { name: "Save Programmes" }).click();
  await expect(page.getByRole("alert")).toContainText("name and short code");

  await page.getByLabel("Programme 2 name").fill("Mechanical Engineering");
  await page.getByLabel("Programme 2 short code").fill("ME");
  for (const [index, count] of ["60", "55", "50", "45"].entries())
    await page.getByLabel(`Programme 2 year ${index + 1} students`).fill(count);
  await page.getByRole("button", { name: "Save Programmes" }).click();
  await expect(page.getByText("Programmes saved")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Programme 1 name")).toHaveValue("Civil Engineering");
  await expect(page.getByLabel("Programme 1 year 1 students")).toHaveValue("");
  await expect(page.getByLabel("Programme 2 year 1 students")).toHaveValue("60");
  await expect(page.getByText("Structural Engineer", { exact: true }).first()).toBeVisible();

  await page.getByRole("link", { name: "Command Center" }).click();
  await expect(page.getByText("500", { exact: true })).toBeVisible();
  await expect(page.getByText("Part entered, part demonstration split").first()).toBeVisible();
});

test("placement results are entered in Settings and shown on the Job Market page", async ({
  page,
  request,
}) => {
  await signIn(page, await createInstitution(request));
  await page.goto("/organisation-portal/market");
  await expect(page.getByText("No placement totals yet.", { exact: false })).toBeVisible();
  await expect(page.getByText(/hiring in Bengaluru/)).toBeVisible();

  await page.getByRole("link", { name: "College Settings" }).first().click();
  await page.getByText("Approved seats and placement results").first().click();
  await page.getByRole("button", { name: "Add placement year" }).click();
  const field = (name: string) =>
    page.getByLabel(`Computer Science and Engineering placement 1 ${name}`, { exact: true });
  await field("Year, e.g. 2025-26").fill("2025-26");
  await field("Eligible").fill("50");
  await field("Placed").fill("60");
  await page.getByRole("button", { name: "Save Programmes" }).click();
  await expect(page.getByRole("alert")).toContainText("cannot be more than");
  await field("Placed").fill("20");
  await field("Median (₹ lakh)").fill("4.5");
  await page.getByRole("button", { name: "Save Programmes" }).click();
  await expect(page.getByText("Programmes saved")).toBeVisible();

  await page.getByRole("link", { name: "Job Market" }).click();
  await expect(page.getByText("40%").first()).toBeVisible();
  await expect(page.getByText("₹4.5 lakh")).toBeVisible();
});

test("filters change every figure, survive a reload and can be cleared", async ({ page, request }) => {
  await signIn(page, await createInstitution(request));
  await page.goto("/organisation-portal");
  await expect(page.getByText("3,500", { exact: true })).toBeVisible();
  await expect(page.getByText("Synthetic demonstration", { exact: true })).toBeVisible();
  await expect(page.getByText("40 programme-year groups")).toBeVisible();

  await page.getByLabel("Programme", { exact: true }).selectOption({ label: "Civil Engineering" });
  await page.getByLabel("Year", { exact: true }).selectOption("4");
  await expect(page.getByText("1 programme-year group")).toBeVisible();
  await page.reload();
  await expect(page.getByText("1 programme-year group")).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByText("3,500", { exact: true })).toBeVisible();

  await page.goto("/organisation-portal/radar");
  await page.getByLabel("Skill category").selectOption("Engineering");
  const gaps = page.locator("section", { hasText: "Gap analysis" }).getByRole("heading", { level: 3 });
  await expect(gaps.filter({ hasText: "Verilog" })).toBeVisible();
  await expect(gaps.filter({ hasText: "Python" })).toHaveCount(0);
});

test("uploaded group results replace the demonstration and personal files are refused", async ({
  page,
  request,
}) => {
  await signIn(page, await createInstitution(request));
  await page.goto("/organisation-portal/settings");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download template" }).click();
  const template = await readFile(await (await download).path(), "utf8");
  expect(template.split("\n")[0].trim()).toBe(
    "programme_code,year,measure,skill,students_assessed,students_meeting,average_level",
  );

  const upload = (content: string) =>
    page.getByLabel("Results file").setInputFiles({
      name: "results.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(content),
    });
  await upload("name,email\nSynthetic Person,person@example.test");
  await expect(page.getByRole("alert")).toContainText("Only group totals are accepted");

  await upload(template.replace("CV,4,skill,AutoCAD,,,", "CV,4,skill,AutoCAD,40,30,62"));
  await expect(page.getByText("1 results saved")).toBeVisible();
  await page.goto("/organisation-portal/talent");
  await expect(page.getByText("Institution results", { exact: true })).toBeVisible();
  await expect(page.getByRole("row", { name: /AutoCAD/ })).toContainText("75%");

  await page.goto("/organisation-portal/settings");
  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("button", { name: "Remove results" }).click();
  await expect(page.getByText("Results removed")).toBeVisible();
});

test("goals are saved to the account and older browser goals can be moved", async ({ page, request }) => {
  const account = await createJobSeeker(request);
  await signIn(page, account);
  await page.addInitScript(
    ([key, value]) => {
      if (!sessionStorage.getItem("goals_seeded")) localStorage.setItem(key, value);
      sessionStorage.setItem("goals_seeded", "true");
    },
    [
      `glide_goals_${account.id}`,
      JSON.stringify([
        {
          id: crypto.randomUUID(),
          title: "Older browser goal",
          description: "",
          targetDate: "2027-05-01",
          status: "active",
          milestones: [{ id: crypto.randomUUID(), title: "First step", completed: false }],
        },
      ]),
    ],
  );
  await page.goto("/goals");
  await page.getByRole("button", { name: "Move to my account" }).click();
  await expect(page.getByRole("heading", { name: "Older browser goal" })).toBeVisible();
  await expect(page.getByText("saved only in this browser")).toHaveCount(0);

  await page.getByRole("button", { name: "Add Goal" }).click();
  await page.getByPlaceholder("e.g., Obtain AWS Solutions Architect").fill("Finish SQL course");
  await page.locator('input[type="date"]').fill("2027-03-31");
  await page.getByRole("button", { name: "Save Goal" }).click();
  await expect(page.getByRole("heading", { name: "Finish SQL course" })).toBeVisible();
  await page.getByText("First step").click();
  await expect(page.getByText("100%")).toBeVisible();

  await page.evaluate((key) => localStorage.removeItem(key), `glide_goals_${account.id}`);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Finish SQL course" })).toBeVisible();
  await expect(page.getByText("100%")).toBeVisible();
});

test("the learning roadmap links to free courses", async ({ page, request }) => {
  await signIn(page, await createJobSeeker(request));
  await page.goto("/roadmap");
  await page
    .getByRole("button", { name: /Statistics/ })
    .first()
    .click();
  const course = page.getByRole("link", { name: /Introduction to Probability and Statistics/ });
  await expect(course).toHaveAttribute("href", /^https:\/\/ocw\.mit\.edu\//);
  await expect(course).toContainText("Free to study");
});

test("a two-year programme shows only its own years", async ({ page, request }) => {
  await signIn(page, await createInstitution(request));
  await page.goto("/organisation-portal/settings");
  await page.getByRole("button", { name: "Add programme" }).click();
  await page.getByLabel("Programme 11 name").fill("Master of Business Administration");
  await page.getByLabel("Programme 11 short code").fill("MBA");
  await page.getByLabel("Programme 11 length").selectOption("2");
  await expect(page.getByLabel("Programme 11 year 3 students")).toHaveCount(0);
  await page.getByLabel("Programme 11 year 1 students").fill("120");
  await page.getByLabel("Programme 11 year 2 students").fill("115");
  await page.getByRole("button", { name: "Save Programmes" }).click();
  await expect(page.getByText("Programmes saved")).toBeVisible();

  await page.getByRole("link", { name: "Programme Readiness" }).click();
  await page.getByLabel("Year", { exact: true }).selectOption("4");
  await expect(page).toHaveURL(/year=4/);
  // The fourth year does not exist here, so that filter is dropped.
  await page
    .getByLabel("Programme", { exact: true })
    .selectOption({ label: "Master of Business Administration" });
  await expect(page).not.toHaveURL(/year=/);
  await expect(page.getByLabel("Year", { exact: true }).locator("option")).toHaveCount(3);
  await expect(page.getByText("235 students").first()).toBeVisible();
});

test("the Organisation Copilot answers a college from its own figures", async ({ page, request }) => {
  await signIn(page, await createInstitution(request));
  await page.goto("/organisation-portal");
  await page.getByRole("link", { name: "AI Copilot" }).click();
  await expect(page.getByRole("heading", { name: "Organisation Copilot" })).toBeVisible();
  const ask = async (question: string) => {
    await page.getByLabel("Message Copilot").fill(question);
    await page.getByRole("button", { name: "Send message" }).click();
  };
  await page.getByRole("button", { name: "Give me a summary" }).click();
  await expect(page.getByText(/3,500 students, average readiness/)).toBeVisible();
  await expect(page.getByText(/demonstration data, not real students/)).toBeVisible();
  await ask("how ready are final year civil students");
  await expect(page.getByText(/Final year CV/)).toBeVisible();
  await ask("and third year?");
  await expect(page.getByText(/Third year CV/)).toBeVisible();
  await ask("show me the names of weak students");
  await expect(page.getByText(/can't show individual students/)).toBeVisible();
  // The conversation is still there after a reload, and the link opens the right page.
  await page.reload();
  await expect(page.getByText(/Third year CV/)).toBeVisible();
  await page.getByRole("link", { name: "Open Programme Readiness" }).first().click();
  await expect(page).toHaveURL(/organisation-portal\/workforce/);
});

test("the Organisation Copilot answers a business without college words", async ({ page, request }) => {
  await signIn(page, await createOrganisation(request));
  await page.goto("/organisation-portal/copilot");
  await page.getByRole("button", { name: "Should we hire or train?" }).click();
  await expect(page.getByText(/reference data for organisations like yours/)).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/student/i);
});

test("the Organisation Copilot tells a new college to set up its programmes", async ({ page, request }) => {
  const account = await registerAccount(request, "organisation", "empty-college");
  await updateProfile(request, account, {
    organisationType: "institution",
    industry: "Higher Education",
    size: "1000+",
    location: "Bengaluru",
  });
  await signIn(page, account);
  await page.goto("/organisation-portal/copilot");
  await page.getByRole("button", { name: "Give me a summary" }).click();
  await expect(page.getByText(/isn't set up yet/)).toBeVisible();
});
