/* The "Closed tasks" list in the side panel. The list is one request; scores are one small request
   per task: at most one page of them, and only for rows that stay on screen. API text is only ever set as text, never as HTML. */
(function (root) {
  const M = root.TDModel;
  const PAGE = 20;      // tasks on a page
  const SETTLE = 350;   // ms without scrolling, typing or paging before scores are requested
  const PARALLEL = 2;   // score requests waiting at once, so opening a task never queues behind the list
  const HOPELESS = ["no_token", "stale", 401, 403, 429]; // the next task would fail the same way
  const SORTS = [["newest", "Newest first"], ["oldest", "Oldest first"], ["keys", "Most keys"], ["words", "Most words"]];

  root.TDTaskList = function (kit) {
    const { h, scoreName, icon, flag, dropdown, chevron, bar, avatar, statusPill, int, call, show, begin, stateBox, errorBox, openTask } = kit;
    const plural = (n, word) => int(n || 0) + " " + word + (n === 1 ? "" : "s");
    const tipBox = (title, ...lines) => () => [h("span", {}, h("b", {}, title), lines.filter(Boolean).map((x) => h("small", {}, x)))];
    const some = (names, n) => names.slice(0, n).join(", ") + (names.length > n ? " and " + (names.length - n) + " more" : "");
    const bone = (cls) => h("i", { class: "sk " + (cls || "") });

    /** Help for fixing the integration, only when the Tasks page isn't fully recognised. */
    function footer(diag) {
      return diag.ok ? "" : h("div", { class: "foot" }, h("span", { class: "mut" }, diag.summary), h("span", { class: "sp" }),
        h("button", { class: "btn", onclick: (e) => { const b = e.currentTarget; navigator.clipboard.writeText(diag.report()).then(() => (b.textContent = "Copied")); } }, "Copy page diagnostics"));
    }

    async function open(ctx, diag) {
      const alive = begin(() => open(ctx, diag)), main = show("Closed tasks", "Loading tasks…");
      main.setAttribute("aria-busy", "true");
      main.append(h("div", { class: "rows", "aria-hidden": "true" }, Array.from({ length: 8 }, () => h("div", { class: "task" }, h("span", { class: "tt" }, bone("w60"), bone("w30")), bone("w60"), bone("w60"), bone(), bone(), bone(), bone("w60"), h("span")))));
      let r;
      try { r = await call("tasks", ctx); }
      catch (e) { if (alive()) { show("Closed tasks").replaceChildren(errorBox(e, () => open(ctx, diag)), footer(diag)); } return; }
      if (!alive()) return;
      if (!r.tasks.length) return show("Closed tasks").replaceChildren(stateBox("No closed tasks yet", "Edit metrics appear after a task closes."), footer(diag));
      view({ ctx, diag, tasks: r.tasks, more: r.more, query: "", type: "all", sort: "newest", page: 1, scroll: 0, last: null, scores: new Map(), asked: new Set(), paint: new Map(), next: null, off: null, failed: null });
    }

    /** Draws the list from `st`, which outlives the view: coming back from a task finds it as it was. */
    function view(st) {
      const alive = begin(() => open(st.ctx, st.diag));
      const sum = (k) => st.tasks.reduce((n, t) => n + (t[k] || 0), 0);
      const search = h("input", { type: "text", placeholder: "Search…", title: "Title, language or person", "aria-label": "Find a task, language or person", oninput: () => { st.query = search.value; restart(); } });
      search.value = st.query;
      const wipe = h("button", { class: "ib", "aria-label": "Clear search", onclick: () => { st.query = search.value = ""; restart(); search.focus(); } }, icon("M4 4l8 8M12 4l-8 8", 12));
      const kinds = M.taskTypes(st.tasks);
      const filter = dropdown({ name: "Task type", cls: "p", options: [{ id: "all", label: "All types" }, ...kinds.map((k) => ({ id: k, label: M.TYPE[k] || k }))], face: (o) => (o.id === "all" ? "Filter" : ["Filter ", h("b", {}, o.label)]), pick: (id) => { st.type = id; restart(); } });
      const reset = h("button", { class: "ib", "aria-label": "Reset filter", title: "Reset filter", onclick: () => { st.type = "all"; restart(); filter.btn.focus(); } }, icon("M4 4l8 8M12 4l-8 8", 12));
      const sort = dropdown({ name: "Sort tasks", options: SORTS.map(([id, label]) => ({ id, label })), face: (o) => ["Sort: ", h("b", {}, o.label)], pick: (id) => { st.sort = id; restart(); } });
      const found = h("span", { class: "mut num", role: "status" }), notice = h("div", { class: "notice", role: "alert", hidden: true });
      const main = show("Closed tasks", [plural(st.tasks.length, "task"), plural(sum("keys_count"), "key"), plural(sum("words_count"), "word")].join(" · "), null,
        h("div", { class: "tools lt" }, filter.el, reset, sort.el, found, h("span", { class: "sp" }), h("label", { class: "srch" }, icon("M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10zM10.8 10.8L14 14", 14), search, wipe)), notice);
      const rows = h("div", { class: "rows" }), pages = h("div", { class: "foot pages" });
      const head = h("div", { class: "task h" }, h("span", {}, "Task"), h("span", {}, "Languages"), h("span", {}, "Size"), h("span", {}, "Changes"), h("span", { class: "num" }, scoreName("TER")), h("span", { class: "num" }, scoreName("chrF")), h("span", {}, "Closed"), h("span"));
      main.append(head, rows, pages, footer(st.diag));

      let list = [], perMonth = new Map(), timer;
      const onScreen = new Map(); // row element -> task, for rows still waiting for scores
      const seen = new IntersectionObserver((es) => {
        if (!alive()) return seen.disconnect();
        for (const e of es) e.isIntersecting ? onScreen.set(e.target, e.target.task) : onScreen.delete(e.target);
        settle();
      }, { root: main });
      // Rows that only pass by, while scrolling, typing or paging, cost nothing.
      const settle = () => { clearTimeout(timer); timer = setTimeout(() => st.next(), SETTLE); };
      main.addEventListener("scroll", settle, { passive: true });

      st.next = () => {
        if (!alive() || st.off || st.failed) return;
        for (const t of onScreen.values()) {
          if (st.asked.size >= PARALLEL) return;
          if (st.scores.has(t.task_id) || st.asked.has(t.task_id)) continue;
          st.asked.add(t.task_id);
          call("metrics", { ...st.ctx, taskId: t.task_id }).catch((e) => ({ error: e.message, code: e.code })).then((d) => {
            st.asked.delete(t.task_id); st.scores.set(t.task_id, d);
            if (d.status === "not_enabled") { st.off = d; st.paint.forEach((paint, id) => paint(st.scores.get(id) || d)); return; } // the whole team has it off
            if (HOPELESS.includes(d.code)) { st.failed = d; st.paint.forEach((paint, id) => paint(st.scores.get(id) || d)); return st.warn(); }
            const paint = st.paint.get(t.task_id); if (paint) paint(d);
            if (d.error) st.warn();
            st.next();
          });
        }
      };

      st.warn = () => {
        const bad = [...st.scores.values()].find((d) => d.error);
        notice.hidden = !bad;
        if (bad) notice.replaceChildren(h("span", {}, "Some scores couldn't be loaded. " + bad.error), bad.code === "no_token" || bad.code === 401
          ? h("button", { class: "btn", onclick: () => call("openOptions") }, "Open settings") : "", h("button", { class: "btn", onclick: () => {
            for (const [id, d] of st.scores) if (d.error) st.scores.delete(id);
            st.failed = null; st.warn(); draw(); main.focus({ preventScroll: true });
          } }, "Try again"));
      };

      function restart() { st.page = 1; draw(); main.scrollTop = 0; }
      function goTo(n) { st.page = n; draw(); main.scrollTop = 0; main.focus({ preventScroll: true }); }
      function draw() {
        const matches = M.selectTasks(st.tasks, { query: st.query, sort: st.sort }), byMonth = st.sort === "newest" || st.sort === "oldest";
        list = st.type === "all" ? matches : matches.filter((t) => t.task_type === st.type);
        filter.count("all", int(matches.length)); kinds.forEach((k) => filter.count(k, int(matches.filter((t) => t.task_type === k).length)));
        filter.select(st.type); sort.select(st.sort); found.textContent = st.type === "all" && !st.query ? "" : int(list.length) + " of " + plural(st.tasks.length, "task"); reset.hidden = st.type === "all"; wipe.hidden = !st.query;
        seen.disconnect(); onScreen.clear(); st.paint.clear();
        head.hidden = pages.hidden = !list.length;
        if (!list.length) return rows.replaceChildren(stateBox("No matching tasks", "Try another search or task type.", h("button", { class: "btn", onclick: () => { st.query = search.value = ""; st.type = "all"; restart(); search.focus(); } }, "Clear filters")));
        perMonth = new Map();
        if (byMonth) for (const t of list) { const m = M.monthOf(t.completed_at_timestamp); perMonth.set(m, (perMonth.get(m) || 0) + 1); }
        const last = Math.ceil(list.length / PAGE), from = (st.page - 1) * PAGE, shown = list.slice(from, from + PAGE), out = [];
        let month = null;
        for (const t of shown) {
          const m = byMonth ? M.monthOf(t.completed_at_timestamp) : null;
          if (m !== month) { month = m; out.push(h("h3", { class: "mo" }, m, h("i", {}, plural(perMonth.get(m), "task")))); }
          out.push(row(t));
        }
        rows.replaceChildren(...out);
        out.forEach((el) => { if (el.task && !st.scores.has(el.task.task_id)) seen.observe(el); });
        pages.replaceChildren(...[h("span", { class: "mut num" }, int(from + 1) + " to " + int(from + shown.length) + " of " + plural(list.length, "task") + (st.more ? ". Lokalise has more; only the first " + int(st.tasks.length) + " are listed." : "")), h("span", { class: "sp" }),
          last > 1 ? h("nav", { class: "pager", "aria-label": "Task pages" }, h("button", { class: "btn", disabled: st.page <= 1, onclick: () => goTo(st.page - 1) }, "Previous"), h("span", { class: "num" }, int(st.page) + " / " + int(last)), h("button", { class: "btn", disabled: st.page >= last, onclick: () => goTo(st.page + 1) }, "Next")) : null].filter(Boolean));
      }

      function row(t) {
        const people = M.taskPeople(t), langs = t.languages, closed = M.fmtDate(t.completed_at_timestamp), title = t.title || "Task " + t.task_id;
        const who = people.length ? h("span", { class: "ppl" }, h("span", { class: "avs", "aria-hidden": "true" }, people.slice(0, 3).map((n) => avatar(n))), h("span", { class: "nm" }, people.length > 2 ? people.length + " people" : people.join(", "))) : null;
        if (people.length > 2) who.tip = tipBox(people.length + " people", some(people, 12));
        const codes = h("span", { class: "lgs", role: "img", "aria-label": some(langs.map((l) => l.language_name), 12) }, langs.slice(0, 3).map((l) => h("i", {}, flag(l.language_iso), l.language_iso)), langs.length > 3 ? h("i", { class: "plus" }, "+" + (langs.length - 3)) : null);
        codes.tip = tipBox(plural(langs.length, "language"), some(langs.map((l) => l.language_name), 12));
        const when = h("span", { class: "when" }, closed);
        const dates = [t.closed_by && "by " + t.closed_by, t.created_at_timestamp && "Created " + M.fmtDate(t.created_at_timestamp), t.due_date_timestamp && "Due " + M.fmtDate(t.due_date_timestamp)].filter(Boolean);
        when.tip = tipBox("Closed " + closed, ...dates);
        when.append(h("span", { class: "vh" }, " " + dates.join(", ")));
        const heavy = h("span", { class: "ty heavy", hidden: true }, "Heavy edits");
        let breakdown = [];
        const changes = h("span", { class: "chg" }), ter = h("span", { class: "num", "data-l": "TER" }), chrf = h("span", { class: "num", "data-l": "chrF" });
        const paint = (d) => {
          const m = d && d.metrics, scored = m && M.HAS_ROWS.includes(d.status);
          changes.tip = null; breakdown = []; heavy.hidden = !(scored && M.tone(m.ter) === "hi");
          if (!d) { changes.replaceChildren(bone(), bone("w60")); ter.replaceChildren(bone()); chrf.replaceChildren(bone()); return; }
          ter.textContent = M.fmtTer(m && m.ter); chrf.textContent = M.fmtInt(m && m.chrf);
          if (d.error) { changes.replaceChildren(h("span", { class: "mut", title: d.error }, "Couldn't load")); return; }
          if (!scored) { changes.replaceChildren(d.status === "not_enabled" ? h("span", { class: "mut", title: M.STATUS.not_enabled }, "Scoring is off") : d.status === "no_metrics" ? h("span", { class: "mut", title: M.STATUS.no_metrics }, "No metrics") : statusPill(d.status)); return; }
          const c = M.counts(m), n = M.changed(c);
          changes.replaceChildren(bar(c), h("small", {}, int(n) + " of " + plural(n + c.unchanged, "translation") + " changed"));
          changes.querySelectorAll("[title]").forEach((x) => x.removeAttribute("title")); // the tooltip says it all
          breakdown = M.OUTCOMES.filter((x) => c[x.k]).map((x) => x.label + ": " + int(c[x.k]));
          if (d.status !== "completed") breakdown.push(M.STATUS[d.status]);
          changes.tip = tipBox("Translations", ...breakdown, langs.length > 1 && "One key in " + langs.length + " languages counts as " + langs.length + ".");
        };
        paint(st.scores.get(t.task_id) || st.off || st.failed); st.paint.set(t.task_id, paint);
        const el = h("button", { class: "task", onclick: () => go(t, title, closed) },
          h("span", { class: "tt" }, h("b", { title: title + (t.description ? "\n" + t.description : "") }, title), h("span", { class: "tm" }, h("span", { class: "ty " + t.task_type }, M.TYPE[t.task_type] || t.task_type), heavy, who)),
          codes, h("span", { class: "size" }, plural(t.keys_count, "key"), h("small", {}, plural(t.words_count, "word"))), changes, ter, chrf, when, chevron());
        el.task = t;
        el.keytip = () => tipBox(title, t.description, "Closed " + closed + (t.closed_by ? " by " + t.closed_by : ""), ...dates.filter((x) => !x.startsWith("by ")), langs.length > 3 && some(langs.map((l) => l.language_name), 12), people.length > 2 && some(people, 12), breakdown.join(", "))();
        return el;
      }

      function go(t, title, closed) {
        st.scroll = main.scrollTop; st.last = t.task_id;
        openTask({ ...st.ctx, taskId: t.task_id }, { title, sub: [M.TYPE[t.task_type] || t.task_type, "Closed " + closed, plural(t.keys_count, "key")].join(" · "), back: { label: "Closed tasks", go: () => view(st) } });
      }

      kit.keys((e) => {
        const at = e.composedPath()[0], typing = at === search;
        if (typing && e.key === "Escape" && search.value) { e.preventDefault(); search.value = st.query = ""; return restart(); } // clears first, closes next
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        if (e.key === "/" && !typing) { e.preventDefault(); return search.focus(); }
        const step = e.key === "ArrowDown" || (e.key === "j" && !typing) ? 1 : e.key === "ArrowUp" || (e.key === "k" && !typing) ? -1 : 0;
        if (!step) return;
        const all = [...rows.querySelectorAll("button.task")], i = all.indexOf(at.closest ? at.closest("button.task") : null);
        const to = i < 0 ? (step > 0 ? all[0] : null) : i + step < 0 ? search : all[i + step];
        if (to) { e.preventDefault(); to.focus(); }
      });

      draw(); st.warn();
      if (st.last != null) {
        main.scrollTop = st.scroll;
        const el = [...rows.children].find((x) => x.task && x.task.task_id === st.last);
        if (el) el.focus({ preventScroll: true });
      }
    }
    return { open };
  };
})(globalThis);
