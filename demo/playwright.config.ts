import { defineConfig, devices } from "@playwright/test";

const production = process.env.DEMO_PRODUCTION === "1";
const port = process.env.PLAYWRIGHT_PORT ?? "18188";
const baseURL = production
  ? `http://127.0.0.1:${port}`
  : process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:8080";

export default defineConfig({
  globalSetup: production ? undefined : "./e2e/readiness.ts",
  webServer: production
    ? {
        command: "caddy run --config playwright.Caddyfile --adapter caddyfile",
        env: { PLAYWRIGHT_PORT: port },
        url: baseURL,
      }
    : undefined,
  testDir: "./e2e",
  outputDir: "./build/playwright/test-results",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [
    ["line"],
    ["html", { open: "never", outputFolder: "./build/playwright/report" }],
  ],
  timeout: 45_000,
  expect: {
    timeout: 30_000,
  },
  use: {
    ...devices["Desktop Chrome"],
    channel: "chromium",
    baseURL,
    permissions: ["microphone"],
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    launchOptions: {
      args: [
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
        "--autoplay-policy=no-user-gesture-required",
      ],
    },
  },
  projects: [{ name: "chromium" }],
});
