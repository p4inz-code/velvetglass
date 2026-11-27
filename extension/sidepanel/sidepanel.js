let timerTick = null;

function formatTimer(sec) {
  const h = String(Math.floor(sec / 3600)).padStart(2, "0");
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function applyTokens(glass) {
  const root = document.documentElement.style;
  root.setProperty("--vg-hue", String(glass?.hue ?? 272));
  root.setProperty("--vg-blur", `${glass?.blur ?? 22}px`);
  root.setProperty("--vg-opacity", String(glass?.opacity ?? 0.18));
  root.setProperty("--vg-rim", String((glass?.rim ?? 34) / 100));
  root.setProperty("--vg-radius", `${glass?.radius ?? 22}px`);
}

async function renderTabs() {
  const res = await chrome.runtime.sendMessage({ type: "GET_TABS" }).catch(() => ({ tabs: [] }));
  const list = document.getElementById("sp-tabs-list");
  list.innerHTML = "";
  (res?.tabs || []).forEach((t) => {
    const row = document.createElement("div");
    row.className = `sp-tab-row ${t.active ? "active" : ""}`;
    row.innerHTML = `
      <button class="sp-tab-btn" type="button">${t.title || t.url || "Untitled"}</button>
      <button class="sp-tab-close" type="button" title="Close">×</button>
    `;
    row.querySelector(".sp-tab-btn").addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "SWITCH_TAB", tabId: t.id, windowId: t.windowId });
    });
    row.querySelector(".sp-tab-close").addEventListener("click", async () => {
      await chrome.runtime.sendMessage({ type: "CLOSE_TAB", tabId: t.id });
      renderTabs();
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
      if (widgets?.timer?.running) {
        widgets.timer.elapsedSec = (widgets.timer.elapsedSec || 0) + 1;
        await chrome.storage.local.set({ widgets });
      }
    }, 1000);
  }

  const notesEl = document.getElementById("sp-notes");
  if (document.activeElement !== notesEl) {
    notesEl.value = state.widgets?.notes?.text || "";
  }

  document.getElementById("sp-safe").checked = Boolean(state.privacy?.streamSafeMode);
  document.getElementById("sp-blur").checked = Boolean(state.modules?.privacyBlur);
  document.getElementById("sp-reskin").checked = Boolean(state.glass?.globalReskin);
}

document.getElementById("sp-panic").addEventListener("click", async () => {
  const { panicMode } = await chrome.storage.local.get("panicMode");
  await chrome.storage.local.set({ panicMode: !panicMode });
});

document.getElementById("sp-timer-toggle").addEventListener("click", async () => {
  const { widgets } = await chrome.storage.local.get("widgets");
  widgets.timer.running = !widgets.timer.running;
  await chrome.storage.local.set({ widgets });
});

document.getElementById("sp-timer-reset").addEventListener("click", async () => {
  const { widgets } = await chrome.storage.local.get("widgets");
  widgets.timer.running = false;
  widgets.timer.elapsedSec = 0;
  await chrome.storage.local.set({ widgets });
});

let saveTimer = null;
document.getElementById("sp-notes").addEventListener("input", (e) => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    const { widgets } = await chrome.storage.local.get("widgets");
    widgets.notes.text = e.target.value;
    await chrome.storage.local.set({ widgets });
  }, 250);
});

document.getElementById("sp-safe").addEventListener("change", async (e) => {
  const { privacy } = await chrome.storage.local.get("privacy");
  await chrome.storage.local.set({ privacy: { ...privacy, streamSafeMode: e.target.checked } });
});

document.getElementById("sp-blur").addEventListener("change", async (e) => {
  const { modules } = await chrome.storage.local.get("modules");
  await chrome.storage.local.set({ modules: { ...modules, privacyBlur: e.target.checked } });
});

document.getElementById("sp-reskin").addEventListener("change", async (e) => {
  const { glass } = await chrome.storage.local.get("glass");
  await chrome.storage.local.set({ glass: { ...glass, globalReskin: e.target.checked } });
});

(async () => {
  const state = await chrome.storage.local.get(null);
  render(state);
  renderTabs();

  chrome.storage.onChanged.addListener(async (changes, area) => {
    if (area !== "local") return;
    const next = await chrome.storage.local.get(null);
    render(next);
  });

  chrome.tabs.onUpdated.addListener(() => renderTabs());
  chrome.tabs.onRemoved.addListener(() => renderTabs());
  chrome.tabs.onActivated.addListener(() => renderTabs());
})();
