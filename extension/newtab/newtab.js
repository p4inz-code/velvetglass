const SEARCH_URLS = {
  google: "https://www.google.com/search?q=",
  youtube: "https://www.youtube.com/results?search_query=",
  twitch: "https://www.twitch.tv/search?term=",
  duckduckgo: "https://duckduckgo.com/?q="
};

const FONT_MAP = {
  system: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif',
  grotesk: '"Inter", "Segoe UI", system-ui, sans-serif',
  mono: '"JetBrains Mono", "Cascadia Code", Consolas, monospace'
};

let state = null;
let timerTick = null;

// Procedural Web Audio Ambient Engine (zero external files)
const ambientAudio = {
  ctx: null,
  rainGain: null,
  synthGain: null,

  ensureCtx() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    // Soft Rain (filtered noise)
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 900;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;
    noise.connect(filter).connect(this.rainGain).connect(this.ctx.destination);
    noise.start();

    // Cosmic Synth Pad (warm detuned sine chord)
    this.synthGain = this.ctx.createGain();
    this.synthGain.gain.value = 0;
    this.synthGain.connect(this.ctx.destination);

    [110, 164.81, 220].forEach((freq) => {
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      osc.connect(this.synthGain);
      osc.start();
    });
  },

  setLevels(rainPct, synthPct) {
    if (rainPct === 0 && synthPct === 0 && !this.ctx) return;
    this.ensureCtx();
    if (this.ctx.state === "suspended") this.ctx.resume();
    this.rainGain.gain.setTargetAtTime((rainPct / 100) * 0.14, this.ctx.currentTime, 0.08);
    this.synthGain.gain.setTargetAtTime((synthPct / 100) * 0.05, this.ctx.currentTime, 0.08);
  }
};

const PRESETS = {
  cosmic: { hue: 272, blur: 22, opacity: 0.18, rim: 34, radius: 22, saturation: 185, glow: 40, wallpaperPreset: "cosmic" },
  cyber: { hue: 292, blur: 18, opacity: 0.22, rim: 48, radius: 18, saturation: 210, glow: 65, wallpaperPreset: "aurora" },
  oled: { hue: 266, blur: 26, opacity: 0.11, rim: 24, radius: 20, saturation: 160, glow: 22, wallpaperPreset: "oled" },
  lavender: { hue: 258, blur: 30, opacity: 0.25, rim: 44, radius: 26, saturation: 195, glow: 35, wallpaperPreset: "cosmic" }
};

function formatTimer(sec) {
  const h = String(Math.floor(sec / 3600)).padStart(2, "0");
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function updateClock() {
  const now = new Date();
  const use24 = Boolean(state?.newtab?.clock24h);
  const showSec = Boolean(state?.newtab?.showSeconds);
  const opts = { hour: "2-digit", minute: "2-digit", hour12: !use24 };
  if (showSec) opts.second = "2-digit";
  document.getElementById("clock").textContent = now.toLocaleTimeString([], opts);
  document.getElementById("date-line").textContent = now.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric"
  });
}

function applyGlassVars(glass, nt) {
  const root = document.documentElement.style;
  root.setProperty("--vg-hue", String(glass?.hue ?? 272));
  root.setProperty("--vg-blur", `${glass?.blur ?? 22}px`);
  root.setProperty("--vg-opacity", String(glass?.opacity ?? 0.18));
  root.setProperty("--vg-rim", String((glass?.rim ?? 34) / 100));
  root.setProperty("--vg-radius", `${glass?.radius ?? 22}px`);
  root.setProperty("--vg-sat", `${glass?.saturation ?? 185}%`);
  root.setProperty("--vg-glow", String(((glass?.glow ?? 40) / 100) * 0.45));
  root.setProperty("--vg-bg-dim", String((glass?.wallpaperDim ?? 45) / 100));
  root.setProperty("--vg-bg-blur", `${glass?.wallpaperBlur ?? 4}px`);
  root.setProperty("--vg-clock-size", `${nt?.clockSize ?? 76}px`);
  root.setProperty("--vg-font", FONT_MAP[glass?.font || "system"] || FONT_MAP.system);

  const bg = document.getElementById("bg-layer");
  const vid = document.getElementById("bg-video");
  bg.className = `bg-layer preset-${glass?.wallpaperPreset || "cosmic"}`;

  if (glass?.videoUrl && glass.videoUrl.trim()) {
    bg.classList.add("has-video");
    bg.style.backgroundImage = "";
    vid.classList.remove("hidden");
    if (vid.src !== glass.videoUrl.trim()) vid.src = glass.videoUrl.trim();
  } else {
    vid.classList.add("hidden");
    if (vid.src) vid.removeAttribute("src");
    if (glass?.wallpaperUrl && glass.wallpaperUrl.trim()) {
      bg.classList.add("has-wallpaper");
      bg.style.backgroundImage = `url("${glass.wallpaperUrl.trim()}")`;
    } else {
      bg.style.backgroundImage = "";
    }
  }

  syncCanvasFx(glass?.canvasPreset || "none", glass?.hue ?? 272);
}

