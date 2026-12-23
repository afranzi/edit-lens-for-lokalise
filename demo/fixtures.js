/* Invented sample data in the shape of the documented API responses. */
(function (root) {
  const L = { de: [597, "German"], es: [608, "Spanish"], ja: [616, "Japanese"], fr: [673, "French"] };
  let id = 9000;
  const K = (name, iso, type, src, a, b, ter, chrf, method, engine, who, extra) => ({
    key_id: ++id, key_name: name, lang_id: L[iso][0], language: L[iso][1], lang_iso: iso, segment_number: 1, contributor_id: 7, contributor: who,
    source_task_start: src, source_task_end: src, target_task_start: a, target_task_end: b, baseline_method: method, baseline_engine: engine || null,
    ai_score: null, post_edit_status: "completed", edit_type: type, ter, chrf, ...extra });
  const de = [
    K("checkout.cta.pay_now", "de", "edited", "Pay {amount} now", "Bezahlen Sie {amount} jetzt", "Jetzt {amount} bezahlen", 0.5, 68, "machine_translation", "DeepL", "Mara Klein"),
    K("checkout.error.card_declined", "de", "edited", "Your card was declined. Try another card or contact your bank.", "Ihre Karte wurde abgelehnt. Versuchen Sie eine andere Karte oder kontaktieren Sie Ihre Bank.", "Ihre Karte wurde abgelehnt. Bitte verwenden Sie eine andere Karte oder wenden Sie sich an Ihre Bank.", 0.36, 74, "ai", "Lokalise AI", "Mara Klein", { ai_score: 91 }),
    K("onboarding.welcome.title", "de", "edited", "Welcome back, {{first_name}}!", "Willkommen zurück {{first_name}}!", "Willkommen zurück, {{first_name}}!", 0.2, 95, "translation_memory", null, "Mara Klein"),
    K("pricing.annual.note", "de", "retranslated", "Save 20% with yearly billing", "Sparen Sie 15 % bei jährlicher Abrechnung", "Sparen Sie 20 % bei jährlicher Abrechnung", null, null, "translation_memory", null, "Jonas Reuter", { source_task_start: "Save 15% with yearly billing" }),
    K("settings.passkey.intro", "de", "new_content", "Sign in with a passkey instead of a password.", "", "Melden Sie sich mit einem Passkey statt mit einem Passwort an.", null, null, "other", null, "Jonas Reuter"),
    K("cart.items", "de", "edited", '{"one":"%i item","other":"%i items"}', '{"one":"%i Gegenstand","other":"%i Gegenstände"}', '{"one":"%i Artikel","other":"%i Artikel"}', 0.5, 41, "ai", "Lokalise AI", "Mara Klein", { ai_score: 82 }),
    K("nav.home", "de", "unchanged", "Home", "Startseite", "Startseite", 0, 100, "translation_memory", null, "Mara Klein"),
    K("nav.help", "de", "unchanged", "Help", "Hilfe", "Hilfe", 0, 100, "translation_memory", null, "Unknown"),
    K("email.footer.unsubscribe", "de", "unchanged", 'Don\'t want these emails? <a href="%s">Unsubscribe</a>', 'Keine E-Mails mehr? <a href="%s">Abmelden</a>', 'Keine E-Mails mehr? <a href="%s">Abmelden</a>', 0, 100, "human_translation", null, "Mara Klein"),
  ];
  const es = [
    K("checkout.cta.pay_now", "es", "unchanged", "Pay {amount} now", "Pagar {amount} ahora", "Pagar {amount} ahora", 0, 100, "machine_translation", "DeepL", "Diego Ramos"),
    K("onboarding.welcome.title", "es", "edited", "Welcome back, {{first_name}}!", "¡Bienvenido de nuevo, {{first_name}}!", "¡Hola de nuevo, {{first_name}}!", 0.14, 84, "ai", "Lokalise AI", "Diego Ramos", { ai_score: 88 }),
    K("nav.help", "es", "unchanged", "Help", "Ayuda", "Ayuda", 0, 100, "translation_memory", null, "Diego Ramos"),
  ];
  const ja = [
    K("checkout.error.card_declined", "ja", "edited", "Your card was declined. Try another card or contact your bank.", "カードが拒否されました。別のカードを試すか、銀行に連絡してください。", "カードが承認されませんでした。別のカードをお試しいただくか、銀行にお問い合わせください。", null, 58, "ai", "Lokalise AI", "Aya Mori", { ai_score: 90 }),
    K("nav.home", "ja", "unchanged", "Home", "ホーム", "ホーム", null, 100, "translation_memory", null, "Aya Mori"),
  ];
  const sum = (rows) => {
    const n = (t) => rows.filter((r) => r.edit_type === t).length, avg = (f) => { const v = rows.filter((r) => r.edit_type !== "retranslated" && r[f] != null).map((r) => r[f]); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    const t = avg("ter"), c = avg("chrf");
    return { keys_edited: n("edited"), keys_retranslated: n("retranslated"), keys_new_content: n("new_content"), keys_unchanged: n("unchanged"), ter: t == null ? null : Math.round(t * 100) / 100, chrf: c == null ? null : Math.round(c) };
  };
  const lang = (iso, status, rows) => ({ lang_id: L[iso][0], language: L[iso][1], lang_iso: iso, status, has_scoring_failures: false, metrics: rows ? sum(rows) : null });
  const T = (task_id, title, task_type, isos, words, extra) => ({ task_id, title, task_type, status: "completed", keys_count: 9, words_count: words, created_at_timestamp: 1796300000, completed_at_timestamp: 1797000000 - (task_id - 480100) * 40000, completed_by: 10, completed_by_email: "x@example.com", languages: isos.map((i) => ({ language_id: L[i][0], language_iso: i, language_name: L[i][1], users: ({ de: ["Mara Klein", "Jonas Reuter"], es: ["Diego Ramos"], ja: ["Aya Mori"] }[i] || (i === "fr" ? [] : ["Alex Doe"])).map((fullname) => ({ user_id: fullname.length, fullname, email: "x@example.com" })), groups: [], keys: [1, 2, 3] })), ...extra });
  const tasks = [
    T(480101, "Checkout and onboarding: December review", "review", ["de", "es", "ja"], 214),
    T(480102, "Help center refresh", "translation", ["fr"], 530),
    T(480103, "Release notes 4.2", "translation", ["es"], 96),
    T(480105, "Still open", "translation", ["es"], 40, { status: "in_progress" }),
    T(480104, "Release notes 4.2", "translation", ["es"], 96),
  ];
  // One big task: 40 languages, and 3,200 keys in Italian.
  const names = "Italian,Polish,Dutch,Portuguese,Swedish,Danish,Finnish,Norwegian,Czech,Slovak,Hungarian,Romanian,Bulgarian,Greek,Turkish,Ukrainian,Croatian,Serbian,Slovenian,Lithuanian,Latvian,Estonian,Catalan,Basque,Galician,Korean,Thai,Vietnamese,Indonesian,Malay,Hindi,Bengali,Tamil,Hebrew,Arabic,Persian,Icelandic,Irish,Welsh,Maltese".split(",");
  const big = [], bigLangs = names.map((n, i) => {
    const iso = n.slice(0, 2).toLowerCase() + i; L[iso] = [2000 + i, n];
    const e = i ? (i * 37) % 90 + 1 : 640, u = i ? 300 - e : 2560, list = [];
    for (let k = 0; k < e + u; k++) { const ed = k < e; list.push(K("catalogue.item_" + String(k + 1).padStart(4, "0"), iso, ed ? "edited" : "unchanged", "Item " + (k + 1), "Prodotto " + (k + 1), ed ? "Articolo " + (k + 1) : "Prodotto " + (k + 1), ed ? 0.1 + (k * 7 % 90) / 100 : 0, ed ? 70 : 100, k % 3 ? "ai" : "translation_memory", null, "Alex Doe")); }
    big.push(...list);
    return lang(iso, "completed", list);
  });
  tasks.splice(1, 0, T(480110, "Full catalogue, all languages", "review", names.map((n, i) => n.slice(0, 2).toLowerCase() + i), 9800, { keys_count: 3200 }));
  const rows = { 480110: big, 480101: [...de, ...es, ...ja], 480103: es };
  const metrics = {
    480110: { task_id: 480110, status: "completed", has_scoring_failures: false, metrics: sum(big), languages: bigLangs },
    480101: { task_id: 480101, status: "completed", has_scoring_failures: false, metrics: sum(rows[480101]), languages: [lang("de", "completed", de), lang("ja", "completed", ja), lang("es", "completed", es)] },
    480102: { task_id: 480102, status: "computing_metrics", has_scoring_failures: false, metrics: null, languages: [lang("fr", "computing_metrics")] },
    480103: { task_id: 480103, status: "completed", has_scoring_failures: false, metrics: sum(es), languages: [lang("es", "completed", es)] },
    480104: { task_id: 480104, status: "no_metrics", has_scoring_failures: false, metrics: null, languages: [lang("es", "no_metrics")] },
  };
  function keys(taskId, langId, type, cursor, limit) {
    const all = (rows[taskId] || []).filter((r) => (!langId || r.lang_id === Number(langId)) && (!type || r.edit_type === type)), at = Number(cursor || 0);
    return { status: metrics[taskId].status, keys: all.slice(at, at + limit), next: at + limit < all.length ? String(at + limit) : null };
  }
  // Older tasks: in the closed task list, not on the page.
  const history = ["Pricing page: autumn campaign|review|de,fr,es,ja|640|120", "Mobile app 7.3 strings|automatic_translation|de,es|212|33", "Mobile app 7.3 review|review|de,es|212|33", "Legal: terms of service|translation|fr|1890|41", "Potato|translation|es|2|1", "AI quality check, November|lqa_by_ai|de|410|64", "Push notifications|automatic_translation|ja|58|12", "Help center: billing|translation|de,fr|980|77", ...Array.from({ length: 16 }, (_, i) => "Weekly strings " + (i + 1) + "|translation|es|90|15")].map((x, n) => {
    const [title, type, isos, words, keys] = x.split("|"), id = 480000 + n;
    metrics[id] = n === 3 ? { task_id: id, status: "not_scored", metrics: null, languages: [] } : { task_id: id, status: n === 5 ? "partially_scored" : "completed", has_scoring_failures: n === 5, languages: [], metrics: { keys_edited: Math.ceil(keys * (0.1 + n % 9 * 0.09)), keys_retranslated: Math.round(keys * 0.06), keys_new_content: n % 3 ? 0 : Math.round(keys * 0.1), keys_unchanged: Math.round(keys * (0.84 - n % 9 * 0.09)), ter: 0.08 + n % 9 * 0.05, chrf: 94 - n % 9 * 5 } };
    return T(id, title, type, isos.split(","), Number(words), { keys_count: Number(keys), description: n ? "" : "Copy for the autumn landing pages", due_date_timestamp: 1794500000 - n * 1000000, created_at_timestamp: 1793000000 - n * 1000000, completed_at_timestamp: 1794400000 - n * 1000000 });
  });
  root.TDFixtures = { tasks, history, metrics, keys };
  if (typeof module !== "undefined") module.exports = root.TDFixtures;
})(globalThis);
