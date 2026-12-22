/* Pure data helpers: no DOM, no network. */
(function (root) {
  const OUTCOMES = [
    { k: "edited", metric: "keys_edited", label: "Edited" },
    { k: "retranslated", metric: "keys_retranslated", label: "Retranslated" },
    { k: "new_content", metric: "keys_new_content", label: "New content" },
    { k: "unchanged", metric: "keys_unchanged", label: "Unchanged" },
  ];
  const METHOD = {
    machine_translation: "Machine translation", translation_memory: "Translation memory", ai: "AI",
    human_translation: "Human translation", api: "API", import: "Import", offline: "Offline", other: "Other",
  };
  const TYPE = { review: "Review", translation: "Translate", automatic_translation: "Automatic", lqa_by_ai: "AI LQA" };
  const STATUS = {
    completed: "Completed", computing_metrics: "Computing metrics", in_progress: "Not scored yet",
    scoring_incomplete: "Some keys are still being scored, so numbers may change",
    partially_scored: "Some keys couldn't be scored and are left out of the averages",
    not_scored: "None of the keys could be scored", no_metrics: "No edit metrics for this task",
    not_enabled: "Post-edit scoring is off for this team",
  };
  const FINAL = ["completed", "partially_scored", "not_scored"];
  const HAS_ROWS = ["completed", "partially_scored", "not_scored", "scoring_incomplete"];

  const tone = (t) => (t == null ? "na" : t < 0.15 ? "lo" : t < 0.35 ? "mid" : "hi");
  const fmtTer = (t) => (t == null ? "-" : Number(t).toFixed(2));
  const fmtInt = (n) => (n == null ? "-" : String(n));

  function counts(m) {
    const o = {};
    OUTCOMES.forEach((x) => (o[x.k] = (m && m[x.metric]) || 0));
    return o;
  }

  /** Which starting text needed editing: edited keys only. TER is a plain mean over keys. */
  function sourceBreakdown(rows) {
    const by = {}, edited = rows.filter((r) => r.edit_type === "edited");
    for (const r of edited) {
      const g = by[r.baseline_method] || (by[r.baseline_method] = { method: r.baseline_method, label: METHOD[r.baseline_method] || "Other", keys: 0, sum: 0, n: 0, csum: 0, cn: 0 });
      g.keys++;
      if (r.ter != null) { g.sum += r.ter; g.n++; }
      if (r.chrf != null) { g.csum += r.chrf; g.cn++; }
    }
    return Object.values(by).map((g) => ({ ...g, share: g.keys / edited.length, ter: g.n ? g.sum / g.n : null, chrf: g.cn ? Math.round(g.csum / g.cn) : null })).sort((a, b) => b.keys - a.keys);
  }

  /** Plural values arrive as JSON. Pair the forms by name; null when either side isn't plural. */
  function pluralForms(text) {
    const t = String(text || "").trim();
    if (!/^[{[]/.test(t)) return null;
    let v; try { v = JSON.parse(t); } catch (e) { return null; }
    if (!v || typeof v !== "object") return null;
    const f = Object.entries(v).filter(([, x]) => ["string", "number", "boolean"].includes(typeof x)).map(([k, x]) => [k, String(x)]);
    return f.length ? f : null;
  }
  function pairForms(a, b) {
    const x = pluralForms(a), y = pluralForms(b);
    if ((!x && String(a || "").trim()) || (!y && String(b || "").trim()) || (!x && !y)) return null;
    const X = Object.fromEntries(x || []), Y = Object.fromEntries(y || []);
    return [...new Set([...(y || []), ...(x || [])].map((f) => f[0]))].map((name) => ({ name, before: X[name] || "", after: Y[name] || "" }));
  }

  /** Edit types to download for a filter. Unchanged keys are only fetched when someone asks for them. */
  const typesFor = (filter, status) => filter === "changed" ? ["edited", "retranslated", "new_content"]
    : filter === "all" ? OUTCOMES.map((x) => x.k).concat(status === "completed" ? [] : ["not_classified_yet"]) : [filter];

  const changed = (c) => c.edited + c.retranslated + c.new_content;
  /** Most changed first; languages without scores last. Leaves the input alone. */
  const byChanges = (langs) => langs.slice().sort((a, b) => (b.metrics ? changed(counts(b.metrics)) : -1) - (a.metrics ? changed(counts(a.metrics)) : -1) || a.language.localeCompare(b.language));

  const share = (n, total) => { const p = total ? Math.round((n / total) * 100) : 0; return p === 0 && n > 0 ? "<1%" : p + "%"; };

  /** Search and sort over downloaded rows. Without a sort, the order is kept as given. */
  function selectRows(rows, { query = "", sort = "file" } = {}) {
    const q = query.trim().toLowerCase(), ter = (r) => (r.ter == null ? -1 : r.ter);
    const out = q ? rows.filter((r) => [r.key_name, r.source_task_end, r.target_task_start, r.target_task_end, r.contributor].some((t) => t && t.toLowerCase().includes(q))) : rows.slice();
    return sort === "ter" ? out.sort((a, b) => ter(b) - ter(a)) : out;
  }

  const CSV = ["key_id", "key_name", "language", "lang_iso", "segment_number", "edit_type", "ter", "chrf", "ai_score", "baseline_method", "baseline_engine", "contributor", "source_task_start", "source_task_end", "target_task_start", "target_task_end"];
  function toCsv(rows) {
    const cell = (v) => {
      let s = v == null ? "" : String(v);
      if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s; // spreadsheets would run it as a formula
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    return [CSV.join(",")].concat(rows.map((r) => CSV.map((c) => cell(r[c])).join(","))).join("\r\n");
  }

  /** The card's keys link holds both facts we need: ?filter=task_123&branch=x */
  function parseKeysLink(href) {
    let u; try { u = new URL(href, "https://app.lokalise.com"); } catch (e) { return null; }
    const p = /^\/project\/([0-9a-f]+\.\d+)/i.exec(u.pathname), t = /^task_(\d+)$/.exec(u.searchParams.get("filter") || "");
    return p && t ? { projectId: p[1], taskId: Number(t[1]), branch: apiBranch(u.searchParams.get("branch")) } : null;
  }
  const apiBranch = (b) => (b && b !== "master" ? b : ""); // master is the project itself in the API
  const norm = (s) => String(s || "").replace(/\s+/g, " ").trim();

  function parseLocation(loc) {
    const m = /^\/tasks\/([0-9a-f]+\.\d+)/i.exec(loc.pathname);
    if (!m) return null;
    const b = new URLSearchParams(loc.search).get("branch");
    return { projectId: m[1], branch: apiBranch(b) };
  }

  root.TDModel = { OUTCOMES, METHOD, TYPE, STATUS, FINAL, HAS_ROWS, tone, fmtTer, fmtInt, changed, byChanges, counts, sourceBreakdown, pairForms, typesFor, share, selectRows, toCsv, parseKeysLink, norm, parseLocation };
  if (typeof module !== "undefined") module.exports = root.TDModel;
})(globalThis);
