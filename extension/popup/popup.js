const panicBtn = document.getElementById("panic-btn");
const popThemeBtn = document.getElementById("pop-theme-btn");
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
let currentAppearance = "dark";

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
  currentAppearance = glass?.appearance === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", currentAppearance);
  popThemeBtn.textContent = currentAppearance === "light" ? "Dark" : "Light";

  const root = document.documentElement.style;
  root.setProperty("--vg-hue", String(glass?.hue ?? 220));
  root.setProperty("--vg-blur", `${glass?.blur ?? 20}px`);
  root.setProperty("--vg-opacity", String(glass?.opacity ?? 0.72));
  root.setProperty("--vg-rim", String((glass?.rim ?? 14) / 100));
  root.setProperty("--vg-radius", `${glass?.radius ?? 16}px`);
  root.setProperty("--vg-tint", `${glass?.tint ?? 10}%`);
  VGPresets.applyAttrs(glass);
}

async function loadState() {
  VGControls.initAll(document);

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
  panicBtn.textContent = state.panicMode ? "Panic: ON" : "Panic: OFF";

  VGControls.setSwitch(globalReskinEl, glass.globalReskin);
  VGControls.setSwitch(hideClutterEl, glass.hideClutter);

  const excluded = Array.isArray(glass.excludedHosts) ? glass.excludedHosts : [];
  const cssKey = activeHost || "*";
  cssHostTag.textContent = cssKey;
  siteCssInput.value = glass.perSiteCss?.[cssKey] || "";

  if (activeHost) {
    siteHostLabel.textContent = activeHost;
    siteEnabledEl.disabled = false;
    VGControls.setSwitch(siteEnabledEl, !excluded.includes(activeHost));
  } else {
    siteHostLabel.textContent = "Internal / New Tab";
    siteEnabledEl.disabled = true;
    VGControls.setSwitch(siteEnabledEl, true);
  }

  const opPct = Math.round((glass.opacity ?? 0.72) * 100);
  VGControls.setSlider(document.getElementById("p-blur"), glass.blur ?? 20);
  document.getElementById("p-blur-val").textContent = `${glass.blur ?? 20}px`;
  VGControls.setSlider(document.getElementById("p-opacity"), opPct);
  document.getElementById("p-opacity-val").textContent = `${opPct}%`;
  VGControls.setSlider(document.getElementById("p-hue"), glass.hue ?? 220);
  document.getElementById("p-hue-val").textContent = `${glass.hue ?? 220}°`;

  document.querySelectorAll("[data-mod]").forEach((el) => {
    VGControls.setSwitch(el, state.modules?.[el.dataset.mod]);
  });

  const curPages = Array.isArray(state.fx?.cursorPages) ? state.fx.cursorPages : [];
  const curSiteBtn = document.getElementById("cursor-site-toggle");
  if (activeHost) {
    document.getElementById("cursor-site-label").textContent = activeHost;
    curSiteBtn.disabled = false;
    VGControls.setSwitch(curSiteBtn, curPages.includes(activeHost));
  } else {
    document.getElementById("cursor-site-label").textContent = "Internal / New Tab";
    curSiteBtn.disabled = true;
    VGControls.setSwitch(curSiteBtn, false);
  }

  document.querySelectorAll("[data-skin]").forEach((el) => {
    VGControls.setSwitch(el, glass.siteSkins?.[el.dataset.skin]);
  });

  document.querySelectorAll("[data-yt]").forEach((el) => {
    VGControls.setSwitch(el, glass.youtube?.[el.dataset.yt]);
  });

  document.querySelectorAll("[data-priv]").forEach((el) => {
    if (el.dataset.priv === "blurIpsTokens") {
      VGControls.setSwitch(el, priv.blurIps && priv.blurTokens);
    } else {
      VGControls.setSwitch(el, priv[el.dataset.priv]);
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

popThemeBtn.addEventListener("click", () => {
  patchGlass({ appearance: currentAppearance === "light" ? "dark" : "light" });
});

panicBtn.addEventListener("click", async () => {
  const { panicMode } = await chrome.storage.local.get("panicMode");
  const next = !panicMode;
  await chrome.storage.local.set({ panicMode: next });
  panicBtn.classList.toggle("active", next);
  panicBtn.textContent = next ? "Panic: ON" : "Panic: OFF";
  flash(next ? "Panic ON" : "Panic OFF");
});

globalReskinEl.addEventListener("vg:change", (e) => { patchGlass({ globalReskin: e.detail.checked }); flash("Updated"); });
hideClutterEl.addEventListener("vg:change", (e) => { patchGlass({ hideClutter: e.detail.checked }); flash("Updated"); });

siteEnabledEl.addEventListener("vg:change", async (e) => {
  if (!activeHost) return;
  const { glass } = await chrome.storage.local.get("glass");
  const set = new Set(glass?.excludedHosts || []);
  if (e.detail.checked) set.delete(activeHost);
  else set.add(activeHost);
  await patchGlass({ excludedHosts: Array.from(set) });
  flash(e.detail.checked ? "Site themed" : "Site excluded");
});

document.getElementById("save-site-css").addEventListener("click", async () => {
  const { glass } = await chrome.storage.local.get("glass");
  const key = activeHost || "*";
  await patchGlass({ perSiteCss: { ...(glass?.perSiteCss || {}), [key]: siteCssInput.value } });
  flash("CSS saved");
});

const bindPopSlider = (id, labelId, key, unit, scale = 1) => {
  const el = document.getElementById(id);
  const update = (val) => {
    document.getElementById(labelId).textContent = `${val}${unit}`;
    patchGlass({ [key]: val / scale });
  };
  el.addEventListener("vg:input", (e) => update(e.detail.value));
  el.addEventListener("vg:change", (e) => update(e.detail.value));
};
bindPopSlider("p-blur", "p-blur-val", "blur", "px");
bindPopSlider("p-opacity", "p-opacity-val", "opacity", "%", 100);
bindPopSlider("p-hue", "p-hue-val", "hue", "°");

document.querySelectorAll("[data-mod]").forEach((el) => {
  el.addEventListener("vg:change", async (e) => {
    const { modules } = await chrome.storage.local.get("modules");
    modules[el.dataset.mod] = e.detail.checked;
    await chrome.storage.local.set({ modules });
    flash("Saved");
  });
});

document.getElementById("cursor-site-toggle").addEventListener("vg:change", async (e) => {
  if (!activeHost) return;
  const { fx } = await chrome.storage.local.get("fx");
  const set = new Set(fx?.cursorPages || []);
  if (e.detail.checked) set.add(activeHost);
  else set.delete(activeHost);
  await chrome.storage.local.set({ fx: { ...(fx || {}), cursorPages: Array.from(set) } });
  flash(e.detail.checked ? "Cursor enabled here" : "Cursor removed");
});

document.querySelectorAll("[data-skin]").forEach((el) => {
  el.addEventListener("vg:change", async (e) => {
    const { glass } = await chrome.storage.local.get("glass");
    await patchGlass({ siteSkins: { ...(glass?.siteSkins || {}), [el.dataset.skin]: e.detail.checked } });
    flash("Skin updated");
  });
});

document.querySelectorAll("[data-yt]").forEach((el) => {
  el.addEventListener("vg:change", async (e) => {
    const { glass } = await chrome.storage.local.get("glass");
    await patchGlass({ youtube: { ...(glass?.youtube || {}), [el.dataset.yt]: e.detail.checked } });
    flash("YouTube updated");
  });
});

document.querySelectorAll("[data-priv]").forEach((el) => {
  el.addEventListener("vg:change", async (e) => {
    const { privacy } = await chrome.storage.local.get("privacy");
    if (el.dataset.priv === "blurIpsTokens") {
      privacy.blurIps = e.detail.checked;
      privacy.blurTokens = e.detail.checked;
    } else {
      privacy[el.dataset.priv] = e.detail.checked;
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

document.getElementById("open-newtab").addEventListener("click", () => chrome.tabs.create({ url: "chrome://newtab" }));

loadState();
