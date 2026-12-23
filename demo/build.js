/* node demo/build.js -> demo/demo.html, one file that runs the real UI on sample data. */
const fs = require("fs"), path = require("path"), root = path.join(__dirname, ".."), rd = (f) => fs.readFileSync(path.join(root, f), "utf8");
const { tasks } = require("./fixtures.js"), label = { review: "Review", translation: "Translate" };
const seg = (t, v) => `<div class="col"><div class="seg"><span class="t">${t}</span><div aria-label="${t[0].toUpperCase() + t.slice(1)}">${v}</div></div></div>`, val = (v) => `<span class="v">${v}</span>`;
const card = (t, i) => `<div aria-label="Task card" class="card"><div class="row"><div class="col c5"><span class="tag">${label[t.task_type]}</span><h2><span>${t.title}</span></h2><div class="act"><div><button>Actions</button></div><div><button>Analysis</button></div><div><button aria-expanded="${!i}"><span>${i ? "Expand" : "Collapse"}</span></button></div></div></div>
<div class="col c5"><div class="row sb">${seg("keys", val(`<a aria-label="Keys count" href="/project/aaaa.1111/?branch=master&amp;filter=task_${t.task_id}&amp;view=multi">${t.keys_count}</a>`))}${seg("progress", val("100%"))}${seg("created", val("Dec 14"))}</div><div class="row">${seg("words", val(t.words_count))}${seg("due date", val("-"))}${t.status === "completed" ? seg("closed at", val("Dec 18")) : ""}</div></div><div class="col c2"><span class="t">Created by</span><br>Alex Doe</div></div>
<div class="ex${i ? "" : " on"}" aria-label="${i ? "Collapsed" : "Expanded"} Language"><div class="row lc">${t.languages.map((l) => l.language_name).join(", ")}</div></div></div>`;
const page = (list, banner) => rd("demo/page.html").replace("<!--BANNER-->", banner || "").replace("<!--CARDS-->", () => list.map(card).join("\n"));
module.exports = { page };
if (require.main === module) {
  const mock = `
    const F = TDFixtures, mem = {}, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    globalThis.chrome = { runtime: { onMessage: { addListener() {} }, sendMessage: async (m) => { await wait(250);
      const d = { tasks: () => ({ tasks: [...F.tasks, ...F.history].filter((t) => t.status === "completed").map((t) => ({ ...t, closed_by: "Mara Klein", languages: t.languages.map((l) => ({ ...l, people: l.users.map((u) => u.fullname) })) })) }), metrics: () => F.metrics[m.taskId], keys: () => F.keys(m.taskId, m.langId, m.editType, m.cursor, 100), openOptions: () => true, getPrefs: () => ({ split: false, source: false, ter: false }), assignees: () => Object.fromEntries(F.tasks.find((t) => t.task_id === m.taskId).languages.map((l) => [l.language_id, l.users.map((u) => u.fullname)])) }[m.op]();
      return { ok: true, data: d }; } } };`;
  const toggle = `document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !/^(Expand|Collapse)$/.test(b.textContent)) return; const x = b.closest('.card').querySelector('.ex'), on = x.classList.toggle('on'); b.firstElementChild.textContent = on ? 'Collapse' : 'Expand'; });`;
  const js = ["demo/fixtures.js", null, "extension/lib/diff.js", "extension/lib/model.js", "extension/styles.js", "extension/tasklist.js", "extension/ui.js", "extension/content.js"].map((f) => f ? rd(f) : mock).join("\n;")
    .replaceAll("M.parseLocation(location)", '{ projectId: "aaaa.1111", branch: "" }').replace(/<\/script/g, "<\\/script");
  const html = page(tasks.slice(0, 4), '<div class="banner"><b>Demo with invented data.</b> All closed tasks, TER, chrF, View changes, the language rows and the side panel are the extension. The rest is a stand-in for the Tasks page.</div>')
    .replace("</body>", () => `<script>(() => {${js}})();${toggle}</script></body>`);
  fs.writeFileSync(path.join(__dirname, "demo.html"), html);
}
