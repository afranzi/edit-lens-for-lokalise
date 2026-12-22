/* What does the extension cost? Same pages, with and without it. */
const https = require("https"), path = require("path"), fs = require("fs"), os = require("os"), { execSync } = require("child_process");
const { chromium } = require("playwright"), F = require("../demo/fixtures.js"), { page: tpl } = require("../demo/build.js");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tdp-")); let api = 0;
execSync(`openssl req -x509 -newkey rsa:2048 -nodes -keyout ${dir}/k -out ${dir}/c -days 2 -subj /CN=localhost 2>/dev/null`);
const many = Array.from({ length: 75 }, (_, i) => ({ ...F.tasks[0], title: "Task " + i }));
const srv = https.createServer({ key: fs.readFileSync(dir + "/k"), cert: fs.readFileSync(dir + "/c") }, (q, r) => {
  if (q.headers.host.startsWith("app.")) { r.writeHead(200, { "content-type": "text/html" }); return r.end(tpl(many)); }
  api++; r.writeHead(200, { "content-type": "application/json" }); r.end(JSON.stringify(/edit-metrics$/.test(q.url) ? { data: F.metrics[480101] } : { task: F.tasks[0] }));
});
(async () => {
  await new Promise((r) => srv.listen(0, r)); const port = srv.address().port, ext = path.join(__dirname, "..", "extension");
  for (const on of [false, true]) {
    const ctx = await chromium.launchPersistentContext(dir + "/p" + on, { headless: false, channel: process.env.TD_CHANNEL, executablePath: process.env.TD_CHROME, ignoreHTTPSErrors: true, args: ["--headless=new", "--no-sandbox", "--no-proxy-server", "--ignore-certificate-errors", ...(on ? [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`] : []), `--host-resolver-rules=MAP app.lokalise.com:443 127.0.0.1:${port}, MAP api.lokalise.com:443 127.0.0.1:${port}`] });
    if (on) { const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent("serviceworker"); await sw.evaluate(() => chrome.storage.local.set({ token: "x" })); }
    for (const [name, url] of [["other page", "https://app.lokalise.com/project/aaaa.1111/"], ["tasks page, 75 cards", "https://app.lokalise.com/tasks/aaaa.1111/"]]) {
      const s = [], before = api; let worlds = 0;
      for (let i = 0; i < 7; i++) {
        const p = await ctx.newPage(), c = await ctx.newCDPSession(p); c.on("Runtime.executionContextCreated", (e) => { if (e.context.origin.startsWith("chrome-extension:")) worlds++; });
        await c.send("Runtime.enable"); await c.send("Performance.enable"); await p.goto(url); await p.waitForTimeout(1500);
        const m = Object.fromEntries((await c.send("Performance.getMetrics")).metrics.map((x) => [x.name, x.value])); s.push(m.ScriptDuration * 1000); await p.close();
      }
      s.sort((a, b) => a - b); console.log((on ? "with   " : "without") + " | " + name.padEnd(21) + " | script time " + s[3].toFixed(1) + " ms | extension loaded: " + (worlds ? "yes" : "no") + " | API calls per load: " + ((api - before) / 7).toFixed(1));
    }
    await ctx.close();
  }
  srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
