import { expect, test, type Page } from "@playwright/test";
import { createInstitution, createJobSeeker, createOrganisation, signIn } from "./support/accounts";
import { findCutOffContent } from "./support/layout";

const INDIVIDUAL_PAGES = [
  "dashboard",
  "goals",
  "analytics",
  "resume",
  "career",
  "readiness",
  "skills",
  "market",
  "certifications",
  "simulator",
  "next-best-move",
  "pathways",
  "roadmap",
  "recommendations",
  "portfolio",
  "portfolio/studio",
  "portfolio/preview",
  "copilot",
  "settings",
];
const ORGANISATION_PAGES = [
  "",
  "talent",
  "demand",
  "workforce",
  "market",
  "signals",
  "radar",
  "copilot",
  "settings",
];
const SIZES = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 820, height: 1180 },
  mobile: { width: 390, height: 844 },
};

/** Every page must render content without errors, failed API calls or cut-off content. */
async function checkPages(page: Page, paths: string[]) {
  const problems: string[] = [];
  let current = "";
  page.on("pageerror", (error) => problems.push(`${current}: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`${current}: console ${message.text()}`);
  });
  page.on("response", (response) => {
    if (response.url().includes("/api/") && response.status() >= 400)
      problems.push(`${current}: ${response.status()} ${response.url()}`);
  });
  for (const path of paths) {
    current = path;
    await page.goto(path);
    await expect(page.locator("main h1, main h2").first(), path).toBeVisible();
    await page.waitForTimeout(700);
    for (const text of await findCutOffContent(page)) problems.push(`${path}: cut off: ${text}`);
  }
  expect(problems).toEqual([]);
}

for (const [name, viewport] of Object.entries(SIZES)) {
  test.describe(name, () => {
    test.use({ viewport });
    for (const half of [0, 1]) {
      test(`individual pages, part ${half + 1}`, async ({ page, request }) => {
        test.setTimeout(60_000);
        await signIn(page, await createJobSeeker(request));
        await checkPages(
          page,
          INDIVIDUAL_PAGES.filter((_, index) => index % 2 === half).map((path) => `/${path}`),
        );
      });
    }
    test("organisation pages", async ({ page, request }) => {
      test.setTimeout(60_000);
      await signIn(page, await createOrganisation(request));
      await checkPages(
        page,
        ORGANISATION_PAGES.map((path) => `/organisation-portal/${path}`),
      );
    });
    test("institution pages", async ({ page, request }) => {
      test.setTimeout(60_000);
      await signIn(page, await createInstitution(request));
      await checkPages(
        page,
        ORGANISATION_PAGES.map((path) => `/organisation-portal/${path}`),
      );
    });
  });
}
