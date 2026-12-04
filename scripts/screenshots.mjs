// Captures the portfolio screenshots + cover image.
// Usage: BASE_URL=http://localhost:3000 node scripts/screenshots.mjs   (app must be running)
// Output: screenshots/*.png (1440x900 desktop, 390x844 mobile) and screenshots/cover.png (1600x1200).
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "screenshots");
await mkdir(out, { recursive: true });
const shot = (name) => path.join(out, `${name}.png`);

const browser = await chromium.launch();

// Each run opens its own private copy of the sample workspace.
async function openSample(page) {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await page.locator('button:visible:has-text("Open the sample workspace")').click();
  await page.waitForURL(/\/app/);
}

async function desktop() {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();

  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.screenshot({ path: shot("landing") });
  await openSample(page);

  await page.goto(`${BASE}/app`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await page.screenshot({ path: shot("pipeline") });

  await page.goto(`${BASE}/app/leads/lead_009`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await page.screenshot({ path: shot("lead-detail") });

  await page.goto(`${BASE}/app/workflows`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await page.getByTestId("test-run").click();
  await page.waitForTimeout(3300); // mid-run: a few steps logged, one node active
  await page.screenshot({ path: shot("workflow-test-run") });

  await page.goto(`${BASE}/app/insights`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: shot("insights") });
  await ctx.close();
}

async function mobile() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.screenshot({ path: shot("landing-mobile") });
  await openSample(page);
  await page.goto(`${BASE}/app`, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await page.screenshot({ path: shot("pipeline-mobile") });
  await ctx.close();
}

async function cover() {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(pathToFileURL(path.join(root, "scripts/cover/cover.html")).href, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  await page.screenshot({ path: shot("cover") });
  await ctx.close();
}

// ONLY=cover regenerates just the cover from existing screenshots.
if (process.env.ONLY !== "cover") {
  await desktop();
  await mobile();
}
await cover();
await browser.close();
console.log(`Saved screenshots to ${out}`);