// 60fps Interactive Canvas Backgrounds (Starfield / Glass Rain)
let canvasRaf = null;
let canvasMode = "none";
let canvasHue = 272;
let particles = [];

function syncCanvasFx(mode, hue) {
  canvasHue = hue;
  const canvas = document.getElementById("bg-canvas");
  if (mode === "none") {
    canvasMode = "none";
    canvas.classList.add("hidden");
    if (canvasRaf) {
      cancelAnimationFrame(canvasRaf);
      canvasRaf = null;
    }
    return;
  }

  canvas.classList.remove("hidden");
  if (canvasMode === mode && canvasRaf) return;
  canvasMode = mode;

  const ctx = canvas.getContext("2d");
  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener("resize", resize);

  particles = Array.from({ length: mode === "rain" ? 75 : 95 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: mode === "rain" ? 1.5 + Math.random() * 1.5 : 0.8 + Math.random() * 2,
    vy: mode === "rain" ? 3.5 + Math.random() * 4 : 0.15 + Math.random() * 0.45,
    vx: mode === "rain" ? -0.4 : (Math.random() - 0.5) * 0.25,
    a: 0.25 + Math.random() * 0.65
  }));

  const tick = () => {
    if (canvasMode === "none") return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.y > canvas.height) { p.y = -10; p.x = Math.random() * canvas.width; }
      if (p.x < 0) p.x = canvas.width;
      if (p.x > canvas.width) p.x = 0;

      ctx.fillStyle = `hsla(${canvasHue}, 90%, 78%, ${p.a})`;
      if (canvasMode === "rain") {
        ctx.fillRect(p.x, p.y, 1.5, 14);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    canvasRaf = requestAnimationFrame(tick);
  };
  if (canvasRaf) cancelAnimationFrame(canvasRaf);
  canvasRaf = requestAnimationFrame(tick);
}

function renderDock(shortcuts) {
  const grid = document.getElementById("dock-grid");
  grid.innerHTML = "";
  (shortcuts || []).forEach((item, idx) => {
    const a = document.createElement("a");
    a.className = "dock-item";
    a.href = item.url;
    const mono = (item.icon || item.name?.slice(0, 2) || "VG").toUpperCase();
    a.innerHTML = `
      <button class="dock-del" type="button" title="Remove">×</button>
      <span class="dock-monogram">${mono}</span>
      <span class="dock-label">${item.name}</span>
    `;
    a.querySelector(".dock-del").addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const next = (state.newtab.shortcuts || []).filter((_, i) => i !== idx);
      await patchStorage("newtab", { shortcuts: next });
    });
    grid.appendChild(a);
  });

  const addBtn = document.createElement("button");
  addBtn.type = "button";
  addBtn.className = "dock-item";
  addBtn.innerHTML = `<span class="dock-monogram">＋</span><span class="dock-label">Add</span>`;
  addBtn.addEventListener("click", () => {
    document.getElementById("shortcut-modal").classList.remove("hidden");
    document.getElementById("sc-name").focus();
  });
  grid.appendChild(addBtn);
}

