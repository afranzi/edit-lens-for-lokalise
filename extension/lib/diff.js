/* Word-level diff tuned for translations. No dependencies. */
(function (root) {
  // Placeholders and tags stay whole, so "{name}" is never split into three edits.
  const ATOM = /\[%[^\]]*%\]|\{\{[^{}]*\}\}|\{[^{}\s]*\}|%(?:\d+\$)?[\d.]*[a-zA-Z@]|<\/?[a-zA-Z][^<>]*>|\s+|[\p{L}\p{N}\p{M}_]+(?:['’][\p{L}\p{M}]+)*|[^\s]/gu;
  const NO_SPACES = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
  let seg;

  function tokenize(s) {
    const out = [];
    for (const t of String(s || "").match(ATOM) || []) {
      if (t.length > 1 && NO_SPACES.test(t) && typeof Intl !== "undefined" && Intl.Segmenter) {
        seg = seg || new Intl.Segmenter(undefined, { granularity: "word" });
        for (const x of seg.segment(t)) out.push(x.segment);
      } else out.push(t);
    }
    return out;
  }

  /** Returns [{type: "same"|"del"|"ins", text}]. Joining same+del gives a; same+ins gives b. */
  function diffWords(a, b) {
    const A = tokenize(a), B = tokenize(b);
    let s = 0, ea = A.length, eb = B.length;
    while (s < ea && s < eb && A[s] === B[s]) s++;
    while (ea > s && eb > s && A[ea - 1] === B[eb - 1]) { ea--; eb--; }
    const n = ea - s, m = eb - s, ops = [];
    for (let i = 0; i < s; i++) ops.push(["same", A[i]]);
    if (n * m > 4e6) { // very long texts: one replaced block beats freezing the tab
      ops.push(["del", A.slice(s, ea).join("")], ["ins", B.slice(s, eb).join("")]);
    } else {
      const w = m + 1, dp = new Uint32Array((n + 1) * w);
      for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
        dp[i * w + j] = A[s + i] === B[s + j] ? dp[(i + 1) * w + j + 1] + 1 : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
      let i = 0, j = 0;
      while (i < n && j < m) {
        if (A[s + i] === B[s + j]) { ops.push(["same", A[s + i]]); i++; j++; }
        else if (dp[(i + 1) * w + j] >= dp[i * w + j + 1]) ops.push(["del", A[s + i++]]);
        else ops.push(["ins", B[s + j++]]);
      }
      while (i < n) ops.push(["del", A[s + i++]]);
      while (j < m) ops.push(["ins", B[s + j++]]);
    }
    for (let i = ea; i < A.length; i++) ops.push(["same", A[i]]);
    return group(ops);
  }

  // Merge neighbours, and absorb lone spaces between two edits so highlights read as phrases.
  function group(ops) {
    const out = [];
    let del = "", ins = "";
    const flush = () => {
      if (del) out.push({ type: "del", text: del });
      if (ins) out.push({ type: "ins", text: ins });
      del = ins = "";
    };
    ops.forEach(([type, text], i) => {
      if (type === "del") del += text;
      else if (type === "ins") ins += text;
      else if (/^\s+$/.test(text) && del && ins && ops[i + 1] && ops[i + 1][0] !== "same") { del += text; ins += text; }
      else {
        flush();
        const last = out[out.length - 1];
        if (last && last.type === "same") last.text += text; else out.push({ type: "same", text });
      }
    });
    flush();
    return out;
  }

  root.TDDiff = { tokenize, diffWords };
  if (typeof module !== "undefined") module.exports = root.TDDiff;
})(globalThis);
