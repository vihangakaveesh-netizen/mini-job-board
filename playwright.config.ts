import { defineConfig, devices } from "@playwright/test";

/**
 * E2E configuration for mini-job-board.
 *
 * Prerequisites: `DATABASE_URL` and `JWT_SECRET` must be set (see `.env.example`)
 * and the schema applied (`npx prisma db push`). Demo accounts and sample jobs are
 * seeded by the 1-click demo login endpoint.
 *
 * Set `E2E_BASE_URL` to test an already-running or deployed instance; the local
 * dev server is then not started.
 */
const externalBaseUrl = process.env.E2E_BASE_URL;
const baseURL = externalBaseUrl || "http://127.0.0.1:3000";

export default defineConfig({
  testDir: "./e2e",
  timeout: 120_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: externalBaseUrl
    ? undefined
    : {
        command: "npm run dev -- --hostname 127.0.0.1 --port 3000",
        url: "http://127.0.0.1:3000",
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
});