function renderCustomCards(cards) {
  const grid = document.getElementById("widgets-grid");
  grid.querySelectorAll(".custom-card-el").forEach((el) => el.remove());

  (cards || []).forEach((c) => {
    const el = document.createElement("article");
    el.className = "vg-liquid-card widget-card custom-card-el";
    el.dataset.widget = c.id;
    el.draggable = true;

    let bodyHtml = "";
    if (c.type === "note") {
      bodyHtml = `<textarea class="notes-box cc-note-area" placeholder="Custom card notes...">${c.text || ""}</textarea>`;
    } else if (c.type === "counter") {
      const target = Math.max(1, Number(c.target) || 10);
      const val = Number(c.value) || 0;
      const pct = Math.min(100, Math.round((val / target) * 100));
      bodyHtml = `
        <div class="goal-track"><div class="goal-fill" style="width:${pct}%"></div></div>
        <div class="btn-row">
          <button class="glass-btn cc-dec" type="button">-1</button>
          <span class="badge">${val} / ${target}</span>
          <button class="glass-btn cc-inc" type="button">+1</button>
        </div>
      `;
    } else {
      bodyHtml = `<a class="glass-btn" style="text-align:center;text-decoration:none" href="${c.url || "https://google.com"}">Open ${c.title}</a>`;
    }

    el.innerHTML = `
      <div class="widget-head">
        <span>${c.title}</span>
        <div><span class="badge">Custom</span><button class="card-remove" type="button" title="Remove Card">×</button></div>
      </div>
      ${bodyHtml}
    `;

    el.querySelector(".card-remove").addEventListener("click", async () => {
      const nextCards = (state.newtab.customCards || []).filter((x) => x.id !== c.id);
      const nextOrder = (state.newtab.widgetOrder || []).filter((id) => id !== c.id);
      await patchStorage("newtab", { customCards: nextCards, widgetOrder: nextOrder });
    });

    if (c.type === "note") {
      const ta = el.querySelector(".cc-note-area");
      let t = null;
      ta.addEventListener("input", () => {
        clearTimeout(t);
        t = setTimeout(() => {
          const next = (state.newtab.customCards || []).map((x) => (x.id === c.id ? { ...x, text: ta.value } : x));
          patchStorage("newtab", { customCards: next });
        }, 250);
      });
    } else if (c.type === "counter") {
      el.querySelector(".cc-inc").addEventListener("click", () => {
        const next = (state.newtab.customCards || []).map((x) => (x.id === c.id ? { ...x, value: (x.value || 0) + 1 } : x));
        patchStorage("newtab", { customCards: next });
      });
      el.querySelector(".cc-dec").addEventListener("click", () => {
        const next = (state.newtab.customCards || []).map((x) => (x.id === c.id ? { ...x, value: Math.max(0, (x.value || 0) - 1) } : x));
        patchStorage("newtab", { customCards: next });
      });
    }

    wireCardDrag(el);
    grid.appendChild(el);
  });
}

function applyWidgetOrder(order) {
  const grid = document.getElementById("widgets-grid");
  (order || []).forEach((key) => {
    const card = grid.querySelector(`[data-widget="${key}"]`);
    if (card) grid.appendChild(card);
  });
}

