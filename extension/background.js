/* The only place that holds the API token or talks to api.lokalise.com. GET requests only. */
const API = "https://api.lokalise.com/api2";
const GAP_MS = 200;               // 5 requests/s, under the documented limit of 6
const FINAL = ["completed", "partially_scored", "not_scored"];
const EDIT_TYPES = ["edited", "retranslated", "new_content", "unchanged", "not_classified_yet"];
const cache = new Map();
/* Chrome stops this worker after 30 idle seconds. Finished scores don't change, so they are kept in
   session storage: in memory, closed to content scripts, gone when the browser closes. */
const scores = {
  async get(path) { return (await chrome.storage.session.get(path))[path]; },
  async set(path, data) { try { await chrome.storage.session.set({ [path]: data }); } catch (e) { /* full: it's only a cache */ } },
};
let chain = Promise.resolve();

// Only the extension's own pages and this worker may read storage, which holds the token.
// Content scripts share a process with the web page, so they are kept out.
const sealed = chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function slot() {
  const mine = chain;
  chain = chain.then(() => sleep(GAP_MS));
  return mine;
}
class ApiError extends Error { constructor(code, message) { super(message); this.code = code; } }

async function savedToken() {
  await sealed; // if the rule above can't be applied, this throws and the token isn't used
  const { token } = await chrome.storage.local.get("token");
  if (!token) throw new ApiError("no_token", "Add a read-only API token to load edit metrics.");
  return token;
}

async function get(path, params, tokenOverride) {
  const token = tokenOverride || (await savedToken());
  const url = new URL(API + path);
  for (const [k, v] of Object.entries(params || {})) if (v != null && v !== "") url.searchParams.set(k, v);
  for (let attempt = 0; ; attempt++) {
    await slot();
    let res;
    try { res = await fetch(url, { headers: { "X-Api-Token": token, Accept: "application/json" }, credentials: "omit" }); }
    catch (e) { throw new ApiError("network", "Couldn't reach api.lokalise.com. Check your connection and try again."); }
    if (res.status === 429 && attempt < 3) { await sleep(1000 * 2 ** attempt); continue; }
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      const said = body && ((body.error && body.error.message) || body.message);
      const text = {
        401: "Lokalise rejected the API token. Check it in the extension's settings.",
        403: "This token can't read tasks in this project. Its owner needs access to the project.",
        404: "Lokalise couldn't find this task or project with your token.",
        429: "Lokalise is limiting requests. Wait a few seconds and try again.",
      }[res.status] || said || "Lokalise returned an error (" + res.status + ").";
      throw new ApiError(res.status, text);
    }
    return { body, headers: res.headers };
  }
}

function projectPath(m) {
  if (!/^[0-9a-f]+\.\d+$/i.test(m.projectId || "")) throw new ApiError("bad_request", "Unknown project.");
  return "/projects/" + m.projectId + (m.branch ? ":" + encodeURIComponent(m.branch) : "");
}
function taskPath(m) {
  if (!Number.isInteger(m.taskId)) throw new ApiError("bad_request", "Unknown task.");
  return projectPath(m) + "/tasks/" + m.taskId;
}

/** Names of the people and groups a language was assigned to. The API sends groups as a list or an object. */
const assigned = (l) => [...(l.users || []).map((u) => u.fullname || u.email), ...Object.values(l.groups || {}).map((g) => g && g.name)].filter(Boolean);

