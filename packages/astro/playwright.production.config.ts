import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_BASE_URL;

if (!baseURL) {
  throw new Error("PLAYWRIGHT_BASE_URL is required for production smoke tests.");
}

const targetURL = new URL(baseURL);

if (!/^https?:$/.test(targetURL.protocol)) {
  throw new Error("PLAYWRIGHT_BASE_URL must use HTTP or HTTPS.");
}

export default defineConfig({
  testDir: "./e2e",
  testMatch: "production.smoke.spec.ts",
  forbidOnly: true,
  retries: 2,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: targetURL.toString(),
    screenshot: "only-on-failure",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
