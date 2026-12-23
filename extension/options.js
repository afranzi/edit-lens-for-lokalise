const $ = (id) => document.getElementById(id), store = chrome.storage.local;
$("version").textContent = "v" + chrome.runtime.getManifest().version;
const say = (text, cls) => { $("msg").textContent = text || ""; $("msg").className = cls || ""; };
const tell = (op, m) => chrome.runtime.sendMessage({ op, ...m });

const whoIs = (o) => { $("who").textContent = o ? "Connected as " + o.name + (o.email && o.email !== o.name ? " (" + o.email + ")" : "") : "Token saved"; };
async function render(editing) {
  const { token, owner } = await store.get(["token", "owner"]), has = !!token;
  whoIs(owner);
  // Tokens saved before 0.9 have no name yet.
  if (has && owner === undefined) tell("test").then(async (r) => { if (r.ok) { await store.set({ owner: r.data.owner }); whoIs(r.data.owner); } });
  const form = editing || !has;
  $("setup").hidden = !form; $("ready").hidden = form; $("confirm").hidden = true; $("cancel").hidden = !has;
  $("token").value = "";
  if (editing) $("token").focus();
}
$("setup").addEventListener("submit", async (e) => {
  e.preventDefault();
  const token = $("token").value.trim();
  if (!token) { $("token").focus(); return say("Paste a token first.", "bad"); }
  $("save").disabled = true; $("save").textContent = "Testing…"; say("");
  try {
    const r = await tell("test", { token });
    if (!r.ok) return say(r.message + " Nothing was changed.", "bad");
    await store.set({ token, owner: r.data.owner });
    await tell("settingsChanged"); await render();
    say("Connected. Open Lokalise tabs update by themselves.", "good");
  } catch (err) { say("Something went wrong: " + err.message, "bad"); }
  finally { $("save").disabled = false; $("save").textContent = "Test and save"; }
});
$("edit").addEventListener("click", () => { say(""); render(true); });
$("cancel").addEventListener("click", () => { say(""); render(); });
$("remove").addEventListener("click", () => { say(""); $("ready").hidden = true; $("confirm").hidden = false; $("keep").focus(); });
$("keep").addEventListener("click", async () => { await render(); $("remove").focus(); });
$("remove-yes").addEventListener("click", async () => {
  await store.remove(["token", "owner"]); await tell("settingsChanged"); await render();
  say("Token removed from this browser. It still works until you delete it in Lokalise.");
});

async function prefs() {
  const p = (await store.get("prefs")).prefs || {};
  document.querySelector("[name=layout][value=" + (p.split ? "split" : "inline") + "]").checked = true; $("source").checked = !!p.source; $("ter").checked = !!p.ter;
}
async function savePrefs() {
  await store.set({ prefs: { split: document.querySelector("[name=layout]:checked").value === "split", source: $("source").checked, ter: $("ter").checked } });
  await tell("settingsChanged");
  $("saved").textContent = "Saved. Open Lokalise tabs use it for the next task you open.";
  clearTimeout(savePrefs.t); savePrefs.t = setTimeout(() => ($("saved").textContent = ""), 2500);
}
document.querySelectorAll("[name=layout], #source, #ter").forEach((x) => x.addEventListener("change", savePrefs));
render(); prefs();
