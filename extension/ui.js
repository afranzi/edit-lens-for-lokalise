/* Language rows and the side panel. API text is only ever set as text, never as HTML. */
(function (root) {
  const M = root.TDModel, { diffWords } = root.TDDiff;

  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "width") el.style.width = v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    el.append(...kids.flat(Infinity).filter((x) => x != null && x !== false));
    return el;
  }
  function icon(d, size) {
    const ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
    for (const [k, v] of Object.entries({ width: size, height: size, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": 1.6, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" })) s.setAttribute(k, v);
    p.setAttribute("d", d); s.append(p); return s;
  }
  const chevron = () => h("span", { class: "chev" }, icon("M6 4l4 4-4 4", 14));

  /** Lokalise's own flag images, from the same place its app loads them. Nothing when there is none. */
  const FLAG_URL = "https://static.lokalise.com/img/svg-flags/", missing = new Set();
  function flag(iso) {
    const code = M.flagOf(iso);
    if (!code || missing.has(code)) return null;
    const el = h("img", { class: "fl", alt: "", referrerpolicy: "no-referrer", onerror: () => { missing.add(code); el.remove(); } });
    el.src = FLAG_URL + code + ".svg";
    return el;
  }

  let sheet;
  function shadow(host) {
    if (!sheet) { sheet = new CSSStyleSheet(); sheet.replaceSync(root.TD_CSS); }
    const s = host.attachShadow({ mode: "open" });
    s.adoptedStyleSheets = [sheet];
    match(host);
    return s;
  }
  /** Take the font and theme from the page, so nothing looks bolted on. Lokalise defines its colours as
      --lok-* variables on [data-theme]; styles.js uses them, and has its own values where they're missing. */
  function match(host) {
    const theme = document.body.getAttribute("data-theme");
    if (theme) host.setAttribute("data-theme", theme); else host.removeAttribute("data-theme");
    const ref = document.querySelector('[aria-label="Task card"]') || document.body;
    host.style.fontFamily = getComputedStyle(ref).fontFamily;
    let el = ref, c = null;
    for (; el && !c; el = el.parentElement) { const m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g); if (m && (m.length < 4 || Number(m[3]) > 0.5)) c = m.map(Number); }
    host.toggleAttribute("data-dark", !!c && c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 < 110);
  }

  function bar(c, lg) {
    const total = M.OUTCOMES.reduce((s, x) => s + c[x.k], 0) || 1;
    return h("span", { class: "bar" + (lg ? " lg" : ""), role: "img", "aria-label": M.OUTCOMES.map((x) => x.label + " " + c[x.k]).join(", ") },
      M.OUTCOMES.map((x) => c[x.k] ? h("i", { class: x.k, width: (c[x.k] / total) * 100 + "%", title: x.label + ": " + c[x.k] }) : null));
  }
  const TONE = { completed: "ok", computing_metrics: "info", scoring_incomplete: "warn", partially_scored: "warn" };
  const SHORT = { scoring_incomplete: "Scoring incomplete", partially_scored: "Partially scored", not_scored: "Not scored", no_metrics: "No metrics" };
  const statusPill = (st) => h("span", { class: "pill " + (TONE[st] || ""), title: SHORT[st] ? M.STATUS[st] : null }, SHORT[st] || M.STATUS[st] || st);
  const int = (n) => Number(n).toLocaleString("en-US");
  const PAGE = 50;        // rows on screen
  const AUTO_LOAD = 200;  // search and sort fetch this many missing keys unasked (2 requests)
  const MAX_TABS = 8;     // more languages than this become a searchable list
  const CARD_ROWS = 10;   // languages listed on a card before "Show all"

  /** Initials in a colour that is always the same for the same name, to tell people apart at a glance. */
  function avatar(name, big) {
    const initials = name.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((w) => [...w][0].toUpperCase()).join("");
    let n = 0; for (const c of name) n = (n * 31 + c.codePointAt(0)) >>> 0;
    return h("span", { class: "av a" + (n % 6) + (big ? " big" : ""), "aria-hidden": big ? "true" : null }, initials);
  }
  /** One tooltip for the panel. An element with a tip() function shows it on hover and focus; keytip() is for focus only. */
  function tooltips(root, layer) {
    const box = h("div", { class: "tip", "aria-hidden": "true" });
    let on = null, timer, byKey = false;
    const hide = () => { clearTimeout(timer); on = null; box.classList.remove("show"); };
    const show = (el, content, wait) => {
      on = el;
      timer = setTimeout(() => {
        if (!el.isConnected) return;
        box.replaceChildren(...content()); layer.append(box);
        const r = el.getBoundingClientRect(), b = box.getBoundingClientRect(), mid = r.left + r.width / 2, below = r.top - b.height - 10 < 8;
        const edge = layer.getBoundingClientRect().left + 8, left = Math.min(Math.max(edge, mid - b.width / 2), innerWidth - b.width - 8);
        box.style.left = left + "px"; box.style.top = (below ? r.bottom + 10 : r.top - b.height - 10) + "px";
        box.style.setProperty("--x", Math.max(12, mid - left) + "px");
        box.classList.toggle("below", below); box.classList.add("show");
      }, wait);
    };
    root.addEventListener("pointerover", (e) => {
      const el = e.composedPath().find((x) => x.tip);
      if (el === on || (!el && byKey && on)) return;
      hide(); byKey = false;
      if (el) show(el, el.tip, 90);
    });
    // With the keyboard, resting on a row shows in one tooltip what the mouse finds in several.
    root.addEventListener("focusin", (e) => {
      const el = e.composedPath()[0], content = el.tip || el.keytip;
      hide(); byKey = false;
      if (content && el.matches(":focus-visible")) { byKey = true; show(el, content, el.tip ? 90 : 500); }
    });
    root.addEventListener("focusout", hide); root.addEventListener("pointerleave", hide); root.addEventListener("keydown", hide);
    // Moving to a row can scroll the list; that must not cancel the tooltip that is about to show.
    root.addEventListener("scroll", () => { if (!(byKey && on && !box.classList.contains("show"))) hide(); }, true);
  }
  const SCORES = {
    TER: ["Translation edit rate", "How much was edited, from the starting text to the final one.", "0 is untouched. Lower means less editing. 0.35 or more is marked as heavy edits."],
    chrF: ["Character similarity", "How close the final text is to the starting one, 0 to 100.", "Higher means closer."],
  };
  /** A score's name that explains itself, with the mouse or the keyboard. */
  function scoreName(name) {
    const [title, ...lines] = SCORES[name], el = h("button", { class: "help", "aria-label": name + ": " + [title, ...lines].join(". ") }, name);
    el.tip = () => [h("span", {}, h("b", {}, title), lines.map((x) => h("small", {}, x)))];
    return el;
  }
  /** Avatar and name; the API has no pictures. */
  function person(name, title) {
    return h("span", { class: "who", title: title || name }, avatar(name), h("span", { class: "nm" }, name));
  }

  /* ---------- rows in an expanded card (summary data only) ---------- */
  function languageRows(metrics, open) {
    const many = metrics.languages.length > CARD_ROWS, cells = new Map(), langs = many ? M.byChanges(metrics.languages) : metrics.languages;
    let assigned; // undefined while loading, null when it couldn't be loaded
    const fill = (id, el) => {
      const n = (assigned && assigned[id]) || [];
      el.replaceChildren(n.length ? person(n.length > 1 ? n.length + " assignees" : n[0], n.join(", ")) : assigned === undefined ? "" : "-");
      el.title = assigned === null ? "Couldn't load the assignees" : "";
      if (n.length > 1) el.querySelector(".av").remove();
    };
    const cell = (l) => { const el = h("span", { class: "mut" }); cells.set(l.lang_id, el); fill(l.lang_id, el); return el; };
    const one = (l) => {
      const ready = M.HAS_ROWS.includes(l.status), c = M.counts(l.metrics), m = l.metrics || {}, n = M.changed(c);
      return h(ready ? "button" : "div", { class: "lr", onclick: ready ? () => open(l.lang_id) : null, "aria-label": ready ? "View changes in " + l.language : null },
        h("b", {}, flag(l.lang_iso), l.language), cell(l), h("span", {}, statusPill(l.status)), l.metrics ? bar(c) : h("span", { class: "mut" }, "-"),
        h("span", { class: "mut" }, l.metrics ? int(n) + " of " + int(n + c.unchanged) + " changed" : ""),
        h("span", { class: "num" }, M.fmtTer(m.ter)), h("span", { class: "num" }, M.fmtInt(m.chrf)), ready ? chevron() : h("span"));
    };
    const el = h("div", { class: "langs" },
      h("div", { class: "lr h" }, h("span", {}, "Language"), h("span", {}, "Assignee"), h("span", {}, "Status"), h("span", {}, "Key outcomes"), h("span", {}), h("span", { class: "num" }, "TER"), h("span", { class: "num" }, "chrF"), h("span")),
      langs.slice(0, CARD_ROWS).map(one));
    if (many) {
      const extra = h("div", { hidden: true }), btn = h("button", { class: "btn", "aria-expanded": "false", onclick: () => {
        if (!extra.childNodes.length) extra.append(...langs.slice(CARD_ROWS).map(one));
        extra.hidden = !extra.hidden; label();
      } });
      const label = () => { btn.textContent = extra.hidden ? "Show all " + langs.length + " languages" : "Show the " + CARD_ROWS + " most changed"; btn.setAttribute("aria-expanded", String(!extra.hidden)); };
      label(); el.append(extra, h("div", { class: "all" }, btn));
    }
    el.setAssignees = (a) => { assigned = a; cells.forEach((x, id) => fill(id, x)); };
    return el;
  }

  /* ---------- diff ---------- */
  // Spaces at the edge of an edit stay outside the highlight.
  function mark(tag, text) {
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
    return m[2] ? [m[1], h(tag, {}, m[2]), m[3]] : [h(tag, {}, text)];
  }
  function parts(a, b, side) {
    const p = diffWords(a, b), out = [];
    p.forEach((x, i) => {
      if (x.type === "same") return out.push(x.text);
      if (side ? x.type !== side : false) return;
      const next = p[i + 1];
      // Inline replacement: the shared trailing space is printed once, after the new text.
      const text = !side && x.type === "del" && next && next.type === "ins" ? x.text.replace(/\s+$/, "") || x.text : x.text;
      out.push(...mark(x.type === "del" ? "del" : "ins", !side && x.type === "ins" && i && p[i - 1].type === "del" ? text.replace(/^\s+/, "") || text : text));
    });
    return out;
  }
  /** side: null = both in one line, "del" = before, "ins" = after */
  function diffText(a, b, side) {
    const one = (x, y) => {
      if (x === y) return [y || h("span", { class: "mut" }, "blank")];
      if (side === "del" && !x) return [h("span", { class: "mut" }, "blank")];
      if (side === "ins" && !y) return [h("span", { class: "mut" }, "blank")];
      return parts(x, y, side);
    };
    const forms = M.pairForms(a, b);
    return h("div", { class: "tx" + (side ? "" : " inl"), dir: "auto" }, forms ? forms.map((f) => h("div", { class: "pl" }, h("span", { class: "form" }, f.name + ": "), one(f.before, f.after))) : one(a, b));
  }

  /** A button that opens a menu to choose one of `options` ({ id, label, count }). `face(option)` is what the button shows. */
  function dropdown({ name, cls, options, face, pick }) {
    let current = null;
    const text = h("span", { class: "ddt" }), btn = h("button", { class: "btn dd " + (cls || ""), "aria-haspopup": "menu", "aria-expanded": "false", onclick: () => toggle(menu.hidden) }, text, icon("M4 6l4 4 4-4", 12));
    const counts = new Map(), items = options.map((o) => {
      const n = h("span", { class: "mut num" }); counts.set(o.id, n);
      return h("button", { role: "menuitemradio", tabindex: "-1", onclick: () => { toggle(false); btn.focus(); pick(o.id); } }, h("span", { class: "tick" }, icon("M3 8.5l3.2 3L13 5", 14)), o.label, n);
    });
    const menu = h("div", { class: "ddm", role: "menu", "aria-label": name, hidden: true }, items), el = h("div", { class: "ddw" }, btn, menu);
    const outside = (e) => { if (!e.composedPath().includes(el)) toggle(false); };
    function toggle(open) {
      menu.hidden = !open; btn.setAttribute("aria-expanded", String(open));
      el.getRootNode()[open ? "addEventListener" : "removeEventListener"]("pointerdown", outside);
      if (open) (items[options.findIndex((o) => o.id === current)] || items[0]).focus();
    }
    el.addEventListener("focusout", (e) => { if (!menu.hidden && e.relatedTarget && !el.contains(e.relatedTarget)) toggle(false); });
    el.addEventListener("keydown", (e) => {
      const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (menu.hidden) { if (step === 1) { e.preventDefault(); e.stopPropagation(); toggle(true); } return; }
      if (step) { e.preventDefault(); items[(items.indexOf(e.composedPath()[0]) + step + items.length) % items.length].focus(); }
      else if (e.key === "Escape") { e.preventDefault(); toggle(false); btn.focus(); } // closes the menu, not the panel
      else if (e.key === "Tab") return;
      e.stopPropagation();
    });
    return {
      el, btn,
      count: (id, n) => { counts.get(id).textContent = n; },
      select(id) {
        current = id; options.forEach((o, i) => items[i].setAttribute("aria-checked", String(o.id === id)));
        text.replaceChildren(...[face(options.find((o) => o.id === id))].flat());
      },
    };
  }

  /* ---------- side panel ---------- */
  function createPanel(call) {
    const host = document.createElement("div"), s = shadow(host), dlg = h("dialog", { "aria-label": "Task changes" });
    s.append(dlg);
    document.documentElement.append(host);
    tooltips(dlg, dlg);
    let run = 0, onKey = null, backTo = null; // `run` drops answers that arrive after the user moved on
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", () => {
      if (dlg.open) return; // the event arrives late: the panel was already opened again
      run++; onKey = backTo = null; dlg.replaceChildren(); });
    dlg.addEventListener("keydown", (e) => { 
      e.stopPropagation();
      if (onKey) onKey(e);
      if (e.key === "Escape" && backTo && !e.defaultPrevented) { e.preventDefault(); backTo(); } // back to the list first, then out
    });
    const view = { split: false, source: false, ter: false }; // starts from the settings, then remembered while the tab is open
    let prefs = null;
    const loadPrefs = () => prefs || (prefs = call("getPrefs").then((p) => Object.assign(view, p), () => { prefs = null; }));
    /** back = {label, go}: where the panel came from, if anywhere. */
    function show(title, sub, back, ...kids) {
      const main = h("div", { class: "main", tabindex: "-1", autofocus: true });
      backTo = back ? back.go : null;
      match(host);
      dlg.replaceChildren(h("div", { class: "app" }, h("div", { class: "top" }, h("div", {}, back ? h("button", { class: "back", onclick: back.go }, icon("M10 4L6 8l4 4", 14), back.label) : null, h("h2", {}, title), sub ? h("p", {}, sub) : null),
        h("button", { class: "x", "aria-label": "Close", onclick: () => dlg.close() }, icon("M4 4l8 8M12 4l-8 8", 16))), kids, main));
      if (!dlg.open) dlg.showModal();
      main.style.outline = "none"; main.focus();
      return main;
    }
    const stateBox = (title, body, btn) => h("div", { class: "state" }, h("b", {}, title), body, btn ? h("div", {}, btn) : null);
    const errorBox = (e, retry) => stateBox("Couldn't load this", e.message, e.code === "no_token" || e.code === 401
      ? h("button", { class: "btn p", onclick: () => call("openOptions") }, "Open settings") : h("button", { class: "btn", onclick: retry }, "Try again"));

    let again = null;
    /** Starts a new view: answers for the old one are dropped. `retry` runs once a token is added. */
    function begin(retry) { const id = ++run; onKey = null; again = retry; return () => id === run; }
    const taskList = root.TDTaskList({ h, scoreName, icon, flag, dropdown, chevron, bar, avatar, statusPill, int, call, show, begin, stateBox, errorBox, openTask, keys: (fn) => { onKey = fn; } });

    /** ref = {projectId, branch, taskId}; langId opens straight on that language. */
    async function openTask(ref, info, langId) {
      again = () => openTask(ref, info, langId);
      const id = ++run; onKey = null;
      const nav = h("div", { class: "nav" });
      const main = show(info.title, info.sub, info.back, nav);
      main.append(stateBox("Loading changes…", ""));
      let metrics;
      try { [metrics] = await Promise.all([call("metrics", ref), loadPrefs()]); if (id !== run) return; }
      catch (e) { if (id === run) main.replaceChildren(errorBox(e, () => openTask(ref, info, langId))); return; }
      const langs = metrics.languages, store = {};
      if (!langs.length) return main.replaceChildren(stateBox(M.STATUS[metrics.status] || "No edit metrics", "Lokalise returned no languages for this task."));
      let langRun = 0;
      const picker = langs.length > MAX_TABS ? languageMenu(langs, pick) : languageTabs(langs, pick);
      nav.append(picker.el);

      function pick(l) {
        const mine = ++langRun, alive = () => id === run && mine === langRun;
        onKey = null; main.scrollTop = 0;
        picker.select(l);
        if (!M.HAS_ROWS.includes(l.status)) return main.replaceChildren(stateBox(M.STATUS[l.status] || l.status, "Changes in " + l.language + " appear here once Lokalise has scored them."));
        language(l, store[l.lang_id] || (store[l.lang_id] = {}), alive);
      }

      function language(l, st, alive) {
        const c = M.counts(l.metrics), m = l.metrics || {}, total = M.changed(c) + c.unchanged;
        const f = { filter: M.changed(c) ? "changed" : "all", query: "" };
        const notice = h("div", { class: "notice", role: "status", hidden: true }), rowsEl = h("div", { class: "rows" }), foot = h("div", { class: "foot" }), origin = h("section");
        let rows = [], count = 0, pageNo = 1, cur = -1, error = null, job = 0, loading = null; // loading: null | "page" | "all"

        /* Each edit type is its own download. Types follow each other in a fixed order, so page 3 is
           always the same 50 keys and nothing shifts while more is fetched. */
        const types = () => M.typesFor(f.filter, l.status).filter((t) => t === "not_classified_yet" || c[t] > 0);
        const slot = (t) => st[t] || (st[t] = { rows: [], cursor: null, done: false });
        const pending = () => types().filter((t) => !slot(t).done);
        const loaded = () => types().flatMap((t) => slot(t).rows);
        const expected = () => types().reduce((n, t) => n + (slot(t).done ? slot(t).rows.length : Math.max(c[t] || 0, slot(t).rows.length)), 0);
        const inOrder = () => { const out = []; for (const t of types()) { out.push(...slot(t).rows); if (!slot(t).done) break; } return out; };
        // The API can't search or sort, so both work on what has been downloaded.
        const local = () => view.ter || !!f.query.trim();
        async function fetchNext() {
          const t = pending()[0], x = slot(t), at = x.cursor, r = await call("keys", { ...ref, langId: l.lang_id, editType: t, cursor: at });
          if (x.done || x.cursor !== at) return; // another request already added this page
          x.rows.push(...r.keys); x.cursor = r.next; x.done = !r.next;
        }
        /** Downloads until enough() is true. A newer job, or Stop, ends it. Returns whether it finished. */
        async function fetchUntil(enough, kind) {
          const mine = ++job; error = null;
          while (!enough() && pending().length) {
            loading = kind; status();
            try { await fetchNext(); } catch (e) { if (alive() && mine === job) { error = e; loading = null; draw(); } return false; }
            if (!alive() || mine !== job) return false;
          }
          loading = null; draw();
          return true;
        }
        const everything = () => fetchUntil(() => false, "all");
        const needed = () => local() ? (expected() - loaded().length <= AUTO_LOAD ? everything() : fetchUntil(() => loaded().length > 0, "page")) : fetchUntil(() => inOrder().length >= pageNo * PAGE, "page");
        // Back to the first row, unless the reader is still above the list.
        const toTop = () => { main.scrollTop = Math.min(main.scrollTop, main.firstElementChild.offsetHeight); };
        const refresh = () => { pageNo = 1; cur = -1; draw(); toTop(); needed(); };
        async function goTo(n) { pageNo = n; cur = -1; await needed(); if (alive()) toTop(); }

        const filters = [["changed", "Changed", M.changed(c)], ["all", "All", total], ...M.OUTCOMES.filter((x) => c[x.k]).map((x) => [x.k, x.label, c[x.k]])]
          .filter(([k, , n]) => n || k === "all").map(([k, label, n]) => h("button", { class: "chip", "data-k": k, onclick: () => { f.filter = k; refresh(); } }, label, h("i", { class: "num" }, int(n))));
        const search = h("input", { type: "search", placeholder: "Find key or text", "aria-label": "Find a key or text", oninput: () => { f.query = search.value; clearTimeout(search.t); search.t = setTimeout(refresh, 200); } });
        const chip = (label, fn) => h("button", { class: "chip", onclick: fn }, label);
        const src = chip("Source", () => { view.source = !view.source; draw(); }), ter = chip("Sort by TER", () => { view.ter = !view.ter; refresh(); });
        const inl = h("button", { onclick: () => { view.split = false; draw(); } }, "Inline"), spl = h("button", { onclick: () => { view.split = true; draw(); } }, "Split");
        const tools = h("div", { class: "tools" }, filters, h("span", { class: "sp" }), search, src, ter, h("span", { class: "seg", role: "group", "aria-label": "Diff layout" }, inl, spl));

        main.replaceChildren(
          h("div", { class: "sum" },
            h("section", {}, h("div", { class: "score" }, h("div", {}, h("span", {}, scoreName("TER")), h("b", {}, M.fmtTer(m.ter))), h("div", {}, h("span", {}, scoreName("chrF")), h("b", {}, M.fmtInt(m.chrf)))),
              l.status !== "completed" ? h("div", {}, statusPill(l.status)) : null),
            h("section", {}, h("h3", {}, "What happened to each key"), bar(c, true), h("div", { class: "leg" }, M.OUTCOMES.map((x) => h("div", {}, h("i", { class: "sw " + x.k }), x.label, h("span", {}, int(c[x.k]), h("i", {}, M.share(c[x.k], total))))))),
            origin),
          h("div", { class: "stick" }, tools, notice), rowsEl, foot);

        function originSection() {
          const x = slot("edited"), g = M.sourceBreakdown(x.rows);
          if (!c.edited) return origin.replaceChildren();
          origin.replaceChildren(h("h3", {}, "Where the edits came from"), ...(g.length ? [
            h("span", { class: "bar lg" }, g.map((y) => h("i", { class: y.method, width: y.share * 100 + "%", title: y.label }))),
            h("div", { class: "leg one" }, g.map((y) => h("div", {}, h("i", { class: "sw " + y.method }), y.label, h("span", { title: "Edited keys, and their average score" }, int(y.keys), h("i", {}, y.ter != null ? "TER " + M.fmtTer(y.ter) : "chrF " + M.fmtInt(y.chrf)))))),
            x.done ? null : h("span", { class: "mut" }, "Based on the first " + int(x.rows.length) + " of " + int(c.edited) + " edited keys.")].filter(Boolean) : [h("span", { class: "mut" }, "Loading…")]));
        }

        const author = (r) => {
          const known = r.contributor && r.contributor !== "Unknown", name = known ? r.contributor : "Unknown author";
          const what = !known ? "Several people could have written this text, or Lokalise has no author for it." : r.edit_type === "unchanged" ? "Completed this language. This key wasn't edited." : "Wrote the final text";
          const el = known ? avatar(name) : h("span", { class: "av q" }, "?");
          el.setAttribute("role", "img"); el.setAttribute("aria-label", "Author: " + name);
          el.tip = () => [known ? avatar(name, true) : null, h("span", {}, h("b", {}, name), h("small", {}, what))].filter(Boolean);
          return h("span", { class: "au" }, el);
        };
        /** Edge line in the colour of "Where the edits came from". New content started from nothing, so it has none. */
        const originLine = (r) => {
          if (r.edit_type === "new_content") return null;
          const k = M.METHOD[r.baseline_method] ? r.baseline_method : "other", label = M.METHOD[k];
          const el = h("span", { class: "or", role: "img", "aria-label": "Started from " + label }, h("i", { class: k }));
          const what = "Starting text" + (r.baseline_engine && r.baseline_engine !== label ? " by " + r.baseline_engine : "");
          el.tip = () => [h("i", { class: "dot " + k }), h("span", {}, h("b", {}, label), h("small", {}, what))];
          return el;
        };
        function row(r) {
          const o = M.OUTCOMES.find((x) => x.k === r.edit_type), isNew = r.edit_type === "new_content";
          const a = isNew ? "" : r.target_task_start || "", b = r.target_task_end || "", sa = r.source_task_start || "", sb = r.source_task_end || "";
          const moved = r.source_task_start != null && sa !== sb;
          const srcOf = (side) => moved ? h("div", { class: "src chg", title: "The source changed during the task" }, diffText(sa, sb, side)) : view.source ? h("div", { class: "src" }, diffText(sb, sb)) : null;
          const cells = view.split ? [h("div", { class: "c c1" }, srcOf("del"), isNew ? h("span", { class: "mut" }, "-") : diffText(a, b, "del")), h("div", { class: "c c2" }, srcOf("ins"), isNew ? diffText(b, b) : diffText(a, b, "ins"))]
            : [h("div", { class: "c" }, srcOf(null), isNew ? diffText(b, b) : diffText(a, b, null))];
          const name = h("span", { class: "kn" }, ((r.key_name || "Deleted key " + r.key_id) + (r.segment_number > 1 ? " #" + r.segment_number : "")).split(/(?<=[._:/-])/).flatMap((x) => [x, h("wbr")]));
          const el = h("div", { class: "r k" }, originLine(r), name, cells, author(r), h("span", {}, h("span", { class: "pill " + r.edit_type }, o ? o.label : "Not classified")), h("span", { class: "num ais", "data-l": "AI score" }, M.fmtInt(r.ai_score)), h("span", { class: "num", "data-l": "TER" }, M.fmtTer(r.ter)), h("span", { class: "num", "data-l": "chrF" }, M.fmtInt(r.chrf)));
          return el;
        }
        function draw() {
          const all = local() ? M.selectRows(loaded(), { query: f.query, sort: view.ter ? "ter" : "file" }) : inOrder();
          count = local() ? all.length : expected();
          rows = all.slice((pageNo - 1) * PAGE, pageNo * PAGE);
          filters.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === f.filter)));
          for (const [b, on] of [[src, view.source], [ter, view.ter], [inl, !view.split], [spl, view.split]]) b.setAttribute("aria-pressed", String(on));
          rowsEl.className = "rows" + (view.split ? " split" : "");
          rowsEl.replaceChildren(h("div", { class: "r h" }, h("span", {}, "Key"), view.split ? [h("span", {}, "Before"), h("span", {}, "After")] : h("span", {}, "Translation"), h("span", { class: "au" }, "Author"), h("span", {}, "Outcome"), h("span", { class: "num ais", title: "AI score of the starting text, not of the final one. A dash means Lokalise kept no score" }, "AI score"), h("span", { class: "num" }, "TER"), h("span", { class: "num" }, "chrF")), ...rows.map(row));
          if (cur >= 0 && rowsEl.children[cur + 1]) rowsEl.children[cur + 1].classList.add("cur");
          originSection(); status();
        }
        /** Everything that changes while loading, without touching the rows being read. */
        function status() {
          const have = int(loaded().length), all = int(expected()), partial = pending().length > 0;
          rowsEl.classList.toggle("busy", loading === "page" && rows.length > 0);
          notice.hidden = !(loading === "all" || (local() && partial && !loading));
          notice.replaceChildren(...(loading === "all" ? [h("span", {}, "Loading keys: " + have + " of " + all), h("button", { class: "btn", onclick: () => { job++; loading = null; draw(); } }, "Stop")]
            : [h("span", {}, "This covers the " + have + " keys loaded so far, out of " + all + "."), h("button", { class: "btn", onclick: everything }, "Load all " + all + " keys")]));
          const pages = Math.max(1, Math.ceil(count / PAGE)), from = (pageNo - 1) * PAGE;
          const url = "/project/" + ref.projectId + "/?view=single&single_lang_id=" + l.lang_id + "&filter=task_" + ref.taskId + (ref.branch ? "&branch=" + encodeURIComponent(ref.branch) : "");
          foot.replaceChildren(...(error ? [errorBox(error, needed)] : [
            h("span", { class: "mut num", role: "status" }, loading === "page" ? "Loading keys…" : rows.length ? int(from + 1) + " to " + int(from + rows.length) + " of " + int(count) + (count === 1 ? " key" : " keys") : loading ? "Loading keys…" : f.query ? "No keys match your search." : "No keys here."),
            pages > 1 ? h("nav", { class: "pager", "aria-label": "Keys pages" }, h("button", { class: "btn", disabled: pageNo <= 1 || !!loading, onclick: () => goTo(pageNo - 1) }, "Previous"), h("span", { class: "num" }, int(pageNo) + " / " + int(pages)), h("button", { class: "btn", disabled: pageNo >= pages || !!loading, onclick: () => goTo(pageNo + 1) }, "Next")) : null,
            h("span", { class: "sp" }),
            h("a", { href: "https://app.lokalise.com" + url, target: "_blank", rel: "noopener" }, "Open in editor"),
            h("button", { class: "btn", disabled: !count || !!loading, title: partial ? "Downloads all " + all + " keys first" : null, onclick: exportCsv }, "Export CSV")].filter(Boolean)));
          if (!s.activeElement) main.focus({ preventScroll: true }); // a redraw removed the focused button: keep shortcuts alive
        }
        async function exportCsv() {
          if (pending().length && !(await everything())) return; // stopped or failed: never hand over a partial file
          const a = h("a", { download: "task-" + ref.taskId + "-" + l.lang_iso + "-edit-metrics.csv" });
          a.href = URL.createObjectURL(new Blob(["\ufeff" + M.toCsv(M.selectRows(loaded(), { query: f.query, sort: view.ter ? "ter" : "file" }))], { type: "text/csv" }));
          a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        }
        onKey = (e) => {
          if (e.metaKey || e.ctrlKey || e.altKey || (e.key !== "j" && e.key !== "k") || e.composedPath()[0].tagName === "INPUT") return;
          const all = rowsEl.querySelectorAll(".r.k"), n = cur + (e.key === "j" ? 1 : -1);
          if (!all[n]) return;
          if (all[cur]) all[cur].classList.remove("cur");
          cur = n; all[n].classList.add("cur"); all[n].scrollIntoView({ block: "nearest" });
        };
        refresh();
      }
      pick(langs.find((l) => l.lang_id === langId) || M.byChanges(langs).find((l) => M.HAS_ROWS.includes(l.status)) || langs[0]);
    }

    const changedLabel = (l) => (l.metrics ? int(M.changed(M.counts(l.metrics))) : "-");
    function languageTabs(langs, pick) {
      const btns = langs.map((l) => h("button", { class: "tab", role: "tab", onclick: () => pick(l) }, flag(l.lang_iso), l.language, h("i", {}, changedLabel(l))));
      return { el: h("div", { class: "tabs", role: "tablist", "aria-label": "Languages" }, btns), select: (l) => btns.forEach((b, i) => b.setAttribute("aria-selected", String(langs[i] === l))) };
    }
    /** Many languages: one button that opens a searchable list, most changed first. */
    function languageMenu(langs, pick) {
      const sorted = M.byChanges(langs), label = h("span"), btn = h("button", { class: "btn lm", "aria-haspopup": "listbox", "aria-expanded": "false", onclick: () => toggle(pop.hidden) }, label, icon("M4 6l4 4 4-4", 12));
      const input = h("input", { type: "text", role: "combobox", "aria-expanded": "true", "aria-controls": "ll", placeholder: "Find a language", "aria-label": "Find a language", oninput: () => fill() });
      const list = h("div", { id: "ll", role: "listbox", "aria-label": "Languages" }), pop = h("div", { class: "pop", hidden: true }, input, h("div", { class: "lo h" }, h("span", {}, "Language"), h("span", { class: "num" }, "Changed"), h("span", { class: "num" }, "TER")), list);
      const el = h("div", { class: "menu" }, btn, pop, h("span", { class: "mut" }, langs.length + " languages"));
      let shown = [], at = 0, current = null;
      function fill() {
        const q = input.value.trim().toLowerCase();
        shown = sorted.filter((l) => !q || l.language.toLowerCase().includes(q) || l.lang_iso.toLowerCase().includes(q));
        at = q ? 0 : Math.max(0, shown.indexOf(current));
        list.replaceChildren(...(shown.length ? shown.map((l, i) => h("div", { class: "lo", role: "option", id: "lo" + i, "aria-selected": String(l === current), onclick: () => choose(l) }, h("span", {}, flag(l.lang_iso), l.language), h("span", { class: "num" }, changedLabel(l)), h("span", { class: "num" }, M.fmtTer(l.metrics && l.metrics.ter)))) : [h("div", { class: "lo mut" }, "No language matches.")]));
        move(0);
      }
      function move(d) {
        if (!shown.length) return input.removeAttribute("aria-activedescendant");
        at = Math.min(shown.length - 1, Math.max(0, at + d));
        [...list.children].forEach((x, i) => x.classList.toggle("on", i === at));
        input.setAttribute("aria-activedescendant", "lo" + at);
        list.children[at].scrollIntoView({ block: "nearest" });
      }
      function toggle(open) { pop.hidden = !open; btn.setAttribute("aria-expanded", String(open)); if (open) { input.value = ""; input.focus(); fill(); } }
      function choose(l) { toggle(false); btn.focus(); pick(l); }
      el.addEventListener("focusout", (e) => { if (!pop.hidden && e.relatedTarget && !el.contains(e.relatedTarget)) toggle(false); });
      dlg.addEventListener("pointerdown", (e) => { if (el.isConnected && !pop.hidden && !e.composedPath().includes(el)) toggle(false); });
      pop.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); move(e.key === "ArrowDown" ? 1 : -1); }
        else if (e.key === "Enter" && shown[at]) { e.preventDefault(); choose(shown[at]); }
        else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); toggle(false); btn.focus(); } // closes the list, not the panel
      });
      return { el, select: (l) => { current = l; label.replaceChildren(...[flag(l.lang_iso), l.language + ", " + changedLabel(l) + " changed"].filter(Boolean)); } };
    }
    // A panel stuck on "add a token" starts over by itself.
    const settingsChanged = () => { prefs = null; const b = dlg.open && s.querySelector(".state .btn"); if (b && b.textContent === "Open settings") again && again(); };
    return { openList: taskList.open, openTask, settingsChanged };
  }

  root.TDUi = { h, shadow, languageRows, createPanel };
})(globalThis);
