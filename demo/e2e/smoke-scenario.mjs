export default async function playback(page, baseURL) {
  await page.goto(new URL("/playback", baseURL).href, { waitUntil: "commit" });
  const speed = page.locator('[aria-label="Playback speed: 1x"]');
  await speed.evaluate((button) => button.click(), undefined, { timeout: 15_000 });
  await page.locator('[aria-label="Playback speed: 1.5x"]').waitFor({
    state: "attached",
    timeout: 5000,
  });
  console.log("Lightpanda: changed playback speed");
}