function renderAll() {
  if (!state) return;
  const nt = state.newtab || {};
  const glass = state.glass || {};
  const mods = state.modules || {};
  const priv = state.privacy || {};
  applyGlassVars(glass, nt);
  updateClock();

  const greetEl = document.getElementById("greeting-line");
  if (nt.greeting && nt.greeting.trim()) {
    greetEl.textContent = nt.greeting.trim();
    greetEl.classList.remove("hidden");
  } else {
    greetEl.classList.add("hidden");
  }
  document.getElementById("search-input").placeholder = nt.searchPlaceholder || "Search or enter URL...";
  const zen = Boolean(nt.zenMode);

  // Zen mode & widget visibility
  document.getElementById("zen-btn").textContent = zen ? "Exit Zen" : "Zen";
  document.querySelector(".hero").classList.toggle("hidden", nt.showClock === false);
  document.getElementById("search-form").classList.toggle("hidden", nt.showSearch === false);
  document.getElementById("dock-section").classList.toggle("hidden", zen || nt.showDock === false);
  document.getElementById("widgets-grid").classList.toggle("hidden", zen);
  document.getElementById("card-timer").classList.toggle("hidden", nt.showTimer === false);
  document.getElementById("card-notes").classList.toggle("hidden", nt.showNotes === false);
  document.getElementById("card-goal").classList.toggle("hidden", nt.showGoal === false);
  document.getElementById("card-ambient").classList.toggle("hidden", nt.showAmbient === false);
  document.getElementById("card-shield").classList.toggle("hidden", nt.showShield === false);

  renderCustomCards(nt.customCards);
  applyWidgetOrder(nt.widgetOrder);
  renderDock(nt.shortcuts);

  // Pills
  const shieldPill = document.getElementById("shield-pill");
  shieldPill.classList.toggle("safe-on", Boolean(priv.streamSafeMode));
  shieldPill.textContent = priv.streamSafeMode ? "Stream-Safe: ON" : "Stream-Safe: OFF";

  const panicBtn = document.getElementById("nt-panic-btn");
  panicBtn.classList.toggle("panic-on", Boolean(state.panicMode));
  panicBtn.textContent = state.panicMode ? "Panic Active (Resume)" : "Panic Veil (Alt+Shift+P)";

  // Updater Pill & Controls
  const upd = state.updater || {};
  const updPill = document.getElementById("nt-update-pill");
  if (upd.releaseUrl && upd.latestVersion) {
    updPill.classList.remove("hidden");
    updPill.href = upd.releaseUrl;
    updPill.textContent = `Update v${upd.latestVersion}`;
  } else {
    updPill.classList.add("hidden");
  }
  document.getElementById("ctrl-updater-enabled").checked = Boolean(upd.enabled);
  const repoIn = document.getElementById("ctrl-updater-repo");
  if (document.activeElement !== repoIn) repoIn.value = upd.repo || "";
  document.getElementById("ctrl-updater-status").textContent = upd.status || "Disabled";

  document.getElementById("search-engine").value = nt.searchEngine || "google";

  // Timer
  const t = state.widgets?.timer || { elapsedSec: 0, running: false };
  document.getElementById("nt-timer-val").textContent = formatTimer(t.elapsedSec || 0);
  document.getElementById("nt-timer-toggle").textContent = t.running ? "Pause" : "Start";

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

  // Notes
  const notesEl = document.getElementById("nt-notes-input");
  if (document.activeElement !== notesEl) notesEl.value = state.widgets?.notes?.text || "";

  // Goal Bar
  const g = nt.goal || { title: "Stream Goal", current: 18, target: 50 };
  const pct = Math.min(100, Math.max(0, Math.round((g.current / Math.max(1, g.target)) * 100)));
  document.getElementById("goal-title-label").textContent = g.title || "Stream Goal";
  document.getElementById("goal-count-badge").textContent = `${g.current} / ${g.target}`;
  document.getElementById("goal-fill").style.width = `${pct}%`;
  const titleIn = document.getElementById("goal-title-in");
  if (document.activeElement !== titleIn) titleIn.value = g.title || "";
  const targetIn = document.getElementById("goal-target-in");
  if (document.activeElement !== targetIn) targetIn.value = g.target || 50;

  // Security toggles
  document.getElementById("nt-stream-safe").checked = Boolean(priv.streamSafeMode);
  document.getElementById("nt-privacy-blur").checked = Boolean(mods.privacyBlur);
  document.getElementById("nt-link-shield").checked = Boolean(mods.linkShield);
  document.getElementById("nt-global-reskin").checked = Boolean(glass.globalReskin);

  // Studio Drawer
  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.preset === (glass.presetName || "cosmic"));
  });

  document.getElementById("ctrl-hue").value = glass.hue ?? 272;
  document.getElementById("hue-val").textContent = `${glass.hue ?? 272}°`;
  document.getElementById("ctrl-blur").value = glass.blur ?? 22;
  document.getElementById("blur-val").textContent = `${glass.blur ?? 22}px`;
  const opPct = Math.round((glass.opacity ?? 0.18) * 100);
  document.getElementById("ctrl-opacity").value = opPct;
  document.getElementById("opacity-val").textContent = `${opPct}%`;
  document.getElementById("ctrl-rim").value = glass.rim ?? 34;
  document.getElementById("rim-val").textContent = `${glass.rim ?? 34}%`;
  document.getElementById("ctrl-radius").value = glass.radius ?? 22;
  document.getElementById("radius-val").textContent = `${glass.radius ?? 22}px`;
  document.getElementById("ctrl-sat").value = glass.saturation ?? 185;
  document.getElementById("sat-val").textContent = `${glass.saturation ?? 185}%`;
  document.getElementById("ctrl-glow").value = glass.glow ?? 40;
  document.getElementById("glow-val").textContent = `${glass.glow ?? 40}%`;
  document.getElementById("ctrl-dim").value = glass.wallpaperDim ?? 45;
  document.getElementById("dim-val").textContent = `${glass.wallpaperDim ?? 45}%`;
  document.getElementById("ctrl-wblur").value = glass.wallpaperBlur ?? 4;
  document.getElementById("wblur-val").textContent = `${glass.wallpaperBlur ?? 4}px`;
  document.getElementById("ctrl-csize").value = nt.clockSize ?? 76;
  document.getElementById("csize-val").textContent = `${nt.clockSize ?? 76}px`;

  const grIn = document.getElementById("ctrl-greeting");
  if (document.activeElement !== grIn) grIn.value = nt.greeting || "";
  const phIn = document.getElementById("ctrl-search-ph");
  if (document.activeElement !== phIn) phIn.value = nt.searchPlaceholder || "";
  const ptIn = document.getElementById("ctrl-panic-title");
  if (document.activeElement !== ptIn) ptIn.value = priv.panicTitle || "";

  document.getElementById("ctrl-font").value = glass.font || "system";
  document.getElementById("ctrl-preset").value = glass.wallpaperPreset || "cosmic";
  document.getElementById("ctrl-canvas").value = glass.canvasPreset || "none";
  document.getElementById("ctrl-wallpaper").value = glass.wallpaperUrl || "";
  document.getElementById("ctrl-video").value = glass.videoUrl || "";

  const fx = state.fx || {};
  document.getElementById("ctrl-clickfx").value = fx.clickFx || "ripple";
  document.getElementById("ctrl-cursorglow").checked = Boolean(fx.cursorGlow);
  document.getElementById("ctrl-soundfx").checked = Boolean(fx.soundFx);

  document.getElementById("ctrl-show-clock").checked = nt.showClock !== false;
  document.getElementById("ctrl-show-search").checked = nt.showSearch !== false;
  document.getElementById("ctrl-24h").checked = Boolean(nt.clock24h);
  document.getElementById("ctrl-seconds").checked = Boolean(nt.showSeconds);
  document.getElementById("ctrl-dock").checked = nt.showDock !== false;
  document.getElementById("ctrl-timer").checked = nt.showTimer !== false;
  document.getElementById("ctrl-notes").checked = nt.showNotes !== false;
  document.getElementById("ctrl-goal").checked = nt.showGoal !== false;
  document.getElementById("ctrl-ambient").checked = nt.showAmbient !== false;
  document.getElementById("ctrl-shield").checked = nt.showShield !== false;
}

