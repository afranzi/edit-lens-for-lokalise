/* Loads the real extension in Chrome; both Lokalise hosts resolve to a local fake. */
const https = require("https"), path = require("path"), fs = require("fs"), os = require("os"), { execSync } = require("child_process"), assert = require("assert");
const { chromium } = require("playwright"), F = require("../demo/fixtures.js"), { page: tpl } = require("../demo/build.js");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "td-")), shots = process.argv[2];
execSync(`openssl req -x509 -newkey rsa:2048 -nodes -keyout ${dir}/k -out ${dir}/c -days 2 -subj /CN=localhost 2>/dev/null`);
const log = []; let limited = 0;
const srv = https.createServer({ key: fs.readFileSync(dir + "/k"), cert: fs.readFileSync(dir + "/c") }, (q, r) => {
  const u = new URL(q.url, "https://" + q.headers.host), send = (c, b, h) => { r.writeHead(c, { "content-type": "application/json", ...h }); r.end(JSON.stringify(b)); };
  if (u.hostname === "app.lokalise.com") { r.writeHead(200, { "content-type": "text/html", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'none'; connect-src 'none'" }); return r.end(tpl(F.tasks)); }
  log.push({ t: Date.now(), m: q.method, p: u.pathname + u.search });
  if (q.headers["x-api-token"] !== "good") return send(401, { error: { message: "Invalid `X-Api-Token` header", code: 401 } });
  if (u.pathname === "/api2/projects") return send(200, { projects: [{ project_id: "aaaa.1111" }] });
  if (u.pathname === "/api2/projects/aaaa.1111/contributors/me") return send(200, { project_id: "aaaa.1111", contributor: { user_id: 7, email: "mara@example.com", fullname: "Mara Klein" } });
  if (!u.pathname.startsWith("/api2/projects/aaaa.1111/tasks")) return send(404, { error: { message: "Not found", code: 404 } });
  const m = /tasks\/(\d+)\/edit-metrics(\/keys)?$/.exec(u.pathname);
  const one = /tasks\/(\d+)$/.exec(u.pathname); if (one) return send(200, { project_id: "aaaa.1111", task: F.tasks.find((t) => t.task_id === Number(one[1])) });
  if (!m) return send(200, { project_id: "aaaa.1111", tasks: F.tasks });
  if (!m[2]) { if (m[1] === "480101" && !limited++) return send(429, { error: { message: "Too many requests", code: 429 } }); return send(200, { data: F.metrics[m[1]] }); }
  const k = F.keys(Number(m[1]), u.searchParams.get("lang_id"), u.searchParams.get("edit_type"), u.searchParams.get("cursor"), Number(u.searchParams.get("limit")));
  send(200, { data: { task_id: Number(m[1]), status: k.status, keys: k.keys } }, k.next ? { "X-Pagination-Next-Cursor": k.next } : {});
});
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const port = srv.address().port, ext = path.join(__dirname, "..", "extension");
  const ctx = await chromium.launchPersistentContext(dir + "/p", { headless: false, channel: process.env.TD_CHANNEL, executablePath: process.env.TD_CHROME, viewport: { width: 1440, height: 900 }, ignoreHTTPSErrors: true,
    args: ["--headless=new", "--no-sandbox", "--no-proxy-server", "--ignore-certificate-errors", `--disable-extensions-except=${ext}`, `--load-extension=${ext}`, `--host-resolver-rules=MAP app.lokalise.com:443 127.0.0.1:${port}, MAP api.lokalise.com:443 127.0.0.1:${port}`] });
  const sw = ctx.serviceWorkers()[0] || (await ctx.waitForEvent("serviceworker", { timeout: 15000 }));
  const id = new URL(sw.url()).host, errs = [];
  const url = "https://app.lokalise.com/tasks/aaaa.1111/";
  const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  await p.goto(url); await p.getByRole("button", { name: "Set up Edit Lens" }).waitFor();
  const o = await ctx.newPage(); await o.goto(`chrome-extension://${id}/options.html`);
  const disk = () => o.evaluate(async () => JSON.stringify(await chrome.storage.local.get(null))), save = () => o.click("#save");
  if (shots) await o.screenshot({ path: shots + "/opt-setup.png", fullPage: true });
  await save(); await o.getByText("Paste a token first").waitFor();
  await o.fill("#token", "bad"); await save(); await o.getByText("Nothing was changed").waitFor(); assert.equal(await disk(), "{}");
  await o.fill("#token", "good"); await save(); await o.getByText("Connected.").waitFor(); assert.equal(JSON.parse(await disk()).token, "good"); await o.getByText("Connected as Mara Klein (mara@example.com)").waitFor();
  await o.evaluate(() => chrome.storage.local.remove("owner")); await o.reload(); await o.getByText("Connected as Mara Klein").waitFor(); // a token saved by an older version
  if (shots) await o.screenshot({ path: shots + "/opt-ready.png", fullPage: true });
  const viewBtn = p.getByRole("button", { name: "View changes", exact: true }).first();
  await p.bringToFront(); await viewBtn.waitFor({ timeout: 15000 }); assert.equal(await p.getByRole("button", { name: "Set up Edit Lens" }).count(), 0, "the open tab recovered without a reload");
  await o.bringToFront(); await o.click("#edit"); await o.fill("#token", "bad"); await save(); await o.getByText("Nothing was changed").waitFor(); assert.equal(JSON.parse(await disk()).token, "good", "a rejected token doesn't replace a good one");
  await o.click("#cancel"); await o.click("#remove"); await o.getByText("Token removed").waitFor(); assert.equal(await disk(), "{}");
  await o.fill("#token", "good"); await save(); await o.getByText("Connected.").waitFor();
  await o.getByLabel("Split", { exact: true }).check(); await p.bringToFront(); await p.getByRole("button", { name: "View changes", exact: true }).first().click(); await p.locator(".rows.split .r.k").first().waitFor(); await p.keyboard.press("Escape");
  await o.bringToFront(); await o.locator("#ter").check(); await o.waitForTimeout(200); await p.bringToFront(); await p.getByRole("button", { name: "View changes", exact: true }).first().click();
  await p.locator(".r.k").first().waitFor(); assert.equal(await p.getByRole("button", { name: "Sort by TER" }).getAttribute("aria-pressed"), "true"); assert.match(await p.locator(".r.k").first().innerText(), /0\.50/); await p.keyboard.press("Escape");
  await o.bringToFront(); if (shots) await o.screenshot({ path: shots + "/opt-ready.png", fullPage: true }); await o.locator("#ter").uncheck(); await o.getByLabel("Inline", { exact: true }).check(); await o.waitForTimeout(200);
  assert.match(await p.evaluate(() => typeof chrome === "undefined" || !chrome.storage ? "no" : "yes"), /no/); limited = 0; log.length = 0;
  await p.bringToFront(); await p.reload();
  const view = p.getByRole("button", { name: "View changes", exact: true });
  await view.nth(2).waitFor({ timeout: 15000 }); await p.waitForTimeout(800);
  const since = (n) => log.slice(n).map((x) => x.p.replace("/api2/projects/aaaa.1111/tasks", "")), boot = log.filter((x) => x.p.includes("/tasks"));
  const people = boot.filter((x) => !/\/edit-metrics$/.test(x.p)).map((x) => x.p.split("/").pop());
  assert.deepEqual(people, ["480101"], "page load asks for summaries, plus assignees of the one expanded card");
  assert.match(await p.locator(".langs").first().innerText(), /2 assignees[\s\S]*Aya Mori[\s\S]*Diego Ramos/);
  assert.ok(!boot.some((x) => x.p.includes("480105")), "open tasks are not requested");
  assert.equal(await view.count(), 3);
  assert.equal(await p.locator('[data-edit-lens="TER"]').count(), 5);
  if (shots) await p.screenshot({ path: shots + "/page.png" });
  let n = log.length; await view.first().click(); await p.getByText("1 to 6 of 6 keys").waitFor();
  assert.ok(since(n).length === 3 && since(n).every((x) => /keys\?/.test(x) && !/unchanged/.test(x)), "unchanged keys stay on the server: " + since(n));
  assert.equal(await p.locator("dialog input[type=checkbox]").count(), 0);
  if (shots) await p.screenshot({ path: shots + "/inline.png" });
  await p.keyboard.press("j"); await p.locator(".r.cur").waitFor();
  await p.getByRole("button", { name: "Split" }).click(); 
  const lines = await p.locator(".r.k").evaluateAll((x) => x.map((y) => (y.querySelector(".or i") || {}).className || "none").join());
  assert.equal(lines, "machine_translation,ai,translation_memory,ai,translation_memory,none");
  assert.ok(await p.evaluate(() => { const s = [...document.documentElement.children].map((x) => x.shadowRoot).find((x) => x && x.querySelector("dialog[open]")), c = (q) => getComputedStyle(s.querySelector(q)).backgroundColor; return c(".or .ai") === c(".leg .ai") && c(".or .ai") !== c(".or .translation_memory"); }), "line and legend share colours");
  await p.locator(".or").nth(1).hover(); await p.locator(".tip.show").getByText("Starting text by Lokalise AI").waitFor(); assert.equal(await p.locator(".r.k .ais").allInnerTexts().then((x) => x.join()), "-,91,-,82,-,-"); await p.waitForTimeout(250); if (shots) await p.screenshot({ path: shots + "/line.png" });
  assert.equal(await p.locator(".r.k .au").first().innerText(), "MK");
  await p.locator(".r.k .au .av").nth(2).hover(); await p.locator(".tip.show").getByText("Mara Klein").waitFor(); await p.waitForTimeout(250);
  { const t = await p.locator(".tip").boundingBox(), v = p.viewportSize(); assert.ok(t.x >= 0 && t.y >= 0 && t.x + t.width <= v.width && t.y + t.height <= v.height, "tooltip stays on screen"); }
  if (shots) await p.screenshot({ path: shots + "/tip.png" });
  await p.mouse.move(5, 5); await p.locator(".tip.show").waitFor({ state: "detached" });
  n = log.length; await p.getByRole("button", { name: /^All/ }).click(); await p.getByRole("button", { name: "Sort by TER" }).click(); await p.locator(".r.k").nth(8).waitFor();
  assert.ok(since(n).every((x) => /edit_type=unchanged/.test(x)), "only the missing type is fetched");
  assert.match(await p.locator(".r.k").first().innerText(), /pay_now|cart/);
  const [dl] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Export CSV" }).click()]);
  const csv = fs.readFileSync(await dl.path(), "utf8"); assert.match(csv, /Jetzt \{amount\} bezahlen/); assert.equal(csv.split("\r\n").length, 10);
  await p.keyboard.press("Escape"); assert.equal(await p.locator("dialog[open]").count(), 0);
  await p.getByRole("button", { name: "View changes in Japanese" }).click(); await p.locator(".r.k").waitFor();
  assert.equal(await p.locator(".tab[aria-selected=true]").innerText(), "Japanese1");
  if (shots) await p.screenshot({ path: shots + "/japanese.png" });
  await p.keyboard.press("Escape"); await p.evaluate(() => document.body.classList.add("dark"));
  await view.first().click(); await p.getByText("1 to 6 of 6 keys").waitFor(); await p.getByRole("button", { name: /^All/ }).click(); await p.locator(".av.q").hover(); await p.locator(".tip.show").getByText("Unknown author").waitFor(); await p.waitForTimeout(250); if (shots) await p.screenshot({ path: shots + "/dark.png" }); await p.keyboard.press("Escape");
  await p.evaluate(() => document.body.classList.remove("dark"));
  // 40 languages, 3,200 keys
  const card = p.locator('[aria-label="Task card"]').nth(1), wide = card.locator('[aria-label$="Language"]');
  await wide.evaluate((x) => x.classList.add("on")); assert.equal(await card.locator("button.lr").count(), 10);
  if (shots) await card.screenshot({ path: shots + "/bigcard.png" });
  await card.getByRole("button", { name: "Show all 40 languages" }).click(); assert.equal(await card.locator("button.lr").count(), 40);
  await card.getByRole("button", { name: "Show the 10 most changed" }).click();
  const first = () => p.locator(".kn").first().innerText();
  n = log.length; await view.nth(1).click(); await p.getByText("This covers the 100 keys loaded so far, out of 640.").waitFor(); // sorting was left on
  await p.getByRole("button", { name: "Sort by TER" }).click(); await p.getByText("1 to 50 of 640 keys").waitFor(); assert.equal(since(n).length, 1);
  await p.getByRole("button", { name: "Next" }).click(); await p.getByText("51 to 100 of 640").waitFor(); assert.equal(since(n).length, 1, "page 2 was already here");
  await p.getByRole("button", { name: "Next" }).click(); await p.getByText("101 to 150 of 640").waitFor(); assert.equal(since(n).length, 2); assert.equal(await first(), "catalogue.item_0101");
  await p.getByRole("button", { name: "Sort by TER" }).click(); await p.getByText("This covers the 200 keys loaded so far, out of 640.").waitFor(); assert.equal(since(n).length, 2, "sorting doesn't download by itself");
  const seenAt = async (q) => { const b = await p.locator(q).first().boundingBox(); return b.y > 0 && b.y < 500; };
  assert.ok(await seenAt(".notice") && await seenAt(".r.k"), "notice and first row are in view after sorting from the bottom");
  if (shots) await p.screenshot({ path: shots + "/big.png" });
  await p.getByRole("button", { name: "Load all 640 keys" }).click(); await p.getByRole("button", { name: "Stop" }).click(); await p.getByText(/This covers the \d00 keys/).waitFor();
  await p.getByRole("button", { name: "Load all 640 keys" }).click(); await p.getByText("1 to 50 of 640 keys").waitFor(); await p.locator(".notice").waitFor({ state: "hidden" });
  assert.equal(await p.locator(".r.k").count(), 50);
  await p.getByLabel("Find a key or text").fill("item_0007"); await p.getByText("1 to 1 of 1 key").waitFor();
  await p.getByRole("button", { name: /Italian, 640 changed/ }).click(); if (shots) await p.screenshot({ path: shots + "/menu.png" });
  await p.keyboard.press("Escape"); assert.equal(await p.locator("dialog[open]").count(), 1, "Escape closes the list first"); assert.equal(await p.locator(".pop").isVisible(), false);
  await p.getByRole("button", { name: /Italian, 640 changed/ }).click(); await p.keyboard.type("cata"); await p.keyboard.press("Enter"); await p.getByRole("button", { name: /^Catalan, / }).waitFor(); await p.locator(".r.k").first().waitFor();
  await p.keyboard.press("Escape"); assert.equal(await p.locator("dialog[open]").count(), 0);
  await sw.evaluate(async () => { const [t] = await chrome.tabs.query({ active: true, currentWindow: true }); await chrome.tabs.sendMessage(t.id, { op: "openList" }); });
  await p.getByText("5 of 5 closed cards").waitFor(); await p.locator(".task").first().waitFor(); assert.equal(await p.locator(".task").count(), 5);
  // A page script can't reach the token, and only GETs left the browser, spaced under the limit.
  assert.ok(log.every((x) => x.m === "GET"));
  for (let i = 6; i < log.length; i++) assert.ok(log[i].t - log[i - 6].t >= 1000, "never 7 requests within a second");
  execSync("node " + JSON.stringify(path.join(__dirname, "../demo/build.js")));
  const demo = await ctx.newPage(); await demo.goto("file://" + path.join(__dirname, "../demo/demo.html")); await demo.getByRole("button", { name: "View changes", exact: true }).first().click(); await demo.locator(".r.k").first().waitFor(); // the demo still works
  console.log("e2e ok,", log.length, "API calls; page errors:", errs.length ? errs : "none");
  await ctx.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
