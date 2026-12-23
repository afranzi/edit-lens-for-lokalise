/* Extends each closed task card with the app's own building blocks: TER and chrF columns and a
   "View changes" button are copies of the card's existing ones, so they inherit its styling.
   Only the score summary is requested here. Keys are requested by the side panel. */
(function () {
  const M = globalThis.TDModel, UI = globalThis.TDUi, page = M.parseLocation(location);
  if (!page) return;
  const CARD = '[aria-label="Task card"]', LIST = "All closed tasks";

  async function call(op, params) {
    let r;
    try { r = await chrome.runtime.sendMessage({ op, ...params }); }
    catch (e) { r = null; }
    if (!r) throw Object.assign(new Error("The extension was updated. Reload this tab to keep using it."), { code: "stale" });
    if (!r.ok) throw Object.assign(new Error(r.message), { code: r.code });
    return r.data;
  }
  const panel = UI.createPanel(call), seen = new WeakMap();
  const retries = new Set(); // cards waiting for a usable token
  let fab = null, access = null, stats = { cards: 0, closed: 0, matched: 0 };

  const segment = (card, title) => card.querySelector('[aria-label="' + title + '"]');
  const text = (el) => M.norm(el && el.textContent);

  /** A new column cloned from the one above/below it: <col><box><title/><content><value/></content></box></col> */
  function column(content, title) {
    const col = content.parentElement.parentElement, row = col.parentElement, copy = col.cloneNode(true);
    const c = copy.firstElementChild.lastElementChild, value = c.firstElementChild;
    copy.firstElementChild.firstElementChild.textContent = title;
    c.removeAttribute("aria-label");
    value.replaceChildren("-"); value.removeAttribute("aria-label");
    copy.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
    copy.dataset.editLens = title;
    [...row.children, copy].forEach((x) => { x.style.flexBasis = "25%"; x.style.maxWidth = "25%"; });
    row.append(copy);
    return { copy, value };
  }
  /** Copy of one of the page's buttons, placed after it, with whatever wrapper spaces it from its neighbours. */
  function copyButton(source, within, label, onclick) {
    let item = source;
    while (item.parentElement !== within && item.parentElement.querySelectorAll("button").length === 1) item = item.parentElement;
    const copy = item.cloneNode(true), b = copy.matches("button") ? copy : copy.querySelector("button");
    let leaf = b; while (leaf.firstElementChild) leaf = [...leaf.children].find((x) => text(x)) || leaf.firstElementChild;
    leaf.textContent = label;
    for (const a of ["aria-label", "aria-expanded", "aria-controls", "aria-disabled", "disabled", "id", "data-testid"]) b.removeAttribute(a);
    b.addEventListener("click", onclick);
    item.after(copy);
    return copy;
  }
  function actionButton(card, label, onclick) {
    const toggle = [...card.querySelectorAll("button")].find((b) => /^(expand|collapse)$/i.test(text(b)));
    if (!toggle) return null;
    const copy = copyButton(toggle, card, label, onclick);
    copy.dataset.editLens = "view";
    return copy;
  }
  /** "All closed tasks", next to the page's own "Collapse all". False when that button isn't there. */
  function entry() {
    if (document.querySelector('[data-edit-lens="list"]')) return true;
    const source = [...document.querySelectorAll("button")].find((b) => /^collapse all$/i.test(text(b)));
    if (!source) return false;
    copyButton(source, document.body, LIST, openList).dataset.editLens = "list";
    return true;
  }

  function attach(card, ref) {
    const ter = column(segment(card, "Created"), "TER"), chrf = column(segment(card, "Closed at"), "chrF");
    const added = [ter.copy, chrf.copy], unhide = [];
    const info = { title: text(card.querySelector("h2")) || "Task " + ref.taskId, sub: "Closed " + text(segment(card, "Closed at")) + ", " + text(segment(card, "Keys")) + " keys" };
    const open = (langId) => panel.openTask(ref, info, langId);
    const note = (t) => added.slice(0, 2).forEach((x) => (x.title = t));

    const retry = () => { note(""); load(true); };
    async function load(fresh) {
      let d;
      try { d = await call("metrics", { ...ref, fresh }); }
      catch (e) {
        if (["no_token", 401].includes(e.code)) { access = e.code; retries.add(retry); showFab(true); }
        return note(e.message);
      }
      if (!card.isConnected) return;
      const m = d.metrics || {};
      ter.value.textContent = M.fmtTer(m.ter); chrf.value.textContent = M.fmtInt(m.chrf);
      note(d.status === "completed" ? "" : M.STATUS[d.status] || "");
      if (!d.languages.some((l) => M.HAS_ROWS.includes(l.status))) return;
      const btn = actionButton(card, "View changes", () => open());
      if (btn) added.push(btn);
      const wrap = card.querySelector('[aria-label="Expanded Language"],[aria-label="Collapsed Language"]');
      if (wrap) { // the metric rows take the place of the plain language cards
        const host = document.createElement("div");
        host.dataset.editLens = "languages";
        const rows = UI.languageRows(d, open);
        UI.shadow(host).append(rows);
        [...wrap.children].forEach((x) => { x.style.display = "none"; unhide.push(x); });
        wrap.append(host); added.push(host);
        // Assignees need one more request, so they wait until someone expands the card.
        const io2 = new IntersectionObserver((es) => {
          if (!es.some((e) => e.isIntersecting && e.intersectionRect.height > 0)) return;
          io2.disconnect();
          call("assignees", ref).then((a) => rows.setAssignees(a), () => rows.setAssignees(null));
        });
        io2.observe(host);
      }
    }
    // One small request per card, and only for cards the user actually reaches.
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); load(false); } }, { rootMargin: "100px" });
    io.observe(card);
    return { taskId: ref.taskId, ok: () => added.every((x) => x.isConnected), remove() { io.disconnect(); retries.delete(retry); added.forEach((x) => x.remove()); unhide.forEach((x) => (x.style.display = "")); } };
  }

  function scan() {
    if (!M.parseLocation(location)) return; // the app moved to another page without a reload
    const cards = [...document.querySelectorAll(CARD)];
    stats = { cards: cards.length, closed: 0, matched: 0 };
    for (const card of cards) {
      const old = seen.get(card), link = card.querySelector('a[aria-label="Keys count"], a[href*="filter=task_"]');
      const ref = link && M.parseKeysLink(link.getAttribute("href"));
      if (segment(card, "Closed at")) stats.closed++;
      const usable = ref && segment(card, "Created") && segment(card, "Closed at");
      if (old && usable && old.taskId === ref.taskId && old.ok()) { stats.matched++; continue; }
      if (old) { old.remove(); seen.delete(card); }
      if (!usable) continue;
      try { seen.set(card, attach(card, ref)); stats.matched++; } catch (e) { /* markup changed: leave the card as it was */ }
    }
    const placed = entry();
    showFab(!!access || (!placed && stats.cards > 0));
  }

  function showFab(on) {
    if (fab && fab.dataset.for !== String(access)) { fab.remove(); fab = null; } // the reason changed
    if (!on) { if (fab) fab.remove(); fab = null; return; }
    if (fab) return;
    fab = document.createElement("div");
    fab.dataset.for = String(access);
    UI.shadow(fab).append(UI.h("button", { class: "btn p fab", onclick: access ? () => call("openOptions") : openList }, access ? "Set up Edit Lens" : LIST));
    document.documentElement.append(fab);
  }
  function openList() { panel.openList(page, { ok: stats.cards > 0 && stats.matched === stats.closed, summary: stats.matched + " of " + stats.closed + " closed cards on the Tasks page show scores.", report }); }

  // For fixing the integration when the page changes: tags and attribute names, no text, digits masked.
  function report() {
    const mask = (v) => v.replace(/\d/g, "9").slice(0, 80), c = document.querySelector(CARD);
    const tree = (el, d) => d > 10 || (el.dataset && el.dataset.editLens) ? "" : "  ".repeat(d) + el.tagName.toLowerCase() + [...el.attributes].filter((a) => /^(class|role|aria-label)$/.test(a.name)).map((a) => " " + a.name + '="' + mask(a.value) + '"').join("") + "\n" + [...el.children].map((x) => tree(x, d + 1)).join("");
    return ["Edit Lens " + (chrome.runtime.getManifest ? chrome.runtime.getManifest().version : "demo"), JSON.stringify(stats), "", c ? tree(c, 0).slice(0, 12000) : "no task card found"].join("\n");
  }

  chrome.runtime.onMessage.addListener((m) => {
    if (m && m.op === "openList") openList();
    if (m && m.op === "settingsChanged") {
      panel.settingsChanged();
      if (access) { access = null; const again = [...retries]; retries.clear(); again.forEach((r) => r()); scan(); }
    }
  });
  let timer;
  new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(scan, 200); }).observe(document.body, { childList: true, subtree: true });
  scan();
})();