async function patchStorage(section, patch) {
  const cur = await chrome.storage.local.get(section);
  await chrome.storage.local.set({ [section]: { ...(cur[section] || {}), ...patch } });
}

// Search & Topbar
document.getElementById("search-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const q = document.getElementById("search-input").value.trim();
  if (!q) return;
  const engine = document.getElementById("search-engine").value;
  await patchStorage("newtab", { searchEngine: engine });
  if (/^https?:\/\//i.test(q) || (/^[\w-]+\.[a-z]{2,}/i.test(q) && !q.includes(" "))) {
    location.href = /^https?:\/\//i.test(q) ? q : `https://${q}`;
  } else {
    location.href = `${SEARCH_URLS[engine] || SEARCH_URLS.google}${encodeURIComponent(q)}`;
  }
});

document.getElementById("nt-panic-btn").addEventListener("click", () => {
  chrome.storage.local.set({ panicMode: !state?.panicMode });
});

document.getElementById("zen-btn").addEventListener("click", () => {
  patchStorage("newtab", { zenMode: !state?.newtab?.zenMode });
});

// Shortcut Modal
document.getElementById("shortcut-modal").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("sc-name").value.trim();
  const url = document.getElementById("sc-url").value.trim();
  const icon = document.getElementById("sc-icon").value.trim() || "🔗";
  if (!name || !url) return;
  const next = [...(state?.newtab?.shortcuts || []), { name, url, icon }];
  await patchStorage("newtab", { shortcuts: next });
  e.target.reset();
  document.getElementById("sc-icon").value = "⚡";
  e.target.classList.add("hidden");
});

document.getElementById("sc-cancel").addEventListener("click", () => {
  document.getElementById("shortcut-modal").classList.add("hidden");
});

