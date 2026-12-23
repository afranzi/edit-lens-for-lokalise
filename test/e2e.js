/* Loads the real extension in Chrome; both Lokalise hosts resolve to a local fake. */
const https = require("https"), path = require("path"), fs = require("fs"), os = require("os"), { execSync } = require("child_process"), assert = require("assert");
const { chromium } = require("playwright"), F = require("../demo/fixtures.js"), { page: tpl } = require("../demo/build.js");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "td-")), shots = process.argv[2];
execSync(`openssl req -x509 -newkey rsa:2048 -nodes -keyout ${dir}/k -out ${dir}/c -days 2 -subj /CN=localhost 2>/dev/null`);
const log = [], flags = []; let limited = 0, off = false, broken = 0;
const srv = https.createServer({ key: fs.readFileSync(dir + "/k"), cert: fs.readFileSync(dir + "/c") }, (q, r) => {
  const u = new URL(q.url, "https://" + q.headers.host), send = (c, b, h) => { r.writeHead(c, { "content-type": "application/json", ...h }); r.end(JSON.stringify(b)); };
  if (u.hostname === "app.lokalise.com") { r.writeHead(200, { "content-type": "text/html", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'none'; connect-src 'none'; img-src https://static.lokalise.com" }); return r.end(tpl(F.tasks)); }
  if (u.hostname === "static.lokalise.com") { flags.push({ p: u.pathname, h: q.headers }); if (/ja|xx/.test(u.pathname)) return send(404, {}); r.writeHead(200, { "content-type": "image/svg+xml" }); return r.end('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 23 17"><path fill="#c33" d="M0 0h23v17H0z"/><path fill="#fc3" d="M0 6h23v5H0z"/></svg>'); }
  log.push({ t: Date.now(), m: q.method, p: u.pathname + u.search });
  if (q.headers["x-api-token"] !== "good") return send(401, { error: { message: "Invalid `X-Api-Token` header", code: 401 } });
  if (u.pathname === "/api2/projects") return send(200, { projects: [{ project_id: "aaaa.1111" }] });
  if (u.pathname === "/api2/projects/aaaa.1111/contributors/me") return send(200, { project_id: "aaaa.1111", contributor: { user_id: 7, email: "mara@example.com", fullname: "Mara Klein" } });
  if (!u.pathname.startsWith("/api2/projects/aaaa.1111/tasks")) return send(404, { error: { message: "Not found", code: 404 } });
  const m = /tasks\/(\d+)\/edit-metrics(\/keys)?$/.exec(u.pathname);
  const one = /tasks\/(\d+)$/.exec(u.pathname); if (one) return send(200, { project_id: "aaaa.1111", task: F.tasks.find((t) => t.task_id === Number(one[1])) });
  if (!m) return send(200, { project_id: "aaaa.1111", tasks: [...F.tasks, ...F.history].filter((t) => !u.searchParams.get("filter_statuses") || t.status === u.searchParams.get("filter_statuses")).map((t, i) => (i ? t : { ...t, languages: t.languages.map((l) => ({ ...l, groups: {} })) })) }); // the API also sends groups as {}
  if (!m[2] && broken) return send(broken, { error: { message: "Oops", code: broken } });
  if (!m[2] && off) return send(200, { data: { task_id: Number(m[1]), status: "not_enabled", metrics: null, languages: [] } });
  if (!m[2]) { if (m[1] === "480101" && !limited++) return send(429, { error: { message: "Too many requests", code: 429 } }); return send(200, { data: F.metrics[m[1]] }); }
  const k = F.keys(Number(m[1]), u.searchParams.get("lang_id"), u.searchParams.get("edit_type"), u.searchParams.get("cursor"), Number(u.searchParams.get("limit")));
  send(200, { data: { task_id: Number(m[1]), status: k.status, keys: k.keys } }, k.next ? { "X-Pagination-Next-Cursor": k.next } : {});
});
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const port = srv.address().port, ext = path.join(__dirname, "..", "extension");
  const ctx = await chromium.launchPersistentContext(dir + "/p", { headless: false, channel: process.env.TD_CHANNEL, executablePath: process.env.TD_CHROME, viewport: { width: 1440, height: 900 }, ignoreHTTPSErrors: true,
    args: ["--headless=new", "--no-sandbox", "--no-proxy-server", "--ignore-certificate-errors", `--disable-extensions-except=${ext}`, `--load-extension=${ext}`, `--host-resolver-rules=MAP app.lokalise.com:443 127.0.0.1:${port}, MAP api.lokalise.com:443 127.0.0.1:${port}, MAP static.lokalise.com:443 127.0.0.1:${port}`] });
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
  await o.click("#cancel"); await o.click("#remove"); await o.getByText("Remove the token?").waitFor(); if (shots) await o.screenshot({ path: shots + "/opt-remove.png", fullPage: true }); assert.equal(JSON.parse(await disk()).token, "good", "asks first"); await o.click("#keep"); await o.getByText("Connected as Mara Klein").waitFor(); await o.click("#remove"); await o.click("#remove-yes"); await o.getByText("Token removed").waitFor(); assert.equal(await disk(), "{}");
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
  n = log.length; await p.getByRole("button", { name: /^All ?[0-9]/ }).click(); await p.getByRole("button", { name: "Sort by TER" }).click(); await p.locator(".r.k").nth(8).waitFor();
  assert.ok(since(n).every((x) => /edit_type=unchanged/.test(x)), "only the missing type is fetched");
  assert.match(await p.locator(".r.k").first().innerText(), /pay_now|cart/);
  const [dl] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Export CSV" }).click()]);
  const csv = fs.readFileSync(await dl.path(), "utf8"); assert.match(csv, /Jetzt \{amount\} bezahlen/); assert.equal(csv.split("\r\n").length, 10);
  await p.keyboard.press("Escape"); assert.equal(await p.locator("dialog[open]").count(), 0);
  await p.getByRole("button", { name: "View changes in Japanese" }).click(); await p.locator(".r.k").waitFor();
  assert.equal(await p.locator(".tab[aria-selected=true]").innerText(), "Japanese1");
  if (shots) await p.screenshot({ path: shots + "/japanese.png" });
  await p.keyboard.press("Escape"); await p.evaluate(() => document.body.classList.add("dark"));
  await view.first().click(); await p.getByText("1 to 6 of 6 keys").waitFor(); await p.getByRole("button", { name: /^All ?[0-9]/ }).click(); await p.locator(".av.q").hover(); await p.locator(".tip.show").getByText("Unknown author").waitFor(); await p.waitForTimeout(250); if (shots) await p.screenshot({ path: shots + "/dark.png" }); await p.keyboard.press("Escape");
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
  // the closed task list
  const tasks = p.locator("button.task"), titles = () => tasks.locator(".tt b").allInnerTexts(), find = p.getByLabel("Find a task, language or person");
  const metricCalls = () => log.filter((x) => /\/edit-metrics$/.test(x.p)).length, choose = async (button, item) => { await p.getByRole("button", { name: button }).click(); await p.getByRole("menuitemradio", { name: item }).click(); };
  await tasks.first().waitFor(); assert.equal(await tasks.count(), 20); await p.getByText("1 to 20 of 29 tasks").waitFor();
  if (shots) await p.screenshot({ path: shots + "/list-loading.png" });
  const listCalls = log.filter((x) => /\/tasks\?/.test(x.p)); assert.equal(listCalls.length, 1); assert.match(listCalls[0].p, /filter_statuses=completed/);
  assert.match(await p.locator(".mo").first().innerText(), /^December 2026\s*5 tasks/);
  const scored = (title, re) => tasks.filter({ hasText: title }).filter({ hasText: re }).waitFor({ timeout: 15000 });
  await scored("Pricing page", /Review[\s\S]*120 keys[\s\S]*640 words[\s\S]*31 of 132 translations changed[\s\S]*0\.08[\s\S]*94/);
  await scored("Legal", /None of the keys|Not scored/); await p.waitForTimeout(800);
  // scores: only rows on screen, and none for rows that just pass by
  const onOpen = metricCalls(), inView = await tasks.evaluateAll((x) => x.filter((y) => y.getBoundingClientRect().top < innerHeight).length);
  assert.ok(await tasks.locator(".sk").count() > 0, "rows below the fold wait"); assert.ok(inView < 20);
  await p.locator(".main").evaluate(async (x) => { for (const y of [400, 900, 1400, 0]) { x.scrollTop = y; await new Promise((r) => setTimeout(r, 60)); } }); await p.waitForTimeout(900); assert.equal(metricCalls(), onOpen, "scrolling past costs nothing");
  await tasks.filter({ hasText: "Potato" }).scrollIntoViewIfNeeded(); await scored("Potato", /1 key2 words/);
  await p.getByRole("button", { name: "Next" }).click(); await p.getByText("21 to 29 of 29 tasks").waitFor(); assert.equal(await tasks.count(), 9); await p.getByRole("button", { name: "Previous" }).click(); await p.getByText("1 to 20 of 29 tasks").waitFor();
  // flags: from Lokalise, without the token or where the user is; none when Lokalise has none
  assert.ok(flags.some((x) => x.p === "/img/svg-flags/de.svg") && flags.every((x) => !x.h["x-api-token"] && !x.h.referer)); assert.ok(await tasks.first().locator("img.fl").first().evaluate((x) => x.naturalWidth > 0), "the flag shows");
  if (shots) await p.screenshot({ path: shots + "/list.png" });
  await tasks.first().locator(".when").hover(); await p.locator(".tip.show").getByText("by Mara Klein").waitFor();
  await tasks.first().locator(".chg").hover(); await p.locator(".tip.show").getByText("One key in 3 languages counts as 3.").waitFor(); if (shots) { await p.waitForTimeout(250); await p.screenshot({ path: shots + "/list-changes.png" }); }
  assert.equal(await p.getByRole("button", { name: "Copy page diagnostics" }).count(), 0, "every card was recognised, so no diagnostics");
  const heavy = (title) => tasks.filter({ hasText: title }).locator(".heavy");
  await tasks.filter({ hasText: "Push notifications" }).scrollIntoViewIfNeeded(); await heavy("Push notifications").waitFor(); assert.equal(await heavy("Pricing page").isVisible(), false, "only heavy tasks are marked");
  if (shots) await p.screenshot({ path: shots + "/list-heavy.png" });
  await p.locator(".main").evaluate((x) => { x.scrollTop = 0; });
  await p.getByRole("button", { name: /^TER: / }).hover(); await p.locator(".tip.show").getByText("Lower means less editing").waitFor();
  // the keyboard finds what the mouse finds
  await p.mouse.move(5, 5); await p.getByRole("button", { name: "Sort" }).focus(); await p.keyboard.press("j"); await p.locator(".tip.show").getByText(/by Mara Klein/).waitFor(); await p.locator(".tip.show").getByText(/Edited: 6/).waitFor(); if (shots) { await p.waitForTimeout(250); await p.screenshot({ path: shots + "/list-key.png" }); }
  await p.getByRole("button", { name: "Filter" }).click(); if (shots) await p.screenshot({ path: shots + "/list-filter.png" });
  await p.keyboard.press("Escape"); assert.equal(await p.getByRole("menu").count(), 0); assert.equal(await p.locator("dialog[open]").count(), 1, "Escape closes the menu first");
  await p.keyboard.press("ArrowDown"); await p.keyboard.press("ArrowDown"); await p.keyboard.press("Enter"); assert.equal(await tasks.count(), 4); await p.getByText("1 to 4 of 4 tasks").waitFor(); await p.getByText("4 of 29 tasks").waitFor(); assert.match(await p.locator(".dd.p").innerText(), /Filter Review/);
  if (shots) await p.screenshot({ path: shots + "/list-filtered.png" });
  await p.keyboard.press("/"); await p.keyboard.type("french"); assert.deepEqual(await titles(), ["Pricing page: autumn campaign"]);
  await p.keyboard.press("Escape"); assert.equal(await tasks.count(), 4, "Escape clears the search first"); assert.equal(await find.inputValue(), "");
  await p.getByRole("button", { name: "Reset filter" }).click(); assert.equal(await tasks.count(), 20);
  await find.fill("zzz"); await p.getByText("No matching tasks").waitFor(); await p.getByRole("button", { name: "Clear filters" }).click(); assert.equal(await tasks.count(), 20);
  await choose(/^Sort/, "Most words"); assert.equal((await titles())[0], "Full catalogue, all languages"); assert.equal(await p.locator(".mo").count(), 0); await choose(/^Sort/, "Newest first");
  // there and back: same search, same row, nothing downloaded twice
  await find.fill("checkout"); n = log.length; await p.keyboard.press("ArrowDown"); await p.keyboard.press("Enter"); await p.locator(".r.k").first().waitFor();
  if (shots) await p.screenshot({ path: shots + "/list-task.png" });
  await p.getByRole("button", { name: "Closed tasks", exact: true }).click(); await tasks.first().waitFor(); assert.equal(await find.inputValue(), "checkout"); assert.equal(await tasks.count(), 1);
  assert.ok(since(n).every((x) => /\/keys\?/.test(x)), "going back asks for nothing: " + since(n)); assert.ok(await tasks.first().evaluate((x) => x.getRootNode().activeElement === x), "focus returns to the row");
  await p.keyboard.press("Enter"); await p.locator(".r.k").first().waitFor(); await p.keyboard.press("Escape"); await tasks.first().waitFor(); assert.equal(await p.locator("dialog[open]").count(), 1, "Escape goes back to the list first");
  await p.keyboard.press("Escape"); assert.equal(await p.locator("dialog[open]").count(), 0);
  if (shots) {
    await p.evaluate(() => document.body.classList.add("dark"));
    await sw.evaluate(async () => { const [t] = await chrome.tabs.query({ active: true, currentWindow: true }); await chrome.tabs.sendMessage(t.id, { op: "openList" }); });
    await tasks.nth(12).waitFor(); await p.waitForTimeout(1200); await p.screenshot({ path: shots + "/list-dark.png" });
    await p.setViewportSize({ width: 760, height: 800 }); await p.screenshot({ path: shots + "/list-narrow.png" }); await p.setViewportSize({ width: 1440, height: 900 }); await p.keyboard.press("Escape"); await p.evaluate(() => document.body.classList.remove("dark"));
    await o.emulateMedia({ colorScheme: "dark" }); await o.screenshot({ path: shots + "/opt-dark.png", fullPage: true });
  }
  // Finished scores outlive the worker's memory; a team without scoring is asked once, not once per task.
  await sw.evaluate(() => cache.clear()); let before = metricCalls();
  const openList = () => sw.evaluate(async () => { const [t] = await chrome.tabs.query({ active: true, currentWindow: true }); await chrome.tabs.sendMessage(t.id, { op: "openList" }); });
  await p.bringToFront(); await openList(); await scored("Pricing page", /changed/); await p.waitForTimeout(600); assert.ok(metricCalls() - before <= 3, "only unfinished tasks are asked again: " + (metricCalls() - before)); await p.keyboard.press("Escape");
  off = true; await sw.evaluate(() => chrome.storage.session.clear()); before = metricCalls(); await openList(); await scored("Weekly strings 1", /Scoring is off/); await p.waitForTimeout(600); assert.ok(metricCalls() - before <= 2, "scoring off: " + (metricCalls() - before)); await p.keyboard.press("Escape"); off = false;
  // Scores that fail: one 500 is one task; a refusal stops the rest. Try again starts over.
  await sw.evaluate(() => chrome.storage.session.clear()); broken = 403; before = metricCalls(); await p.getByRole("button", { name: "All closed tasks" }).click(); await p.getByText("Some scores couldn't be loaded.").waitFor(); await p.waitForTimeout(600); assert.ok(metricCalls() - before <= 2, "a refusal isn't repeated per task");
  if (shots) await p.screenshot({ path: shots + "/list-failed.png" });
  broken = 0; await p.getByRole("button", { name: "Try again" }).click(); await scored("Pricing page", /changed/); assert.equal(await p.getByText("Some scores couldn't be loaded.").isVisible(), false); await p.keyboard.press("Escape");
  // narrow window: languages and dates stay
  await p.setViewportSize({ width: 760, height: 800 }); await p.getByRole("button", { name: "All closed tasks" }).click(); await tasks.first().waitFor(); assert.ok(await tasks.first().locator(".lgs").isVisible() && await tasks.first().locator(".when").isVisible()); await p.keyboard.press("Escape"); await p.setViewportSize({ width: 1440, height: 900 });
  // A page script can't reach the token, and only GETs left the browser, spaced under the limit.
  assert.ok(log.every((x) => x.m === "GET"));
  for (let i = 6; i < log.length; i++) assert.ok(log[i].t - log[i - 6].t >= 1000, "never 7 requests within a second");
  execSync("node " + JSON.stringify(path.join(__dirname, "../demo/build.js")));
  const demo = await ctx.newPage(); await demo.goto("file://" + path.join(__dirname, "../demo/demo.html")); await demo.getByRole("button", { name: "View changes", exact: true }).first().click(); await demo.locator(".r.k").first().waitFor(); await demo.keyboard.press("Escape"); await demo.getByRole("button", { name: "All closed tasks" }).click(); await demo.locator("button.task").nth(19).waitFor(); // the demo still works
  console.log("e2e ok,", log.length, "API calls; page errors:", errs.length ? errs : "none");
  await ctx.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