const ops = {
  async tasks(m) {
    const all = [], limit = 500, names = new Map();
    let more = false;
    for (let page = 1; page <= 10; page++) {
      const { body } = await get(projectPath(m) + "/tasks", { limit, page, filter_statuses: "completed" });
      const list = (body && body.tasks) || [];
      all.push(...list);
      more = list.length >= limit;
      if (!more) break;
    }
    // The API gives who closed a task as an id and an email; the name is known if they were assigned somewhere.
    for (const t of all) for (const l of t.languages || []) for (const u of l.users || []) if (u.fullname) names.set(u.user_id, u.fullname);
    // Drop the long key-id arrays before crossing to the page.
    return { more, tasks: all.filter((t) => t.status === "completed").map((t) => ({
      task_id: t.task_id, title: t.title, description: t.description, task_type: t.task_type, keys_count: t.keys_count, words_count: t.words_count,
      created_at_timestamp: t.created_at_timestamp, due_date_timestamp: t.due_date_timestamp, completed_at_timestamp: t.completed_at_timestamp,
      closed_by: names.get(t.completed_by) || t.completed_by_email || null,
      languages: (t.languages || []).map((l) => ({ language_iso: l.language_iso, language_name: l.language_name, people: assigned(l) })),
    })) };
  },
  async metrics(m) {
    const path = taskPath(m) + "/edit-metrics";
    const known = m.fresh ? null : await scores.get(path);
    if (known) return known;
    const { body } = await get(path);
    if (FINAL.includes(body.data.status)) await scores.set(path, body.data);
    return body.data;
  },
  /** Who each language was assigned to: { lang_id: [names] } */
  async assignees(m) {
    const path = taskPath(m);
    if (cache.has(path)) return cache.get(path);
    const { body } = await get(path), out = {};
    for (const l of (body && body.task && body.task.languages) || []) out[l.language_id] = assigned(l);
    cache.set(path, out);
    return out;
  },
  async keys(m) {
    if (!EDIT_TYPES.includes(m.editType) || !Number.isInteger(m.langId)) throw new ApiError("bad_request", "Unknown filter.");
    const { body, headers } = await get(taskPath(m) + "/edit-metrics/keys", { limit: 100, cursor: m.cursor, lang_id: m.langId, edit_type: m.editType });
    return { status: body.data.status, keys: body.data.keys || [], next: headers.get("X-Pagination-Next-Cursor") || null };
  },
  async getPrefs() { const { prefs } = await chrome.storage.local.get("prefs"); return { split: !!(prefs && prefs.split), source: !!(prefs && prefs.source), ter: !!(prefs && prefs.ter) }; },
  async openOptions() { await chrome.runtime.openOptionsPage(); return true; },
};
const trustedOps = {
  /** Checks a token and says whose it is. The API only names the owner within a project, so it asks the first one. */
  async test(m) {
    const { body } = await get("/projects", { limit: 1 }, m.token), p = ((body && body.projects) || [])[0];
    if (!p) return { owner: null };
    try {
      const me = (await get("/projects/" + encodeURIComponent(p.project_id) + "/contributors/me", null, m.token)).body.contributor;
      return { owner: { name: me.fullname || me.email, email: me.email } };
    } catch (e) { return { owner: null }; } // the token works; the name is a nicety
  },
  // The token or a preference changed: forget cached scores and tell open Lokalise tabs to pick it up.
  async settingsChanged() {
    cache.clear(); await chrome.storage.session.clear();
    for (const t of await chrome.tabs.query({})) chrome.tabs.sendMessage(t.id, { op: "settingsChanged" }).catch(() => {});
    return true;
  },
};

chrome.runtime.onMessage.addListener((m, sender, reply) => {
  const url = sender.url || "";
  const own = url.startsWith(chrome.runtime.getURL(""));
  const op = m && (Object.hasOwn(ops, m.op) ? ops[m.op] : own && Object.hasOwn(trustedOps, m.op) ? trustedOps[m.op] : null);
  if (sender.id !== chrome.runtime.id || !op || !(own || url.startsWith("https://app.lokalise.com/"))) return false;
  op(m).then((data) => reply({ ok: true, data }), (e) => reply({ ok: false, code: e.code || "error", message: e.message }));
  return true;
});

chrome.action.onClicked.addListener(async (tab) => {
  try { await chrome.tabs.sendMessage(tab.id, { op: "openList" }); }
  catch (e) { chrome.runtime.openOptionsPage(); } // not a Lokalise tasks tab
});
chrome.runtime.onInstalled.addListener(async (d) => {
  if (d.reason === "install") return chrome.runtime.openOptionsPage();
  // Left over from older versions: "viewed" marks (0.1, 0.2) and the passphrase-encrypted token (0.4).
  const old = Object.keys(await chrome.storage.local.get(null)).filter((k) => k === "vault" || k.startsWith("viewed:"));
  if (old.length) await chrome.storage.local.remove(old);
});