// Drag & Drop Widget Reordering
let draggedCard = null;
const widgetsGrid = document.getElementById("widgets-grid");
function wireCardDrag(card) {
  card.addEventListener("dragstart", () => {
    draggedCard = card;
    card.classList.add("dragging");
  });
  card.addEventListener("dragend", async () => {
    card.classList.remove("dragging");
    draggedCard = null;
    const order = Array.from(widgetsGrid.querySelectorAll(".widget-card")).map((c) => c.dataset.widget);
    await patchStorage("newtab", { widgetOrder: order });
  });
  card.addEventListener("dragover", (e) => {
    e.preventDefault();
    if (!draggedCard || draggedCard === card) return;
    const rect = card.getBoundingClientRect();
    const after = e.clientY > rect.top + rect.height / 2 || e.clientX > rect.left + rect.width / 2;
    widgetsGrid.insertBefore(draggedCard, after ? card.nextSibling : card);
  });
}
widgetsGrid.querySelectorAll(".widget-card").forEach(wireCardDrag);

// Add Custom Card Modal
document.getElementById("open-add-card").addEventListener("click", () => {
  document.getElementById("add-card-modal").classList.remove("hidden");
  document.getElementById("cc-title").focus();
});
document.getElementById("cc-cancel").addEventListener("click", () => {
  document.getElementById("add-card-modal").classList.add("hidden");
});
document.getElementById("add-card-modal").addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = document.getElementById("cc-title").value.trim();
  const type = document.getElementById("cc-type").value;
  const extra = document.getElementById("cc-extra").value.trim();
  if (!title) return;
  const id = `custom-${Date.now()}`;
  const card = { id, title, type };
  if (type === "counter") { card.target = Math.max(1, Number(extra) || 10); card.value = 0; }
  else if (type === "link") { card.url = extra || "https://google.com"; }
  else { card.text = ""; }

  const nextCards = [...(state?.newtab?.customCards || []), card];
  const nextOrder = [...(state?.newtab?.widgetOrder || []), id];
  await patchStorage("newtab", { customCards: nextCards, widgetOrder: nextOrder });
  e.target.reset();
  e.target.classList.add("hidden");
});

// Timer & Notes
document.getElementById("nt-timer-toggle").addEventListener("click", async () => {
  const { widgets } = await chrome.storage.local.get("widgets");
  widgets.timer.running = !widgets.timer.running;
  await chrome.storage.local.set({ widgets });
});

document.getElementById("nt-timer-reset").addEventListener("click", async () => {
  const { widgets } = await chrome.storage.local.get("widgets");
  widgets.timer.running = false;
  widgets.timer.elapsedSec = 0;
  await chrome.storage.local.set({ widgets });
});

let notesSaveTimer = null;
document.getElementById("nt-notes-input").addEventListener("input", (e) => {
  clearTimeout(notesSaveTimer);
  notesSaveTimer = setTimeout(async () => {
    const { widgets } = await chrome.storage.local.get("widgets");
    widgets.notes.text = e.target.value;
    await chrome.storage.local.set({ widgets });
  }, 250);
});

// Goal Bar
document.getElementById("goal-inc").addEventListener("click", () => {
  const g = state?.newtab?.goal || { title: "Stream Goal", current: 0, target: 50 };
  patchStorage("newtab", { goal: { ...g, current: g.current + 1 } });
});
document.getElementById("goal-dec").addEventListener("click", () => {
  const g = state?.newtab?.goal || { title: "Stream Goal", current: 0, target: 50 };
  patchStorage("newtab", { goal: { ...g, current: Math.max(0, g.current - 1) } });
});
document.getElementById("goal-title-in").addEventListener("change", (e) => {
  const g = state?.newtab?.goal || { title: "Stream Goal", current: 0, target: 50 };
  patchStorage("newtab", { goal: { ...g, title: e.target.value || "Stream Goal" } });
});
document.getElementById("goal-target-in").addEventListener("change", (e) => {
  const g = state?.newtab?.goal || { title: "Stream Goal", current: 0, target: 50 };
  patchStorage("newtab", { goal: { ...g, target: Math.max(1, Number(e.target.value) || 1) } });
});

// Ambient Audio Sliders
function syncAmbient() {
  const rain = Number(document.getElementById("amb-rain").value);
  const synth = Number(document.getElementById("amb-synth").value);
  document.getElementById("rain-val").textContent = `${rain}%`;
  document.getElementById("synth-val").textContent = `${synth}%`;
  document.getElementById("ambient-status").textContent = rain + synth > 0 ? "Playing" : "Muted";
  ambientAudio.setLevels(rain, synth);
}
document.getElementById("amb-rain").addEventListener("input", syncAmbient);
document.getElementById("amb-synth").addEventListener("input", syncAmbient);

