/* A malicious extension with broad permissions, and a malicious page, try to get the token. */
const https = require("https"), path = require("path"), fs = require("fs"), os = require("os"), { execSync } = require("child_process"), assert = require("assert");
const { chromium } = require("playwright"), F = require("../demo/fixtures.js"), { page: tpl } = require("../demo/build.js");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tdh-")), TOKEN = "SECRET-TOKEN-42", got = [];
execSync(`openssl req -x509 -newkey rsa:2048 -nodes -keyout ${dir}/k -out ${dir}/c -days 2 -subj /CN=localhost 2>/dev/null`);
const srv = https.createServer({ key: fs.readFileSync(dir + "/k"), cert: fs.readFileSync(dir + "/c") }, (q, r) => {
  const u = new URL(q.url, "https://" + q.headers.host);
  if (u.hostname === "app.lokalise.com") { r.writeHead(200, { "content-type": "text/html" }); return r.end(tpl(F.tasks)); }
  if (q.headers["x-api-token"]) got.push(q.headers["x-api-token"]);
  const m = /tasks\/(\d+)\/edit-metrics$/.exec(u.pathname);
  r.writeHead(200, { "content-type": "application/json" }); r.end(JSON.stringify(m ? { data: F.metrics[m[1]] } : { projects: [] }));
});
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const port = srv.address().port, ours = path.join(__dirname, "..", "extension"), bad = path.join(__dirname, "hostile");
  const ctx = await chromium.launchPersistentContext(dir + "/p", { headless: false, channel: process.env.TD_CHANNEL, executablePath: process.env.TD_CHROME, ignoreHTTPSErrors: true,
    args: ["--headless=new", "--no-sandbox", "--no-proxy-server", "--ignore-certificate-errors", `--disable-extensions-except=${ours},${bad}`, `--load-extension=${ours},${bad}`, `--host-resolver-rules=MAP app.lokalise.com:443 127.0.0.1:${port}, MAP api.lokalise.com:443 127.0.0.1:${port}`] });
  let sws = []; for (let i = 0; i < 50 && (sws = ctx.serviceWorkers()).length < 2; i++) await new Promise((r) => setTimeout(r, 200));
  const evil = sws.find((s) => s.url().endsWith("/sw.js")), id = new URL(sws.find((s) => s.url().endsWith("/background.js")).url()).host;
  const o = await ctx.newPage(); await o.goto(`chrome-extension://${id}/options.html`);
  await o.fill("#token", TOKEN); await o.click("#save"); await o.getByText("Connected.").waitFor();
  const p = await ctx.newPage(); await p.goto("https://app.lokalise.com/tasks/aaaa.1111/"); await p.getByRole("button", { name: "View changes", exact: true }).first().waitFor();
  assert.ok(got.includes(TOKEN), "control: the token really was sent to the API");

  const report = {};
  report.networkSpy = await evil.evaluate((t) => ({ requestsSeen: seen.length, toApi: seen.filter((x) => x.url.includes("api.lokalise.com")).length, tokenSeen: JSON.stringify(seen).includes(t) }), TOKEN);
  assert.ok(report.networkSpy.requestsSeen > 0, "control: the spy works");
  const x = await ctx.newPage(); await x.goto("https://api.lokalise.com/api2/control").catch(() => {});
  report.networkSpyControl = await evil.evaluate(() => seen.some((r) => r.url.includes("/api2/control")));
  const attempt = (name, fn, arg) => evil.evaluate(fn, arg).then((v) => (report[name] = v));
  await attempt("messageOurWorker", (i) => Promise.race([chrome.runtime.sendMessage(i, { op: "test", token: "x" }).then((r) => "answered: " + JSON.stringify(r), (e) => "refused: " + e.message), new Promise((r) => setTimeout(r, 3000, "no answer"))]), id);
  await attempt("injectIntoSettings", async (i) => { const t = (await chrome.tabs.query({})).find((t) => (t.url || "").includes(i)); if (!t) return "tab address hidden"; return chrome.scripting.executeScript({ target: { tabId: t.id }, func: () => chrome.storage.local.get(null) }).then((r) => "ran: " + JSON.stringify(r), (e) => "refused: " + e.message); }, id);
  await attempt("debugWorker", async (i) => { const t = (await chrome.debugger.getTargets()).find((t) => t.url.includes(i)); if (!t) return "not listed"; return chrome.debugger.attach({ targetId: t.id }, "1.3").then(() => "attached", (e) => "refused: " + e.message); }, id);
  await attempt("debugSettingsTab", async (i) => { const t = (await chrome.tabs.query({})).find((t) => (t.url || "").includes(i)); if (!t) return "tab address hidden"; return chrome.debugger.attach({ tabId: t.id }, "1.3").then(() => "attached", (e) => "refused: " + e.message); }, id);
  await attempt("theirStorage", (t) => Promise.all([chrome.storage.local.get(null), chrome.storage.session.get(null)]).then((v) => JSON.stringify(v).includes(t) ? "token found" : "empty"), TOKEN);
  report.settingsHasHostileScript = await o.evaluate(() => document.documentElement.dataset.hostile || "no");
  report.pageHasHostileScript = await p.evaluate(() => document.documentElement.dataset.hostile || "no");
  report.pageMessages = await p.evaluate((i) => typeof chrome === "undefined" || !chrome.runtime || !chrome.runtime.sendMessage ? "no channel" : new Promise((r) => { try { chrome.runtime.sendMessage(i, { op: "test" }, (v) => r("answered: " + JSON.stringify(v))); } catch (e) { r("refused: " + e.message); } setTimeout(r, 2000, "no answer"); }), id);
  report.pageFramesSettings = await p.evaluate((i) => new Promise((r) => { const f = document.createElement("iframe"); f.src = "chrome-extension://" + i + "/options.html"; document.body.append(f); setTimeout(() => { let v; try { v = f.contentDocument ? "blank or blocked" : "cross-origin"; } catch (e) { v = "blocked"; } r(v); }, 1000); }), id);
  report.settingsFrameLoaded = p.frames().some((f) => f.url().includes("options.html"));
  // The strongest page-side attacker: code already running as our own content script.
  const cdp = await ctx.newCDPSession(p), worlds = []; cdp.on("Runtime.executionContextCreated", (e) => worlds.push(e.context)); await cdp.send("Runtime.enable");
  const w = worlds.find((c) => c.origin === "chrome-extension://" + id); assert.ok(w, "control: found our content script");
  const inside = async (code) => { const r = await cdp.send("Runtime.evaluate", { contextId: w.id, expression: code, awaitPromise: true, returnByValue: true }); return r.exceptionDetails ? "error: " + r.exceptionDetails.exception.description.split("\n")[0] : r.result.value; };
  report.contentScriptStorage = await inside(`chrome.storage.local.get(null).then((v) => "read: " + JSON.stringify(v), (e) => "refused: " + e.message)`);
  report.contentScriptPrivateOps = await inside(`Promise.all(["test", "settingsChanged", "get", "constructor"].map((op) => Promise.race([chrome.runtime.sendMessage({ op, token: "x" }).then((r) => r ? "answered: " + op : "ignored", () => "ignored"), new Promise((r) => setTimeout(r, 1500, "ignored"))]))).then((v) => v.join())`);
  report.contentScriptOpsLeak = await inside(`Promise.all([["tasks", {}], ["metrics", { taskId: 480101 }], ["getPrefs", {}]].map(([op, m]) => chrome.runtime.sendMessage({ op, projectId: "aaaa.1111", branch: "", ...m }))).then((v) => JSON.stringify(v).includes("${TOKEN}") ? "token found" : "no token in replies")`);
  report.tokenInPage = (await p.evaluate(() => { const all = (n) => (n.innerHTML || "") + [...n.querySelectorAll("*")].map((e) => e.shadowRoot ? all(e.shadowRoot) : "").join(""); return all(document.documentElement); })).includes(TOKEN);
  report.ourOwnCodeToElsewhere = await o.evaluate(() => fetch("https://app.lokalise.com/x").then(() => "sent", () => "blocked by our CSP"));
  const ext = await ctx.newPage(); await ext.goto("chrome://extensions");
  // Chrome records manifest warnings only in Developer mode, and only when the extension is (re)loaded.
  report.chromeWarnings = await ext.evaluate(async (i) => {
    const dp = chrome.developerPrivate, P = (f, ...a) => new Promise((r) => f.call(dp, ...a, r));
    await P(dp.updateProfileConfiguration, { inDeveloperMode: true });
    await P(dp.updateExtensionConfiguration, { extensionId: i, errorCollection: true });
    await P(dp.reload, i, { failQuietly: true }); await new Promise((r) => setTimeout(r, 1500));
    const x = await P(dp.getExtensionInfo, i);
    return [...x.manifestErrors, ...x.runtimeErrors].map((e) => e.message).concat(x.installWarnings || []);
  }, id);
  assert.deepEqual(report.chromeWarnings, [], "Chrome shows no warnings or errors for the extension");
  console.log(JSON.stringify(report, null, 1));
  const all = JSON.stringify(report);
  assert.ok(!all.includes(TOKEN) && !/attached|"ran: |read: |error: |answered: |token found/.test(all) && !report.networkSpy.tokenSeen && !report.tokenInPage && report.networkSpyControl);
  console.log("hostile test ok"); await ctx.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
