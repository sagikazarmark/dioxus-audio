import { chromium } from "@playwright/test";
import { existsSync } from "node:fs";

const { LIGHTPANDA_URL, PLAYWRIGHT_BASE_URL } = process.env;
if (!LIGHTPANDA_URL || !PLAYWRIGHT_BASE_URL) {
  throw new Error("Run inside devenv with Lightpanda and the app server started.");
}

// dx returns 200 during compilation. Wait for the app module in the HTML:
// some dx versions keep Node's build-status WebSocket open after close().
if (process.env.DEMO_PRODUCTION !== "1") {
  console.log(`Waiting for Dioxus at ${PLAYWRIGHT_BASE_URL}`);
  const deadline = Date.now() + 600_000;
  for (;;) {
    try {
      const response = await fetch(PLAYWRIGHT_BASE_URL, {
        headers: { Accept: "text/html" },
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok || !/<script\b[^>]*\bsrc=["'][^"']+\.m?js\b/i.test(await response.text())) {
        throw new Error(`Dioxus module unavailable at ${PLAYWRIGHT_BASE_URL}`);
      }
      break;
    } catch (error) {
      if (Date.now() >= deadline) throw error;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
}
console.log(`Connecting to Lightpanda at ${LIGHTPANDA_URL}`);
const browser = await chromium.connectOverCDP(LIGHTPANDA_URL, { timeout: 10_000 });
try {
  const page = await browser.newPage();
  try {
    page.on("pageerror", (error) => console.error(error.message));
    const response = await page.goto(PLAYWRIGHT_BASE_URL, { waitUntil: "commit", timeout: 30_000 });
    if (!response?.ok()) throw new Error(`Unexpected HTTP status: ${response?.status()}`);
    console.log("Waiting for application content");
    await page.waitForFunction(
      () => document.querySelector("#main")?.textContent.trim().length > 0 &&
        document.querySelector("#main :is(button, input, a[href])"),
      undefined,
      { polling: 250, timeout: 30_000 },
    );
    console.log("Lightpanda: application content and controls present");
    const scenario = new URL("./smoke-scenario.mjs", import.meta.url);
    if (existsSync(scenario)) {
      await (await import(scenario)).default(page, PLAYWRIGHT_BASE_URL);
    }
  } finally {
    await page.close();
  }
} finally {
  await browser.close();
}
