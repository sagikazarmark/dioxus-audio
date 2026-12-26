import { expect, test as base } from "@playwright/test";

// Some demos deliberately abort requests or exercise failing media sources.
export const test = base.extend<{ strictNetwork: boolean; browserHealth: void }>({
  strictNetwork: [false, { option: true }],
  browserHealth: [
    async ({ page, strictNetwork }, use, testInfo) => {
      const logs: string[] = [];
      const errors: string[] = [];
      page.on("pageerror", (error) => {
        const message = error.stack ?? error.message;
        logs.push(message);
        errors.push(message);
      });
      page.on("console", (message) => {
        const entry = `console.${message.type()}: ${message.text()}`;
        logs.push(entry);
        const favicon = message.location().url.endsWith("/favicon.ico") && message.text().includes("404");
        if (strictNetwork && message.type() === "error" && !favicon) errors.push(entry);
      });
      page.on("requestfailed", (request) => {
        const entry = `${request.method()} ${request.url()} ${request.failure()?.errorText ?? ""}`;
        logs.push(entry);
        if (strictNetwork) errors.push(entry);
      });
      await use();
      if (errors.length || testInfo.status !== testInfo.expectedStatus) {
        await testInfo.attach("browser.log", {
          body: logs.join("\n"),
          contentType: "text/plain",
        });
      }
      expect(errors, errors.join("\n")).toEqual([]);
    },
    { auto: true },
  ],
});
