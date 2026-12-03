// End-to-end click-through of every page and the main interactions.
// Usage: BASE_URL=http://localhost:3000 node scripts/smoke.mjs   (app must be running)
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "✔" : "✘"} ${name}${detail ? ` — ${detail}` : ""}`);
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

await page.request.post(`${BASE}/api/reset`);

// Landing
await page.goto(BASE, { waitUntil: "networkidle" });
check("landing renders hero", await page.getByRole("heading", { level: 1 }).isVisible());

// Pipeline + drag and drop
await page.goto(`${BASE}/app`, { waitUntil: "networkidle" });
const cards = page.getByTestId("lead-card");
check("pipeline shows seeded leads", (await cards.count()) >= 40, `${await cards.count()} cards`);
const firstNew = page.locator('section[aria-label="New column"] [data-testid="lead-card"]').first();
const company = (await firstNew.locator("p").first().textContent())?.trim();
const target = page.locator('section[aria-label="Contacted column"]');
const from = await firstNew.boundingBox();
const to = await target.boundingBox();
await page.mouse.move(from.x + 40, from.y + 20);
await page.mouse.down();
await page.mouse.move(from.x + 60, from.y + 40, { steps: 5 });
await page.mouse.move(to.x + to.width / 2, to.y + 120, { steps: 20 });
await page.mouse.up();
await page.waitForTimeout(800);
const moved = await target.getByText(company ?? "").count();
check("drag card New → Contacted", moved > 0, company);

// Simulate incoming lead
await page.getByTestId("simulate-lead").first().click();
await page.getByText("Open lead").waitFor({ timeout: 15000 });
check("simulate lead shows workflow toast", true);
await page.getByText("Open lead").click();
await page.waitForURL(/\/app\/leads\//);
check("simulated lead opens detail", true, page.url());

// Lead detail: rewrite + send
await page.goto(`${BASE}/app/leads/lead_009`, { waitUntil: "networkidle" });
check("score breakdown visible", await page.getByTestId("score-breakdown").isVisible());
const body = page.getByLabel("Email body");
const before = await body.inputValue();
await page.getByRole("button", { name: "Make shorter" }).click();
await page.waitForTimeout(1200);
const after = await body.inputValue();
check("make shorter rewrites draft", after.length < before.length, `${before.length} → ${after.length} chars`);
await page.getByRole("button", { name: "More formal" }).click();
await page.waitForTimeout(1200);
check("more formal rewrites draft", (await body.inputValue()).startsWith("Dear"));
await page.getByRole("button", { name: "Regenerate" }).click();
await page.waitForTimeout(1200);
await page.getByTestId("send-email").click();
await page.getByText("Reply sent (simulated)").waitFor({ timeout: 8000 });
check("approve & send logs email", true);

// Workflow test run
await page.goto(`${BASE}/app/workflows`, { waitUntil: "networkidle" });
await page.getByTestId("test-run").click();
await page.waitForTimeout(9000);
const logItems = await page.getByTestId("run-log").locator("li").count();
check("workflow test run logs steps", logItems >= 5, `${logItems} steps`);

// Settings
await page.goto(`${BASE}/app/settings`, { waitUntil: "networkidle" });
check("webhook URL shown", (await page.getByTestId("webhook-url").inputValue()).endsWith("/api/leads"));
await page.getByRole("button", { name: "Direct" }).click();
await page.getByRole("button", { name: "Save settings" }).click();
await page.getByText("Settings saved").waitFor({ timeout: 8000 });
check("settings save", true);

// Insights
await page.goto(`${BASE}/app/insights`, { waitUntil: "networkidle" });
check("insights charts render", (await page.locator(".recharts-surface").count()) >= 3);

// Webhook API
const ok = await page.request.post(`${BASE}/api/leads`, {
  data: { name: "Smoke Test", email: "smoke@example.com", message: "Series A SaaS, redesign in 6 weeks, $20k budget" },
});
check("POST /api/leads → 201", ok.status() === 201, String(ok.status()));
const bad = await page.request.post(`${BASE}/api/leads`, { data: { name: "x" } });
check("invalid payload → 422", bad.status() === 422, String(bad.status()));

await page.request.post(`${BASE}/api/reset`);
await browser.close();

const relevantErrors = errors.filter((e) => !e.includes("Download the React DevTools"));
check("no page errors", relevantErrors.length === 0, relevantErrors.slice(0, 3).join(" | ").slice(0, 300));
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
