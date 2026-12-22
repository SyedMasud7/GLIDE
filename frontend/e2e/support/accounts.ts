import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { expect, type APIRequestContext, type Page } from "@playwright/test";

export const API_URL = "http://127.0.0.1:8001/api/v1";
export const RESUME_DIR = path.resolve(import.meta.dirname, "../../../backend/tests/fixtures/resumes");

export type Portal = "individual" | "organisation";
export interface TestAccount {
  id: string;
  email: string;
  password: string;
  token: string;
  portal: Portal;
}

export const PROGRAMMES = {
  CSE: "Computer Science and Engineering",
  ISE: "Information Science and Engineering",
  "AI & DS": "Artificial Intelligence and Data Science",
  ECE: "Electronics and Communication Engineering",
  "CSE (AI & ML)": "Computer Science and Engineering (AI & ML)",
  EEE: "Electrical and Electronics Engineering",
  ME: "Mechanical Engineering",
  CV: "Civil Engineering",
  AE: "Aeronautical Engineering",
  "AI & ML": "Artificial Intelligence and Machine Learning",
};

export const resumePath = (name: string, format: "docx" | "pdf" = "docx") =>
  path.join(RESUME_DIR, `${name}.${format}`);
export const authHeader = (account: TestAccount) => ({ Authorization: `Bearer ${account.token}` });

/** Sign up through the login page, as a new user would. */
export async function createAccountInBrowser(page: Page, portal: "Individual" | "Organisation") {
  const email = `new-user.${randomUUID().slice(0, 8)}@example.test`;
  const password = `T3st!${randomUUID()}`;
  await page.goto("/login");
  await page.getByRole("button", { name: `Continue as ${portal}` }).click();
  await page.getByRole("button", { name: /Create one/ }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create Account" }).click();
  return { email, password };
}

/** Register a synthetic account with a random password in the disposable database. */
export async function registerAccount(
  request: APIRequestContext,
  portal: Portal,
  label: string,
): Promise<TestAccount> {
  const unique = randomUUID().slice(0, 8);
  const email = `${label}.${unique}@example.test`;
  const password = `T3st!${randomUUID()}`;
  const details =
    portal === "individual"
      ? { accountType: "professional", firstName: "Test", lastName: "Person" }
      : { organisationType: "business", companyName: `Synthetic ${label} ${unique}` };
  const response = await request.post(`${API_URL}/auth/${portal}/register`, {
    data: { email, password, ...details },
  });
  expect(response.status(), await response.text()).toBe(201);
  const body = await response.json();
  return { id: (body.user ?? body.organisation).id, email, password, token: body.token, portal };
}

export async function updateProfile(request: APIRequestContext, account: TestAccount, data: object) {
  const response = await request.patch(`${API_URL}/${account.portal}/profile`, {
    headers: authHeader(account),
    data,
  });
  expect(response.ok(), await response.text()).toBeTruthy();
}

/** Upload and analyse one synthetic resume; returns its id. */
export async function addResume(request: APIRequestContext, account: TestAccount, name: string) {
  const upload = await request.post(`${API_URL}/intelligence/resume/upload`, {
    headers: authHeader(account),
    multipart: {
      file: {
        name: `${name}.docx`,
        mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        buffer: await readFile(resumePath(name)),
      },
    },
  });
  expect(upload.status(), await upload.text()).toBe(201);
  const { resumeId } = await upload.json();
  const analysis = await request.post(`${API_URL}/intelligence/resume/${resumeId}/analyze`, {
    headers: authHeader(account),
  });
  expect(analysis.ok(), await analysis.text()).toBeTruthy();
  return resumeId as string;
}

/** Individual account with a target career, location and analysed resume. */
export async function createJobSeeker(request: APIRequestContext, resume = "ai_ml_engineer") {
  const account = await registerAccount(request, "individual", "job-seeker");
  await updateProfile(request, account, {
    careerDomain: "Technology & Data",
    targetCareer: "Data Scientist",
  });
  await request.put(`${API_URL}/individual/profile/location`, {
    headers: authHeader(account),
    data: { location: "Bengaluru" },
  });
  await addResume(request, account, resume);
  return account;
}

export async function createOrganisation(request: APIRequestContext, label = "organisation-a") {
  const account = await registerAccount(request, "organisation", label);
  await updateProfile(request, account, { industry: "Technology", size: "50-200", location: "Bengaluru" });
  return account;
}

/** College with ten four-year programmes, about 3,500 students and no uploaded results. */
export async function createInstitution(request: APIRequestContext, label = "institution") {
  const account = await registerAccount(request, "organisation", label);
  await updateProfile(request, account, {
    organisationType: "institution",
    industry: "Higher Education",
    size: "3500",
    location: "Bengaluru",
  });
  const response = await request.put(`${API_URL}/organisation/institution`, {
    headers: authHeader(account),
    data: {
      shortName: "SYN",
      approximateStudents: 3500,
      programmes: Object.entries(PROGRAMMES).map(([code, name]) => ({ code, name })),
    },
  });
  expect(response.ok(), await response.text()).toBeTruthy();
  return account;
}

/** Start the browser already signed in, as a returning user would be. */
export async function signIn(page: Page, ...accounts: TestAccount[]) {
  const session = {
    activePortal: accounts[0].portal,
    individualSession: { isAuthenticated: false, accountId: null as string | null },
    organisationSession: { isAuthenticated: false, accountId: null as string | null },
  };
  for (const account of accounts) {
    session[`${account.portal}Session`] = { isAuthenticated: true, accountId: account.id };
  }
  const entries = [
    ["glide_session", JSON.stringify(session)],
    ...accounts.map((account) => [`glide_access_token_${account.portal}`, account.token]),
  ];
  await page.addInitScript((items) => {
    if (sessionStorage.getItem("e2e_seeded")) return;
    for (const [key, value] of items) localStorage.setItem(key, value);
    sessionStorage.setItem("e2e_seeded", "true");
  }, entries);
}