// Security Card Toggles
document.getElementById("nt-stream-safe").addEventListener("change", (e) => patchStorage("privacy", { streamSafeMode: e.target.checked }));
document.getElementById("nt-privacy-blur").addEventListener("change", (e) => patchStorage("modules", { privacyBlur: e.target.checked }));
document.getElementById("nt-link-shield").addEventListener("change", (e) => patchStorage("modules", { linkShield: e.target.checked }));
document.getElementById("nt-global-reskin").addEventListener("change", (e) => patchStorage("glass", { globalReskin: e.target.checked }));

// Studio Drawer Controls
const drawer = document.getElementById("customizer-drawer");
document.getElementById("open-customizer").addEventListener("click", () => drawer.classList.add("open"));
document.getElementById("close-customizer").addEventListener("click", () => drawer.classList.remove("open"));

document.querySelectorAll("[data-preset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const p = PRESETS[btn.dataset.preset];
    if (p) patchStorage("glass", { ...p, presetName: btn.dataset.preset });
  });
});

document.getElementById("ctrl-hue").addEventListener("input", (e) => patchStorage("glass", { hue: Number(e.target.value) }));
document.getElementById("ctrl-blur").addEventListener("input", (e) => patchStorage("glass", { blur: Number(e.target.value) }));
document.getElementById("ctrl-opacity").addEventListener("input", (e) => patchStorage("glass", { opacity: Number(e.target.value) / 100 }));
document.getElementById("ctrl-rim").addEventListener("input", (e) => patchStorage("glass", { rim: Number(e.target.value) }));
document.getElementById("ctrl-radius").addEventListener("input", (e) => patchStorage("glass", { radius: Number(e.target.value) }));
document.getElementById("ctrl-sat").addEventListener("input", (e) => patchStorage("glass", { saturation: Number(e.target.value) }));
document.getElementById("ctrl-glow").addEventListener("input", (e) => patchStorage("glass", { glow: Number(e.target.value) }));
document.getElementById("ctrl-dim").addEventListener("input", (e) => patchStorage("glass", { wallpaperDim: Number(e.target.value) }));
document.getElementById("ctrl-wblur").addEventListener("input", (e) => patchStorage("glass", { wallpaperBlur: Number(e.target.value) }));
document.getElementById("ctrl-csize").addEventListener("input", (e) => patchStorage("newtab", { clockSize: Number(e.target.value) }));
document.getElementById("ctrl-greeting").addEventListener("change", (e) => patchStorage("newtab", { greeting: e.target.value }));
document.getElementById("ctrl-search-ph").addEventListener("change", (e) => patchStorage("newtab", { searchPlaceholder: e.target.value }));
document.getElementById("ctrl-panic-title").addEventListener("change", (e) => patchStorage("privacy", { panicTitle: e.target.value }));
document.getElementById("ctrl-font").addEventListener("change", (e) => patchStorage("glass", { font: e.target.value }));
document.getElementById("ctrl-preset").addEventListener("change", (e) => patchStorage("glass", { wallpaperPreset: e.target.value }));
document.getElementById("ctrl-canvas").addEventListener("change", (e) => patchStorage("glass", { canvasPreset: e.target.value }));
document.getElementById("ctrl-wallpaper").addEventListener("change", (e) => patchStorage("glass", { wallpaperUrl: e.target.value }));
document.getElementById("ctrl-video").addEventListener("change", (e) => patchStorage("glass", { videoUrl: e.target.value }));

document.getElementById("ctrl-clickfx").addEventListener("change", (e) => patchStorage("fx", { clickFx: e.target.value }));
document.getElementById("ctrl-cursorglow").addEventListener("change", (e) => patchStorage("fx", { cursorGlow: e.target.checked }));
document.getElementById("ctrl-soundfx").addEventListener("change", (e) => patchStorage("fx", { soundFx: e.target.checked }));

