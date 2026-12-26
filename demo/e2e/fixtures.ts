import { expect } from "@playwright/test";
import { test as base } from "./browser-health";

type DemoFixtures = {
  openRoute: (path: string, heading: string) => Promise<void>;
};

export const test = base.extend<DemoFixtures>({
  openRoute: async ({ page }, use) => {
    await use(async (path, heading) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(
        page.getByRole("heading", { level: 1, name: heading }),
      ).toBeVisible();
    });
  },
});

export { expect } from "@playwright/test";
