import { expect, test, type Page } from "@playwright/test";

const JOB_TITLE = "DevOps & Release Engineer";

async function demoLogin(page: Page, role: "Demo Candidate" | "Demo Employer") {
  await page.goto("/auth/login");
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await page.getByRole("button", { name: role, exact: true }).click();
}

test.describe("Mini Job Board hiring flow", () => {
  test("candidate filters and applies, employer advances the stage", async ({ page }) => {
    // 1. Demo Candidate login (also seeds demo users and sample jobs)
    await demoLogin(page, "Demo Candidate");
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("heading", { name: "Find Your Next Engineering Role" })).toBeVisible();

    // 2. Filter jobs by keyword
    await page.getByPlaceholder("Search title, company, or skill...").fill("DevOps");
    const jobHeading = page.getByRole("heading", { name: JOB_TITLE });
    await expect(jobHeading).toBeVisible();
    await expect(page.getByText(/\d+ jobs? found/)).toBeVisible();

    // 3. Apply to the job (or accept that the demo candidate already applied on a previous run)
    const card = jobHeading.locator("xpath=ancestor::div[contains(@class,'rounded-xl')][1]");
    await card.getByRole("button", { name: "Apply Now" }).click();
    await card.getByPlaceholder("Short cover note (optional)...").fill("E2E: keen on release engineering.");
    await card.getByRole("button", { name: "Submit Application" }).click();
    await expect(
      page.getByText(/Application submitted!|You have already applied to this job/),
    ).toBeVisible();

    // 4. Demo Employer logs in and advances the candidate to INTERVIEW
    await demoLogin(page, "Demo Employer");
    await expect(page).toHaveURL(/\/admin\/dashboard/);
    await expect(page.getByRole("heading", { name: "Employer Dashboard" })).toBeVisible();

    const stageGroup = page
      .getByRole("group", { name: "Pipeline stage for Demo Candidate" })
      .first();
    await expect(stageGroup).toBeVisible();
    const interviewButton = stageGroup.getByRole("button", { name: "INTERVIEW", exact: true });
    await interviewButton.click();
    await expect(interviewButton).toHaveAttribute("aria-pressed", "true");
  });
});