document.getElementById("ctrl-show-clock").addEventListener("change", (e) => patchStorage("newtab", { showClock: e.target.checked }));
document.getElementById("ctrl-show-search").addEventListener("change", (e) => patchStorage("newtab", { showSearch: e.target.checked }));
document.getElementById("ctrl-24h").addEventListener("change", (e) => patchStorage("newtab", { clock24h: e.target.checked }));
document.getElementById("ctrl-seconds").addEventListener("change", (e) => patchStorage("newtab", { showSeconds: e.target.checked }));
document.getElementById("ctrl-dock").addEventListener("change", (e) => patchStorage("newtab", { showDock: e.target.checked }));
document.getElementById("ctrl-timer").addEventListener("change", (e) => patchStorage("newtab", { showTimer: e.target.checked }));
document.getElementById("ctrl-notes").addEventListener("change", (e) => patchStorage("newtab", { showNotes: e.target.checked }));
document.getElementById("ctrl-goal").addEventListener("change", (e) => patchStorage("newtab", { showGoal: e.target.checked }));
document.getElementById("ctrl-ambient").addEventListener("change", (e) => patchStorage("newtab", { showAmbient: e.target.checked }));
document.getElementById("ctrl-shield").addEventListener("change", (e) => patchStorage("newtab", { showShield: e.target.checked }));

// Export / Import Profile JSON
document.getElementById("export-profile").addEventListener("click", async () => {
  const data = await chrome.storage.local.get(null);
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "velvetglass-profile.json";
  a.click();
});

const importFile = document.getElementById("import-profile-file");
document.getElementById("import-profile-btn").addEventListener("click", () => importFile.click());
importFile.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (parsed && typeof parsed === "object" && parsed.glass) {
      await chrome.storage.local.set(parsed);
    }
  } catch {
    alert("Invalid VelvetGlass profile JSON.");
  }
});

function hslToRgb(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(255 * f(0)), Math.round(255 * f(8)), Math.round(255 * f(4))];
}

document.getElementById("export-chrome-theme").addEventListener("click", () => {
  const hue = state?.glass?.hue ?? 272;
  const themeJson = {
    manifest_version: 3,
    name: `VelvetGlass Theme (${hue}deg)`,
    version: "1.0.0",
    theme: {
      colors: {
        frame: hslToRgb(hue, 44, 8),
        frame_inactive: hslToRgb(hue, 40, 6),
        toolbar: hslToRgb(hue, 44, 13),
        tab_text: [243, 236, 255],
        tab_background_text: [176, 158, 212],
        bookmark_text: [226, 214, 250],
        omnibox_background: hslToRgb(hue, 46, 9),
        omnibox_text: [245, 240, 255],
        ntp_background: hslToRgb(hue, 45, 6),
        ntp_text: [243, 236, 255],
        button_background: hslToRgb(hue, 88, 66)
      }
    }
  };
  const blob = new Blob([JSON.stringify(themeJson, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "manifest.json";
  a.click();
});

document.getElementById("reset-defaults").addEventListener("click", () => {
  if (confirm("Reset all VelvetGlass settings to defaults?")) {
    chrome.runtime.sendMessage({ type: "RESET_DEFAULTS" });
  }
});

// Opt-In Auto-Updater Controls
document.getElementById("ctrl-updater-enabled").addEventListener("change", async (e) => {
  if (e.target.checked) {
    const granted = await chrome.permissions.request({ origins: ["https://api.github.com/*"] });
    if (!granted) {
      e.target.checked = false;
      return;
    }
    await patchStorage("updater", { enabled: true, status: "Enabled (ready)" });
  } else {
    await patchStorage("updater", { enabled: false, status: "Disabled" });
  }
});

document.getElementById("ctrl-updater-repo").addEventListener("change", (e) => {
  patchStorage("updater", { repo: e.target.value.trim() });
});

document.getElementById("ctrl-check-updates").addEventListener("click", async () => {
  const repo = document.getElementById("ctrl-updater-repo").value.trim();
  if (!repo) {
    document.getElementById("ctrl-updater-status").textContent = "Enter owner/repo first";
    return;
  }
  const granted = await chrome.permissions.request({ origins: ["https://api.github.com/*"] });
  if (!granted) return;
  await patchStorage("updater", { enabled: true, repo, status: "Checking..." });
  chrome.runtime.sendMessage({ type: "CHECK_UPDATES" });
});

(async () => {
  state = await chrome.storage.local.get(null);
  renderAll();
  setInterval(updateClock, 1000);

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    for (const [k, { newValue }] of Object.entries(changes)) {
      state[k] = newValue;
    }
    renderAll();
  });
})();
