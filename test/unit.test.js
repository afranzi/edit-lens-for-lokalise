const test = require("node:test"), assert = require("node:assert");
const D = require("../extension/lib/diff.js"), M = require("../extension/lib/model.js"), F = require("../demo/fixtures.js");
const side = (p, skip) => p.filter((x) => x.type !== skip).map((x) => x.text).join("");

test("diff rebuilds both texts exactly", () => {
  const words = ["a", "b", " ", "  ", "{x}", "%s", ",", "\n", "é", "日本語", "<b>", "👍"];
  for (let i = 0; i < 3000; i++) {
    const mk = () => Array.from({ length: Math.random() * 14 | 0 }, () => words[Math.random() * words.length | 0]).join("");
    const a = mk(), b = mk(), p = D.diffWords(a, b);
    assert.equal(side(p, "ins"), a); assert.equal(side(p, "del"), b);
  }
});
test("placeholders and tags are single tokens", () => {
  assert.deepEqual(D.tokenize('Hi {{first_name}} %1$s <a href="%s">[%s:x%]').filter((t) => t.trim()), ["Hi", "{{first_name}}", "%1$s", '<a href="%s">', "[%s:x%]"]);
  assert.deepEqual(D.diffWords("Hi {a}!", "Hi {b}!").map((p) => p.type + ":" + p.text), ["same:Hi ", "del:{a}", "ins:{b}", "same:!"]);
});
test("a percent sign in prose doesn't swallow the next word", () => {
  assert.ok(D.tokenize("20 % bei").includes("bei")); assert.ok(D.tokenize("20% off").includes("off"));
});
test("Japanese is split into words", () => assert.ok(D.tokenize("カードが拒否されました").length > 2));
test("huge texts fall back quickly", () => {
  const t = Date.now(), p = D.diffWords("a ".repeat(6000), "b ".repeat(6000)); assert.ok(p.length); assert.ok(Date.now() - t < 2000);
});
test("the keys link gives task, project and branch", () => {
  assert.deepEqual(M.parseKeysLink("/project/63ab.12/?branch=dev&filter=task_77&view=multi"), { projectId: "63ab.12", taskId: 77, branch: "dev" });
  assert.equal(M.parseKeysLink("/project/63ab.12/?branch=master&filter=task_77").branch, "");
  assert.equal(M.parseKeysLink("/project/63ab.12/?filter=task_uncompleted_77"), null);
});
test("plural forms pair by name", () => {
  assert.deepEqual(M.pairForms('{"one":"a"}', '{"one":"b","other":"c"}'), [{ name: "one", before: "a", after: "b" }, { name: "other", before: "", after: "c" }]);
  assert.equal(M.pairForms("plain", "text"), null); assert.equal(M.pairForms("{name} hi", "{name} ho"), null);
});
test("unchanged keys are never part of the default download", () => assert.ok(!M.typesFor("changed", "completed").includes("unchanged")));
test("languages sort by most changed, unscored last", () => {
  const l = (language, n) => ({ language, metrics: n == null ? null : { keys_edited: n } }), input = [l("A", 1), l("B", null), l("C", 9), l("D", 0)];
  assert.deepEqual(M.byChanges(input).map((x) => x.language).join(""), "CADB"); assert.equal(input[0].language, "A");
});
test("search and sort keep the given order unless sorting", () => {
  const r = [{ key_name: "b", ter: 0.1 }, { key_name: "a", ter: null }, { key_name: "ab", ter: 0.9 }];
  assert.equal(M.selectRows(r).map((x) => x.key_name).join(), "b,a,ab");
  assert.equal(M.selectRows(r, { sort: "ter" }).map((x) => x.key_name).join(), "ab,b,a");
  assert.equal(M.selectRows(r, { query: "A" }).map((x) => x.key_name).join(), "a,ab");
});
test("CSV escapes quotes and formulas but keeps numbers", () => {
  const csv = M.toCsv([{ key_id: 1, key_name: "=SUM(A1)", ter: 0.2, target_task_end: 'a "b", c' }]);
  assert.match(csv, /1,'=SUM\(A1\)/); assert.match(csv, /"a ""b"", c"/);
});
test("project id comes from the URL", () => {
  assert.deepEqual(M.parseLocation({ pathname: "/tasks/63ab12cd34ef567890abcd.12345678/", search: "?branch=dev" }), { projectId: "63ab12cd34ef567890abcd.12345678", branch: "dev" });
  assert.equal(M.parseLocation({ pathname: "/project/1.2/", search: "" }), null);
});

/* The security rules. A change that loosens one of these should fail here first. */
const fs = require("fs"), path = require("path"), src = (f) => fs.readFileSync(path.join(__dirname, "..", "extension", f), "utf8");
const SHIPPED = ["background.js", "content.js", "ui.js", "styles.js", "options.js", "lib/diff.js", "lib/model.js"];
test("rule: the manifest grants only what is needed and lets nobody in", () => {
  const m = JSON.parse(src("manifest.json"));
  assert.deepEqual(m.permissions, ["storage"]);
  assert.deepEqual(m.host_permissions, ["https://api.lokalise.com/*"]);
  assert.deepEqual(m.content_scripts.map((c) => c.matches), [["https://app.lokalise.com/tasks/*"]]);
  assert.equal(m.externally_connectable, undefined, "left out, web pages can't connect; other extensions have no listener to reach");
  assert.equal(m.web_accessible_resources, undefined); assert.equal(m.optional_permissions, undefined); assert.equal(m.optional_host_permissions, undefined);
  const csp = Object.fromEntries(m.content_security_policy.extension_pages.split(";").map((d) => d.trim().split(/ (.*)/).slice(0, 2)));
  assert.equal(csp["default-src"], "'none'"); assert.equal(csp["script-src"], "'self'"); assert.equal(csp["connect-src"], "https://api.lokalise.com"); assert.equal(csp["frame-ancestors"], "'none'");
});
test("rule: no outside messages, no HTML from data, no remote or generated code, no storage in the page", () => {
  for (const f of SHIPPED) assert.doesNotMatch(src(f), /onMessageExternal|onConnectExternal|innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function|importScripts/, f);
  for (const f of ["content.js", "ui.js", "styles.js", "lib/diff.js", "lib/model.js"]) assert.doesNotMatch(src(f), /chrome\.storage|\bfetch\(|XMLHttpRequest/, f);
});
test("rule: one read-only request function, one host", () => {
  const b = src("background.js");
  assert.equal(b.match(/\bfetch\(/g).length, 1); assert.doesNotMatch(b, /method:|"POST"|"PUT"|"DELETE"|"PATCH"/);
  assert.deepEqual([...new Set(b.match(/https:\/\/[a-z.]+/g))].sort(), ["https://api.lokalise.com", "https://app.lokalise.com"]);
  assert.match(b, /setAccessLevel\(\{ accessLevel: "TRUSTED_CONTEXTS" \}\)/);
});
