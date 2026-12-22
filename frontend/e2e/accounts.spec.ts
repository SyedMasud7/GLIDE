import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import {
  API_URL,
  authHeader,
  createAccountInBrowser,
  createJobSeeker,
  createOrganisation,
  registerAccount,
  resumePath,
  signIn,
} from "./support/accounts";

test("a student signs up, uploads a resume during onboarding, signs out and returns", async ({ page }) => {
  const { email, password } = await createAccountInBrowser(page, "Individual");
  await page.getByPlaceholder("e.g. Jane Doe").fill("Kiran Testperson");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByText("I know my target career").click();
  await page.getByPlaceholder("e.g. Civil Engineering, MBA, B.Com").fill("Statistics");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByText("Technology & Data").click();
  await page.getByRole("button", { name: "Continue" }).click();

  const file = page.locator('input[type="file"]');
  await file.setInputFiles({ name: "empty.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(0) });
  await page.getByRole("button", { name: "Process Information" }).click();
  await expect(page.getByRole("alert")).toContainText("empty");
  await file.setInputFiles(resumePath("entry_level_student"));
  await page.getByRole("button", { name: "Process Information" }).click();
  await page.getByRole("button", { name: "Go to Dashboard" }).click();
  // Onboarding does not set a target career, so the dashboard asks for one.
  await expect(page.getByRole("heading", { name: "Choose a target career" })).toBeVisible();

  await page.goto("/resume");
  await expect(page.getByText("Excel", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "K", exact: true }).click();
  await page.getByText("Sign Out").click();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/login?context=individual");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page.getByRole("heading", { name: "Choose a target career" })).toBeVisible();
});

test("an organisation signs up and completes onboarding", async ({ page }) => {
  await createAccountInBrowser(page, "Organisation");
  const name = `Synthetic Works ${randomUUID().slice(0, 6)}`;
  await page.getByPlaceholder("e.g. Acme Corp").fill(name);
  await page.getByText("Employer", { exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  // Industry and location are needed, so the step cannot be skipped without them.
  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  await page.getByLabel("Industry").fill("Technology");
  await page.getByPlaceholder("City, e.g. Bengaluru").fill("Mysuru");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByText("Identify skill gaps").click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Go to Command Center" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByText("Location: Mysuru")).toBeVisible();
});

test("organisation settings persist and stay separate from another organisation", async ({
  page,
  request,
}) => {
  const [first, second] = [
    await createOrganisation(request, "organisation-a"),
    await createOrganisation(request, "organisation-b"),
  ];
  await signIn(page, first);
  await page.goto("/organisation-portal/settings");
  await page.getByLabel(/Industry/).fill("Healthcare");
  await page.getByLabel(/Location/).fill("Pune");
  await page.getByRole("button", { name: "Save Profile" }).click();
  await expect(page.getByText("Profile updated successfully")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(/Industry/)).toHaveValue("Healthcare");
  await expect(page.getByLabel(/Location/)).toHaveValue("Pune");
  const other = await request.get(`${API_URL}/organisation/profile`, { headers: authHeader(second) });
  expect(await other.json()).toMatchObject({ industry: "Technology", location: "Bengaluru" });
});

test("one portal's session does not open the other portal", async ({ page, request }) => {
  const [individual, organisation] = [
    await createJobSeeker(request),
    await registerAccount(request, "organisation", "organisation-c"),
  ];
  for (const [account, path] of [
    [individual, "organisation/command-center"],
    [organisation, "individual/profile"],
  ] as const) {
    const response = await request.get(`${API_URL}/${path}`, { headers: authHeader(account) });
    expect([401, 403]).toContain(response.status());
  }
  await signIn(page, individual);
  await page.goto("/organisation-portal");
  await expect(page).not.toHaveURL(/organisation-portal/);
});

test("an expired session returns to sign-in instead of loading forever", async ({ page, request }) => {
  await signIn(page, { ...(await createJobSeeker(request)), token: "invalid-token" });
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/(login)?(\?.*)?$/);
});
