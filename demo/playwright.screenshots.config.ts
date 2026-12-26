import { defineConfig } from "@playwright/test";
import demo from "./playwright.config";

function viewportProject(name: string, width: number, height: number) {
  return {
    name,
    outputDir: `./build/screenshots/${width}x${height}`,
    use: { viewport: { width, height } },
  };
}

export default defineConfig({
  forbidOnly: !!process.env.CI,
  workers: 1,
  globalSetup: demo.globalSetup,
  webServer: demo.webServer,
  testDir: "./e2e",
  testMatch: "screenshots.ts",
  timeout: 180_000,
  use: {
    ...demo.use,
    colorScheme: "light",
    contextOptions: { reducedMotion: "reduce" },
    video: "off",
  },
  projects: [
    viewportProject("mobile", 390, 844),
    viewportProject("tablet", 768, 1024),
    viewportProject("desktop", 1440, 900),
  ],
});
