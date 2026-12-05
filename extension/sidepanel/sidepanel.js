let timerTick = null;

function formatTimer(sec) {
  const h = String(Math.floor(sec / 3600)).padStart(2, "0");
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function applyTokens(glass) {
  document.documentElement.setAttribute("data-theme", glass?.appearance === "light" ? "light" : "dark");
  const root = document.documentElement.style;
  root.setProperty("--vg-hue", String(glass?.hue ?? 220));
  root.setProperty("--vg-blur", `${glass?.blur ?? 20}px`);
  root.setProperty("--vg-opacity", String(glass?.opacity ?? 0.72));
  root.setProperty("--vg-rim", String((glass?.rim ?? 14) / 100));
  root.setProperty("--vg-radius", `${glass?.radius ?? 16}px`);
  root.setProperty("--vg-tint", `${glass?.tint ?? 10}%`);
  VGPresets.applyAttrs(glass);
}

async function renderTabs() {
  const res = await chrome.runtime.sendMessage({ type: "GET_TABS" }).catch(() => ({ tabs: [] }));
  const list = document.getElementById("sp-tabs-list");
  list.innerHTML = "";
  (res?.tabs || []).forEach((t) => {
    const row = document.createElement("div");
    row.className = `sp-tab-row ${t.active ? "active" : ""}`;
    row.innerHTML = `<button class="sp-tab-btn" type="button">${t.title || t.url || "Untitled"}</button><button class="sp-tab-close" type="button" title="Close">×</button>`;
    row.querySelector(".sp-tab-btn").addEventListener("click", () => chrome.runtime.sendMessage({ type: "SWITCH_TAB", tabId: t.id, windowId: t.windowId }));
    row.querySelector(".sp-tab-close").addEventListener("click", async () => { await chrome.runtime.sendMessage({ type: "CLOSE_TAB", tabId: t.id }); renderTabs(); });
    list.appendChild(row);
  });
}

function renderSessions(sessions) {
  const list = document.getElementById("sp-sessions-list");
  if (!list) return;
  list.innerHTML = "";
  if (!Array.isArray(sessions) || !sessions.length) {
    list.innerHTML = `<div style="font-size:11.5px;color:var(--vg-muted);">No saved tab sessions yet.</div>`;
    return;
  }
  sessions.forEach((sess, idx) => {
    const row = document.createElement("div");
    row.className = "sp-tab-row";
    row.innerHTML = `<button class="sp-tab-btn" type="button" title="Restore ${sess.urls.length} tabs">${sess.name} (${sess.urls.length})</button><button class="sp-tab-close" type="button" title="Delete session">×</button>`;
    row.querySelector(".sp-tab-btn").addEventListener("click", () => {
      sess.urls.forEach((u) => chrome.tabs?.create?.({ url: u, active: false }));
    });
    row.querySelector(".sp-tab-close").addEventListener("click", async () => {
      const next = sessions.filter((_, i) => i !== idx);
      await chrome.storage.local.set({ sessions: next });
    });
    list.appendChild(row);
  });
}

function render(state) {
  applyTokens(state.glass);
  const panicBtn = document.getElementById("sp-panic");
  panicBtn.classList.toggle("active", Boolean(state.panicMode));
  panicBtn.textContent = state.panicMode ? "Panic: ON" : "Panic: OFF";

  const t = state.widgets?.timer || { elapsedSec: 0, running: false };
  document.getElementById("sp-timer-val").textContent = formatTimer(t.elapsedSec || 0);
  document.getElementById("sp-timer-toggle").textContent = t.running ? "Pause" : "Start";
  if (timerTick) clearInterval(timerTick);
  if (t.running) {
    timerTick = setInterval(async () => {
      const { widgets } = await chrome.storage.local.get("widgets");
      if (widgets?.timer?.running) { widgets.timer.elapsedSec = (widgets.timer.elapsedSec || 0) + 1; await chrome.storage.local.set({ widgets }); }
    }, 1000);
  }

  const notesEl = document.getElementById("sp-notes");
  if (document.activeElement !== notesEl) notesEl.value = state.widgets?.notes?.text || "";

  VGControls.setSwitch(document.getElementById("sp-safe"), state.privacy?.streamSafeMode);
  VGControls.setSwitch(document.getElementById("sp-blur"), state.modules?.privacyBlur);
  VGControls.setSwitch(document.getElementById("sp-reskin"), state.glass?.globalReskin);
  renderSessions(state.sessions);
}

VGControls.initAll(document);

document.getElementById("sp-panic").addEventListener("click", async () => {
  const { panicMode } = await chrome.storage.local.get("panicMode");
  await chrome.storage.local.set({ panicMode: !panicMode });
});
document.getElementById("sp-timer-toggle").addEventListener("click", async () => {
  const { widgets } = await chrome.storage.local.get("widgets");
  widgets.timer.running = !widgets.timer.running; await chrome.storage.local.set({ widgets });
});
document.getElementById("sp-timer-reset").addEventListener("click", async () => {
  const { widgets } = await chrome.storage.local.get("widgets");
  widgets.timer.running = false; widgets.timer.elapsedSec = 0; await chrome.storage.local.set({ widgets });
});

let saveTimer = null;
document.getElementById("sp-notes").addEventListener("input", (e) => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    const { widgets } = await chrome.storage.local.get("widgets");
    widgets.notes.text = e.target.value; await chrome.storage.local.set({ widgets });
  }, 250);
});

document.getElementById("sp-safe").addEventListener("vg:change", async (e) => {
  const { privacy } = await chrome.storage.local.get("privacy");
  await chrome.storage.local.set({ privacy: { ...privacy, streamSafeMode: e.detail.checked } });
});
document.getElementById("sp-blur").addEventListener("vg:change", async (e) => {
  const { modules } = await chrome.storage.local.get("modules");
  await chrome.storage.local.set({ modules: { ...modules, privacyBlur: e.detail.checked } });
});
document.getElementById("sp-reskin").addEventListener("vg:change", async (e) => {
  const { glass } = await chrome.storage.local.get("glass");
  await chrome.storage.local.set({ glass: { ...glass, globalReskin: e.detail.checked } });
});

document.getElementById("sp-save-session").addEventListener("click", async () => {
  const nameIn = document.getElementById("sp-session-name");
  const res = await chrome.runtime.sendMessage({ type: "GET_TABS" }).catch(() => ({ tabs: [] }));
  const urls = (res?.tabs || []).map((t) => t.url).filter((u) => /^https?:\/\//i.test(u));
  if (!urls.length) return;
  const name = (nameIn.value || "").trim() || `Session ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  const { sessions } = await chrome.storage.local.get("sessions");
  await chrome.storage.local.set({ sessions: [{ name, urls, savedAt: Date.now() }, ...(sessions || [])].slice(0, 12) });
  nameIn.value = "";
});

(async () => {
  const state = await chrome.storage.local.get(null);
  render(state);
  renderTabs();
  chrome.storage.onChanged.addListener(async (_c, area) => { if (area === "local") render(await chrome.storage.local.get(null)); });
  chrome.tabs.onUpdated.addListener(() => renderTabs());
  chrome.tabs.onRemoved.addListener(() => renderTabs());
  chrome.tabs.onActivated.addListener(() => renderTabs());
})();
