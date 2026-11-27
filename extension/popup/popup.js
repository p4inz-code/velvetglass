const panicBtn = document.getElementById("panic-btn");
const statusMsg = document.getElementById("status-msg");
const globalReskinEl = document.getElementById("global-reskin");
const siteEnabledEl = document.getElementById("site-enabled");
const siteHostLabel = document.getElementById("site-host-label");
const hideClutterEl = document.getElementById("hide-clutter");
const siteCssInput = document.getElementById("site-css-input");
const cssHostTag = document.getElementById("css-host-tag");
const customKeywordsEl = document.getElementById("custom-keywords");
const autoPanicDomainsEl = document.getElementById("autopanic-domains");

let activeHost = null;

function flash(text) {
  statusMsg.textContent = text;
  setTimeout(() => (statusMsg.textContent = "Ready"), 1100);
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add("active");
  });
});

function applyPopupTokens(glass) {
  const root = document.documentElement.style;
  root.setProperty("--vg-hue", String(glass?.hue ?? 272));
  root.setProperty("--vg-blur", `${glass?.blur ?? 22}px`);
  root.setProperty("--vg-opacity", String(glass?.opacity ?? 0.18));
  root.setProperty("--vg-rim", String((glass?.rim ?? 34) / 100));
  root.setProperty("--vg-radius", `${glass?.radius ?? 22}px`);
  root.setProperty("--vg-sat", `${glass?.saturation ?? 185}%`);
  root.setProperty("--vg-glow", String(((glass?.glow ?? 40) / 100) * 0.45));
}

async function loadState() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    const u = new URL(tab?.url || "");
    if (u.protocol === "http:" || u.protocol === "https:") activeHost = u.hostname.toLowerCase();
  } catch {
    activeHost = null;
  }

  const state = await chrome.storage.local.get(null);
  const glass = state.glass || {};
  const priv = state.privacy || {};
  applyPopupTokens(glass);

  panicBtn.classList.toggle("active", Boolean(state.panicMode));
  panicBtn.textContent = state.panicMode ? "PANIC: ON" : "PANIC: OFF";

  globalReskinEl.checked = Boolean(glass.globalReskin);
  hideClutterEl.checked = Boolean(glass.hideClutter);

  const excluded = Array.isArray(glass.excludedHosts) ? glass.excludedHosts : [];
  const cssKey = activeHost || "*";
  cssHostTag.textContent = cssKey;
  siteCssInput.value = glass.perSiteCss?.[cssKey] || "";

  if (activeHost) {
    siteHostLabel.textContent = activeHost;
    siteEnabledEl.disabled = false;
    siteEnabledEl.checked = !excluded.includes(activeHost);
  } else {
    siteHostLabel.textContent = "Internal / New Tab";
    siteEnabledEl.disabled = true;
    siteEnabledEl.checked = true;
  }

  document.getElementById("p-hue").value = glass.hue ?? 272;
  document.getElementById("p-hue-val").textContent = `${glass.hue ?? 272}°`;
  document.getElementById("p-blur").value = glass.blur ?? 22;
  document.getElementById("p-blur-val").textContent = `${glass.blur ?? 22}px`;
  const opPct = Math.round((glass.opacity ?? 0.18) * 100);
  document.getElementById("p-opacity").value = opPct;
  document.getElementById("p-opacity-val").textContent = `${opPct}%`;

  document.querySelectorAll("[data-mod]").forEach((el) => {
    el.checked = Boolean(state.modules?.[el.dataset.mod]);
  });

  document.querySelectorAll("[data-skin]").forEach((el) => {
    el.checked = Boolean(glass.siteSkins?.[el.dataset.skin]);
  });

  document.querySelectorAll("[data-priv]").forEach((el) => {
    if (el.dataset.priv === "blurIpsTokens") {
      el.checked = Boolean(priv.blurIps && priv.blurTokens);
    } else {
      el.checked = Boolean(priv[el.dataset.priv]);
    }
  });

  customKeywordsEl.value = (priv.customKeywords || []).join(", ");
  autoPanicDomainsEl.value = (priv.autoPanicDomains || []).join(", ");
}

