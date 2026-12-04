// End-to-end flow test: auth, isolation, inbound URL, sample workspace, mobile.
// Usage: BASE_URL=http://localhost:3000 node scripts/smoke.mjs   (app must be running; restart it
// between runs, because sign-in attempts are rate-limited per IP)
import { mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium, request as pwRequest } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SHOTS = process.env.SHOT_DIR ?? path.join(tmpdir(), "leadloop-smoke");
await mkdir(SHOTS, { recursive: true });
const stamp = Date.now().toString(36);
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? `  (${detail})` : ""}`);
};
const errors = [];
const watch = (page, tag) => {
  page.on("pageerror", (e) => errors.push(`${tag} pageerror: ${e}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${tag} console: ${m.text()}`));
};

const browser = await chromium.launch();
// A timezone far from UTC, so date formatting that differs between server and browser shows up as a hydration error.
const newCtx = (opts = {}) => browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: "Pacific/Auckland", ...opts });

// 1. Signed out: redirect + 401s
{
  const ctx = await newCtx();
  const page = await ctx.newPage();
  watch(page, "signedout");
  await page.goto(`${BASE}/app/insights`);
  check("signed-out /app redirects to /login", page.url().includes("/login"), page.url());
  for (const path of ["/api/leads", "/api/leads/lead_001", "/api/settings", "/api/workflows", "/api/status"]) {
    const r = await page.request.get(`${BASE}${path}`);
    check(`signed-out GET ${path} -> 401`, r.status() === 401, String(r.status()));
  }
  for (const [method, path] of [["post", "/api/simulate"], ["post", "/api/leads"], ["delete", "/api/leads/lead_001"], ["post", "/api/workspace/reset"]]) {
    const r = await page.request[method](`${BASE}${path}`, { data: {} });
    check(`signed-out ${method.toUpperCase()} ${path} -> 401`, r.status() === 401, String(r.status()));
  }
  for (const path of ["/", "/pricing", "/docs", "/changelog", "/security", "/login", "/signup"]) {
    const r = await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
    check(`page ${path} 200`, r.status() === 200);
    await page.screenshot({ path: `${SHOTS}/page${path === "/" ? "-home" : path.replace("/", "-")}.png`, fullPage: true });
  }
  const before = errors.length;
  const r404 = await page.goto(`${BASE}/nope`, { waitUntil: "networkidle" });
  check("unknown page 404", r404.status() === 404);
  errors.splice(before); // the browser logs the expected 404 itself
  await ctx.close();
}

// 2. Sign up A -> empty first-run state
const emailA = `alex.${stamp}@example.com`;
const emailB = `blair.${stamp}@example.com`;
const password = "correct-horse-42";
const ctxA = await newCtx();
const pageA = await ctxA.newPage();
watch(pageA, "A");
await pageA.goto(`${BASE}/signup`);
await pageA.fill('input[name=name]:visible', "Alex Rivera");
await pageA.fill('input[name=company]:visible', "Rivera Labs");
await pageA.fill('input[name=email]:visible', emailA);
await pageA.fill('input[name=password]:visible', password);
await pageA.click('button[type=submit]:visible:has-text("Create workspace")');
await pageA.waitForURL(/\/app/);
await pageA.waitForSelector('[data-testid=first-run]');
check("sign-up lands in empty first-run state", await pageA.isVisible('[data-testid=first-run]'));
const leadsA0 = await (await pageA.request.get(`${BASE}/api/leads`)).json();
check("new account has 0 leads", Array.isArray(leadsA0.leads ?? leadsA0) && (leadsA0.leads ?? leadsA0).length === 0);
const inboundUrl = await pageA.locator('[data-testid=inbound-url]').first().evaluate((el) => el.value ?? el.textContent);
check("first-run shows inbound URL", /\/api\/inbound\/llk_/.test(inboundUrl), inboundUrl);
await pageA.screenshot({ path: `${SHOTS}/app-first-run.png`, fullPage: true });

// 3. Inbound POST (public) lands in A
{
  const api = await pwRequest.newContext();
  const r = await api.post(inboundUrl.trim(), {
    data: { full_name: "Dana Whitfield", work_email: "dana@brightpath.example", company_name: "Brightpath", source: "website_form", project_details: "Series A B2B SaaS, about 40 people. Need a new marketing site in Next.js within 6 weeks. Budget around $25k." },
  });
  const body = await r.json();
  check("inbound JSON POST -> 201 with tier", r.status() === 201 && !!body.tier, `${r.status()} ${body.tier} ${body.score}`);
  const form = await api.post(inboundUrl.trim(), { form: { name: "Sam Ortiz", email: "sam@ortiz.example", message: "Hi, looking for a quick logo, small budget." } });
  check("inbound form POST -> 201", form.status() === 201, String(form.status()));
  const bad = await api.post(inboundUrl.trim(), { data: { name: "x" } });
  check("inbound invalid -> 422", bad.status() === 422, String(bad.status()));
  const unknown = await api.post(`${BASE}/api/inbound/llk_d3MtZmFrZWZha2U.0000000000000000000000000000000`, { data: {} });
  check("inbound tampered key -> 404", unknown.status() === 404, String(unknown.status()));
  const big = await api.post(inboundUrl.trim(), { data: { name: "x", email: "a@b.co", message: "y".repeat(20000) } });
  check("inbound oversized -> 413", big.status() === 413, String(big.status()));
  const pre = await api.fetch(inboundUrl.trim(), { method: "OPTIONS" });
  check("inbound OPTIONS CORS", pre.status() === 204 && pre.headers()["access-control-allow-origin"] === "*");
  await api.dispose();
}
await pageA.goto(`${BASE}/app`, { waitUntil: "networkidle" });
const rowsA = await pageA.locator('[data-testid=lead-row]:visible').count();
check("inbound leads appear in A's pipeline", rowsA === 2, `${rowsA} rows`);
await pageA.screenshot({ path: `${SHOTS}/app-pipeline-a.png`, fullPage: true });
const leadsA = (await (await pageA.request.get(`${BASE}/api/leads`)).json());
const leadIdA = (leadsA.leads ?? leadsA)[0].id;

// manual add via API
{
  const r = await pageA.request.post(`${BASE}/api/leads`, { data: { name: "Priya Shah", email: "priya@shah.example", company: "Shah Co", message: "We need a brand refresh and website, budget $18k, start next month." } });
  check("manual add lead -> 201", r.status() === 201, String(r.status()));
}

// 4. Sign up B, cross-workspace isolation
const ctxB = await newCtx();
const pageB = await ctxB.newPage();
watch(pageB, "B");
await pageB.goto(`${BASE}/signup`);
await pageB.fill('input[name=name]:visible', "Blair Chen");
await pageB.fill('input[name=company]:visible', "Chen Studio");
await pageB.fill('input[name=email]:visible', emailB);
await pageB.fill('input[name=password]:visible', password);
await pageB.click('button[type=submit]:visible:has-text("Create workspace")');
await pageB.waitForURL(/\/app/);
{
  const g = await pageB.request.get(`${BASE}/api/leads/${leadIdA}`);
  check("B GET A's lead -> 404", g.status() === 404, String(g.status()));
  const p = await pageB.request.patch(`${BASE}/api/leads/${leadIdA}`, { data: { stage: "won" } });
  check("B PATCH A's lead -> 404", p.status() === 404, String(p.status()));
  const d = await pageB.request.delete(`${BASE}/api/leads/${leadIdA}`);
  check("B DELETE A's lead -> 404", d.status() === 404, String(d.status()));
  const dr = await pageB.request.post(`${BASE}/api/leads/${leadIdA}/draft`, { data: { variant: "shorter" } });
  check("B draft A's lead -> 404", dr.status() === 404, String(dr.status()));
  await pageB.goto(`${BASE}/app/leads/${leadIdA}`, { waitUntil: "networkidle" });
  const body = await pageB.textContent("body");
  check("B opens A's lead page -> not-found UI", body.includes("This page doesn't exist") && !body.includes("Dana Whitfield") && !body.includes("Sam Ortiz") && !body.includes("Priya"));
  const still = await pageA.request.get(`${BASE}/api/leads/${leadIdA}`);
  check("A's lead untouched", still.status() === 200 && (await still.json()).lead?.stage !== "won");
  const bLeads = await (await pageB.request.get(`${BASE}/api/leads`)).json();
  check("B sees 0 leads", (bLeads.leads ?? bLeads).length === 0);
}

// 5. Tampered cookie -> 401
{
  const cookies = await ctxB.cookies();
  const session = cookies.find((c) => c.name === "ll_session");
  check("session cookie is httpOnly", !!session?.httpOnly);
  const ctxT = await newCtx();
  const [payload, sig] = session.value.split(".");
  const decoded = JSON.parse(Buffer.from(payload, "base64url").toString());
  decoded.workspace = "ws-00000000-0000-0000-0000-000000000000";
  const forged = Buffer.from(JSON.stringify(decoded)).toString("base64url") + "." + sig;
  await ctxT.addCookies([{ ...session, value: forged }]);
  const r = await ctxT.request.get(`${BASE}/api/leads`);
  check("tampered cookie -> 401", r.status() === 401, String(r.status()));
  const pg = await ctxT.newPage();
  await pg.goto(`${BASE}/app`);
  check("tampered cookie /app -> /login", pg.url().includes("/login"));
  await ctxT.close();
}

// 6. Lead detail + delete in A
await pageA.goto(`${BASE}/app/leads/${leadIdA}`, { waitUntil: "networkidle" });
check("lead detail renders", await pageA.isVisible('[data-testid=score-breakdown]'));
await pageA.screenshot({ path: `${SHOTS}/app-lead-a.png`, fullPage: true });
pageA.once("dialog", (d) => d.accept());
await pageA.click('[data-testid=delete-lead]');
await pageA.waitForURL((u) => u.pathname === "/app");
const afterDel = await pageA.request.get(`${BASE}/api/leads/${leadIdA}`);
check("delete lead removes it", afterDel.status() === 404, String(afterDel.status()));

// 7. Wrong password, duplicate sign-up, sign out, sign in
{
  const ctx = await newCtx();
  const page = await ctx.newPage();
  watch(page, "auth");
  await page.goto(`${BASE}/login`);
  await page.fill('input[name=email]:visible', emailA);
  await page.fill('input[name=password]:visible', "wrong-password-1");
  await page.click('button[type=submit]:visible:has-text("Sign in")');
  await page.waitForSelector("p[role=alert]");
  check("wrong password shows error", (await page.textContent("p[role=alert]")).includes("incorrect"));
  await page.screenshot({ path: `${SHOTS}/auth-wrong-password.png` });
  await page.goto(`${BASE}/signup`);
  await page.fill('input[name=name]:visible', "Alex Again");
  await page.fill('input[name=company]:visible', "Dup");
  await page.fill('input[name=email]:visible', emailA.toUpperCase());
  await page.fill('input[name=password]:visible', password);
  await page.click('button[type=submit]:visible:has-text("Create workspace")');
  await page.waitForSelector("p[role=alert]");
  check("duplicate sign-up rejected", (await page.textContent("p[role=alert]")).includes("already exists"));
  await ctx.close();
}
await pageA.goto(`${BASE}/app`, { waitUntil: "networkidle" });
await pageA.click('button[aria-label="Sign out"]:visible');
await pageA.waitForURL((u) => !u.pathname.startsWith("/app"));
check("sign out leaves app", !pageA.url().includes("/app"), pageA.url());
check("after sign out API -> 401", (await pageA.request.get(`${BASE}/api/leads`)).status() === 401);
await pageA.goto(`${BASE}/login`);
await pageA.fill('input[name=email]:visible', emailA);
await pageA.fill('input[name=password]:visible', password);
await pageA.click('button[type=submit]:visible:has-text("Sign in")');
await pageA.waitForURL(/\/app/);
const back = await (await pageA.request.get(`${BASE}/api/leads`)).json();
check("sign back in sees own leads", (back.leads ?? back).length === 2, `${(back.leads ?? back).length}`);

// settings save
await pageA.goto(`${BASE}/app/settings`, { waitUntil: "networkidle" });
await pageA.screenshot({ path: `${SHOTS}/app-settings-a.png`, fullPage: true });

// 8. Sample workspace (two visitors get separate copies)
const ctxS = await newCtx();
const pageS = await ctxS.newPage();
watch(pageS, "sample");
await pageS.goto(`${BASE}/login`);
await pageS.click('button:visible:has-text("Open the sample workspace")');
await pageS.waitForURL(/\/app/);
await pageS.waitForSelector('[data-testid=lead-row]');
const sRows = await pageS.locator('[data-testid=lead-row]:visible').count();
check("sample workspace has 40 leads", sRows === 40, `${sRows}`);
await pageS.screenshot({ path: `${SHOTS}/app-sample-pipeline.png`, fullPage: true });
const sLeads = (await (await pageS.request.get(`${BASE}/api/leads`)).json());
const sId = (sLeads.leads ?? sLeads)[0].id;
await pageS.request.delete(`${BASE}/api/leads/${sId}`);
const ctxS2 = await newCtx();
const pageS2 = await ctxS2.newPage();
await pageS2.goto(`${BASE}/login`);
await pageS2.click('button:visible:has-text("Open the sample workspace")');
await pageS2.waitForURL(/\/app/);
const s2 = await (await pageS2.request.get(`${BASE}/api/leads/${sId}`)).status();
check("second visitor gets own sample copy", s2 === 200, String(s2));
await ctxS2.close();
for (const [path, shot] of [["/app?view=board", "board"], ["/app/insights", "insights"], ["/app/workflows", "routing"], ["/app/settings", "settings"]]) {
  await pageS.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
  await pageS.screenshot({ path: `${SHOTS}/app-sample-${shot}.png`, fullPage: true });
}
await pageS.goto(`${BASE}/app/workflows`, { waitUntil: "networkidle" });
await pageS.waitForTimeout(1500);
await pageS.click('[data-testid=test-run]');
await pageS.waitForSelector('[data-testid=run-log] li', { timeout: 20000 }).catch(() => {});
await pageS.waitForTimeout(4000);
await pageS.screenshot({ path: `${SHOTS}/app-sample-routing-run.png` });
check("routing test run logs steps", (await pageS.locator('[data-testid=run-log] li').count()) > 2);
await pageS.goto(`${BASE}/app/leads/lead_001`, { waitUntil: "networkidle" });
await pageS.screenshot({ path: `${SHOTS}/app-sample-lead.png`, fullPage: true });
const reset = await pageS.request.post(`${BASE}/api/workspace/reset`);
check("sample reset -> 200", reset.ok(), String(reset.status()));
const resetA = await pageA.request.post(`${BASE}/api/workspace/reset`);
check("real workspace reset -> 403", resetA.status() === 403, String(resetA.status()));

// 9. Mobile 390
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, storageState: await ctxS.storageState() });
  const page = await ctx.newPage();
  watch(page, "mobile");
  for (const [path, shot] of [["/", "home"], ["/pricing", "pricing"], ["/docs", "docs"], ["/login", "login"], ["/app", "pipeline"], ["/app/leads/lead_002", "lead"], ["/app/insights", "insights"], ["/app/settings", "settings"]]) {
    await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`mobile ${path} no horizontal overflow`, overflow <= 1, `${overflow}px`);
    await page.screenshot({ path: `${SHOTS}/m-${shot}.png`, fullPage: true });
  }
  await ctx.close();
}

check("zero browser errors", errors.length === 0, errors.slice(0, 5).join(" | "));
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
console.log(JSON.stringify({ emailA, emailB }));
process.exit(failed.length ? 1 : 0);
