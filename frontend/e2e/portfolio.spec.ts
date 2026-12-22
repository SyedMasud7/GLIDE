import { expect, test } from "@playwright/test";
import { createJobSeeker, signIn } from "./support/accounts";
import { findCutOffContent } from "./support/layout";

test("creates, previews, publishes and unpublishes a portfolio", async ({ page, request, browser }) => {
  await signIn(page, await createJobSeeker(request));
  await page.goto("/portfolio");
  await expect(page.getByText("Sample", { exact: true })).toHaveCount(2);

  await page.getByRole("button", { name: "New Item" }).click();
  await page.getByPlaceholder("Portfolio Item Title *").fill("Synthetic Sales Dashboard");
  await page.getByPlaceholder("Short Description").fill("A dashboard built with made-up data.");
  await page.getByRole("button", { name: "Image Gallery" }).click();
  await expect(page.getByLabel(/Image links/)).toBeFocused();
  await page.getByRole("button", { name: "External Links" }).click();
  await page.getByLabel("Project link").fill("javascript:alert(1)");
  await page.getByRole("button", { name: "Add New Block" }).click();
  await page.getByLabel("Block 1 heading").fill("Method");
  await page.getByLabel("Block 1 text").fill("Compared three layouts.");
  await page.getByLabel("Status").selectOption("included");
  await page.getByRole("button", { name: "Save Changes" }).click();
  await expect(page.getByText(/Enter a full link/)).toBeVisible();
  await page.getByLabel("Project link").fill("https://example.test/dashboard");
  await page.getByRole("button", { name: "Save Changes" }).click();
  await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  expect(await findCutOffContent(page)).toEqual([]);
  await page.setViewportSize({ width: 1280, height: 720 });

  await page.goto("/portfolio");
  await expect(page.getByText("Sample", { exact: true })).toHaveCount(0);
  await page.getByLabel("Headline").fill("Data analyst in training");
  await page.getByRole("button", { name: "Save page details" }).click();
  await expect(page.getByRole("status")).toHaveText("Page details saved.");
  await page.getByRole("button", { name: "Publish portfolio" }).click();
  const link = page.getByRole("link", { name: /\/p\// });
  const address = (await link.getAttribute("href"))!;
  await expect(page.getByText(/This is a local address/)).toBeVisible();

  // A visitor in a separate browser profile, without any GLIDE session.
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(address);
  await expect(visitor.getByRole("heading", { name: "Synthetic Sales Dashboard" })).toBeVisible();
  await expect(visitor.getByText("Data analyst in training")).toBeVisible();
  await expect(visitor.getByRole("heading", { name: "Method" })).toBeVisible();
  await expect(visitor.locator("body")).not.toContainText("@example.test");

  await page.getByRole("button", { name: "Unpublish" }).click();
  await expect(page.getByText("Only you can see your portfolio.")).toBeVisible();
  await visitor.reload();
  await expect(visitor.getByRole("heading", { name: "This portfolio is not available" })).toBeVisible();
});

test("copies real browser-only items to the account and leaves samples behind", async ({ page, request }) => {
  const account = await createJobSeeker(request);
  await signIn(page, account);
  const stored = [
    { id: "1700000000000", title: "My earlier project", content: "Real work", tech: ["SQL"], views: 0 },
    {
      id: "1",
      title: "Core Capability Case Study",
      content: "This work was designed to address the growing need in the market...",
      tech: [],
      views: 124,
    },
  ];
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [`glide_portfolio_${account.id}`, JSON.stringify(stored)],
  );
  await page.goto("/portfolio");
  await expect(page.getByText("1 item is saved only in this browser")).toBeVisible();
  await page.getByRole("button", { name: "Copy to my account" }).click();
  await expect(page.getByRole("heading", { name: "My earlier project" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "My earlier project" })).toBeVisible();
  await expect(page.getByText(/saved only in this browser/)).toHaveCount(0);
  const kept = await page.evaluate((key) => localStorage.getItem(key), `glide_portfolio_${account.id}`);
  expect(JSON.parse(kept!)).toHaveLength(2);
});

test("imports a public repository and a recommended blueprint as drafts", async ({ page, request }) => {
  await signIn(page, await createJobSeeker(request));
  await page.route("https://api.github.com/repos/example/demo**", (route) =>
    route.fulfill({
      json: route.request().url().endsWith("/languages")
        ? { Python: 10, HTML: 2 }
        : { name: "demo", description: "Example", html_url: "https://github.com/example/demo", homepage: "" },
    }),
  );
  await page.goto("/portfolio/studio");
  await page.getByRole("button", { name: /Import Repository/ }).click();
  await page.getByLabel("Public repository address").fill("not a repository");
  await page.getByRole("button", { name: "Import as draft" }).click();
  await expect(page.getByRole("alert")).toContainText("Enter a repository address");
  await page.getByLabel("Public repository address").fill("https://github.com/example/demo");
  await page.getByRole("button", { name: "Import as draft" }).click();
  await expect(page.getByPlaceholder("Portfolio Item Title *")).toHaveValue("demo");
  await expect(page.getByLabel("Status")).toHaveValue("draft");

  await page.goto("/portfolio/studio");
  await page.getByRole("button", { name: /Generate Blueprint/ }).click();
  await expect(page.getByPlaceholder("Portfolio Item Title *")).not.toHaveValue("");
  await expect(page.getByLabel("Status")).toHaveValue("draft");
});