async function patchGlass(patch) {
  const { glass } = await chrome.storage.local.get("glass");
  const next = { ...(glass || {}), ...patch };
  await chrome.storage.local.set({ glass: next });
  applyPopupTokens(next);
}

panicBtn.addEventListener("click", async () => {
  const { panicMode } = await chrome.storage.local.get("panicMode");
  const next = !panicMode;
  await chrome.storage.local.set({ panicMode: next });
  panicBtn.classList.toggle("active", next);
  panicBtn.textContent = next ? "PANIC: ON" : "PANIC: OFF";
  flash(next ? "Panic ON" : "Panic OFF");
});

globalReskinEl.addEventListener("change", () => {
  patchGlass({ globalReskin: globalReskinEl.checked });
  flash("Updated");
});

hideClutterEl.addEventListener("change", () => {
  patchGlass({ hideClutter: hideClutterEl.checked });
  flash("Updated");
});

siteEnabledEl.addEventListener("change", async () => {
  if (!activeHost) return;
  const { glass } = await chrome.storage.local.get("glass");
  const set = new Set(glass?.excludedHosts || []);
  if (siteEnabledEl.checked) set.delete(activeHost);
  else set.add(activeHost);
  await patchGlass({ excludedHosts: Array.from(set) });
  flash(siteEnabledEl.checked ? "Site themed" : "Site excluded");
});

document.getElementById("save-site-css").addEventListener("click", async () => {
  const { glass } = await chrome.storage.local.get("glass");
  const key = activeHost || "*";
  const nextCss = { ...(glass?.perSiteCss || {}), [key]: siteCssInput.value };
  await patchGlass({ perSiteCss: nextCss });
  flash("CSS saved");
});

document.getElementById("p-hue").addEventListener("input", (e) => {
  document.getElementById("p-hue-val").textContent = `${e.target.value}°`;
  patchGlass({ hue: Number(e.target.value) });
});

document.getElementById("p-blur").addEventListener("input", (e) => {
  document.getElementById("p-blur-val").textContent = `${e.target.value}px`;
  patchGlass({ blur: Number(e.target.value) });
});

document.getElementById("p-opacity").addEventListener("input", (e) => {
  document.getElementById("p-opacity-val").textContent = `${e.target.value}%`;
  patchGlass({ opacity: Number(e.target.value) / 100 });
});

document.querySelectorAll("[data-mod]").forEach((el) => {
  el.addEventListener("change", async () => {
    const { modules } = await chrome.storage.local.get("modules");
    modules[el.dataset.mod] = el.checked;
    await chrome.storage.local.set({ modules });
    flash("Saved");
  });
});

document.querySelectorAll("[data-skin]").forEach((el) => {
  el.addEventListener("change", async () => {
    const { glass } = await chrome.storage.local.get("glass");
    const siteSkins = { ...(glass?.siteSkins || {}), [el.dataset.skin]: el.checked };
    await patchGlass({ siteSkins });
    flash("Skin updated");
  });
});

document.querySelectorAll("[data-priv]").forEach((el) => {
  el.addEventListener("change", async () => {
    const { privacy } = await chrome.storage.local.get("privacy");
    if (el.dataset.priv === "blurIpsTokens") {
      privacy.blurIps = el.checked;
      privacy.blurTokens = el.checked;
    } else {
      privacy[el.dataset.priv] = el.checked;
    }
    await chrome.storage.local.set({ privacy });
    flash("Saved");
  });
});

customKeywordsEl.addEventListener("change", async () => {
  const { privacy } = await chrome.storage.local.get("privacy");
  privacy.customKeywords = customKeywordsEl.value.split(",").map((s) => s.trim()).filter(Boolean);
  await chrome.storage.local.set({ privacy });
  flash("Keywords saved");
});

autoPanicDomainsEl.addEventListener("change", async () => {
  const { privacy } = await chrome.storage.local.get("privacy");
  privacy.autoPanicDomains = autoPanicDomainsEl.value.split(",").map((s) => s.trim()).filter(Boolean);
  await chrome.storage.local.set({ privacy });
  flash("Domains saved");
});

document.getElementById("open-newtab").addEventListener("click", () => {
  chrome.tabs.create({ url: "chrome://newtab" });
});

loadState();
