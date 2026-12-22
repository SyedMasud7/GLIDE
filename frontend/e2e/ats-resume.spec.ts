import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { addResume, createJobSeeker, resumePath, signIn } from "./support/accounts";

const GENERATE = "Generate ATS Optimized Version";

test("generates, edits and downloads an ATS resume without changing the original", async ({
  page,
  request,
}) => {
  const account = await createJobSeeker(request, "data_analyst");
  await signIn(page, account);
  await page.goto("/resume");
  await page.getByRole("button", { name: GENERATE }).click();

  const builder = page.getByRole("region", { name: "ATS resume builder" });
  const preview = builder.getByRole("article", { name: "ATS resume preview" });
  await expect(preview).toContainText("Example Retail Company | March 2021 - Present");
  await expect(builder).toContainText("No phone was found.");
  await expect(preview).not.toContainText("Certifications");

  await builder.getByLabel("Phone").fill("+91 90000 00002");
  await builder.locator("summary", { hasText: "Certifications" }).click();
  await builder.getByRole("button", { name: "Add to Certifications" }).click();
  const certification = builder.getByRole("group", { name: "Certifications 1" });
  await certification.getByLabel("Title line").fill("Example Data Certificate");
  await expect(preview).toContainText("Example Data Certificate");
  await expect(preview).toContainText("+91 90000 00002");

  for (const [button, signature] of [
    ["Download DOCX", "PK"],
    ["Download PDF", "%PDF"],
  ]) {
    const downloading = page.waitForEvent("download");
    await builder.getByRole("button", { name: button }).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toMatch(/^Ravi_Sample_Resume\.(docx|pdf)$/);
    const content = await readFile(await download.path());
    expect(content.subarray(0, signature.length).toString()).toBe(signature);
  }

  await page.reload();
  await page.getByRole("button", { name: GENERATE }).click();
  await expect(builder.getByLabel("Phone")).toHaveValue("");
});

test("explains why a PDF cannot be created and keeps the edits", async ({ page, request }) => {
  await signIn(page, await createJobSeeker(request, "entry_level_student"));
  await page.goto("/resume");
  await page.getByRole("button", { name: GENERATE }).click();
  const builder = page.getByRole("region", { name: "ATS resume builder" });
  await builder.getByLabel("Full name").fill("किरण");
  await builder.getByRole("button", { name: "Download PDF" }).click();
  await expect(builder.getByRole("alert")).toContainText("Download the DOCX version instead");
  await expect(builder.getByLabel("Full name")).toHaveValue("किरण");
});

test("switches between resumes and rejects an invalid upload", async ({ page, request }) => {
  const account = await createJobSeeker(request, "ai_ml_engineer");
  await addResume(request, account, "software_developer");
  await signIn(page, account);
  await page.goto("/resume");
  const picker = page.getByLabel("Select a resume");
  await picker.selectOption({ label: "ai_ml_engineer.docx" });
  await page.getByRole("button", { name: GENERATE }).click();
  await expect(page.getByRole("article", { name: "ATS resume preview" })).toContainText("Asha Example");
  await picker.selectOption({ label: "software_developer.docx" });
  await expect(page.getByRole("region", { name: "ATS resume builder" })).toHaveCount(0);

  await page.locator('input[type="file"]').setInputFiles({
    name: "broken.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("this is not a PDF"),
  });
  await expect(page.locator(".bg-red-50").first()).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles(resumePath("data_analyst"));
  await expect(picker).toContainText("data_analyst.docx");
});
