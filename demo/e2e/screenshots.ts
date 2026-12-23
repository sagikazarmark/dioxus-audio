import path from "node:path";

import { expect, test } from "./fixtures";

test("capture every demo page", async ({ page }, testInfo) => {
  async function open(route: string) {
    const response = await page.goto(route, { waitUntil: "domcontentloaded" });
    expect(response?.status(), route).toBe(200);
    await expect(page.locator("h1")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
  }

  await page.addInitScript(() => localStorage.setItem("demo-theme", "light"));
  await open("/");
  const links = page
    .getByRole("navigation", { name: "Demo navigation" })
    .locator("a[href]");
  await expect(links.first()).toBeVisible();
  const routes = await links.evaluateAll((anchors: HTMLAnchorElement[]) =>
    anchors.filter((a) => a.origin === location.origin).map((a) => a.pathname),
  );

  for (const route of new Set(["/", ...routes, "/not-a-documented-route"])) {
    await test.step(route, async () => {
      if (route !== "/") await open(route);
      const name =
        route === "/" ? "overview" : route.slice(1).replaceAll("/", "-");
      await page.screenshot({
        path: path.join(testInfo.project.outputDir, `${name}.png`),
        animations: "disabled",
        fullPage: true,
      });
    });
  }
});
