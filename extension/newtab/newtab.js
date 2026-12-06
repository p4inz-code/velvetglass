const SEARCH_URLS = {
  google: "https://www.google.com/search?q=",
  youtube: "https://www.youtube.com/results?search_query=",
  twitch: "https://www.twitch.tv/search?term=",
  duckduckgo: "https://duckduckgo.com/?q=",
  github: "https://github.com/search?q=",
  perplexity: "https://www.perplexity.ai/search?q="
};

const FONT_MAP = {
  system: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  inter: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
  grotesk: '"Space Grotesk", "Segoe UI", system-ui, sans-serif',
  mono: '"JetBrains Mono", "Cascadia Code", Consolas, monospace',
  serif: 'Georgia, "Times New Roman", serif',
  script: '"Segoe Script", "Bradley Hand", "Brush Script MT", cursive',
  rounded: 'ui-rounded, "SF Pro Rounded", "Nunito", "Segoe UI Variable", system-ui, sans-serif',
  display: '"Arial Black", "Segoe UI Black", Impact, system-ui, sans-serif',
  retro: '"Courier New", Courier, monospace'
};

const TRACKING_MAP = { tight: "-0.02em", normal: "0em", wide: "0.03em" };
const DENSITY_MAP = {
  compact: { pad: "12px", gap: "12px" },
  standard: { pad: "18px", gap: "16px" },
  relaxed: { pad: "24px", gap: "22px" }
};


let state = null;
let timerTick = null;
let localVideoBlobUrl = null;
let localMusicBlobUrl = null;

// Procedural Web Audio Ambient Engine
const ambientAudio = {
  ctx: null, rainGain: null, synthGain: null,
  ensureCtx() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf; noise.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 900;
    this.rainGain = this.ctx.createGain(); this.rainGain.gain.value = 0;
    noise.connect(filter).connect(this.rainGain).connect(this.ctx.destination);
    noise.start();

    this.synthGain = this.ctx.createGain(); this.synthGain.gain.value = 0;
    this.synthGain.connect(this.ctx.destination);
    [110, 164.81, 220].forEach((freq) => {
      const osc = this.ctx.createOscillator();
      osc.type = "sine"; osc.frequency.value = freq;
      osc.connect(this.synthGain); osc.start();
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
    weekday: "long", month: "long", day: "numeric"
  });
}

let canvasRaf = null, canvasMode = "none", canvasHue = 220, particles = [], frameT = 0;
function syncCanvasFx(mode, hue) {
  canvasHue = hue;
  const canvas = document.getElementById("bg-canvas");
  if (mode === "none") {
    canvasMode = "none";
    canvas.classList.add("hidden");
    if (canvasRaf) { cancelAnimationFrame(canvasRaf); canvasRaf = null; }
    return;
  }
  canvas.classList.remove("hidden");
  if (canvasMode === mode && canvasRaf) return;
  canvasMode = mode;
  const ctx = canvas.getContext("2d");
  const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
  resize();
  window.addEventListener("resize", resize);
  particles = Array.from({ length: mode === "rain" ? 70 : 85 }, () => ({
    x: Math.random() * canvas.width, y: Math.random() * canvas.height,
    r: mode === "rain" ? 1.5 : 0.8 + Math.random() * 1.6,
    vy: mode === "rain" ? 3.5 + Math.random() * 3.5 : 0.12 + Math.random() * 0.35,
    vx: mode === "rain" ? -0.35 : (Math.random() - 0.5) * 0.2,
    a: 0.18 + Math.random() * 0.45
  }));
  const tick = () => {
    if (canvasMode === "none") return;
    frameT += 0.015;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (canvasMode === "grid") {
      const step = 44;
      for (let gx = 0; gx < canvas.width; gx += step) {
        for (let gy = 0; gy < canvas.height; gy += step) {
          const pulse = 0.08 + 0.08 * Math.sin(frameT + (gx + gy) * 0.008);
          ctx.fillStyle = `hsla(${canvasHue}, 40%, 70%, ${pulse})`;
          ctx.fillRect(gx, gy, 1.5, 1.5);
        }
      }
    } else if (canvasMode === "aurora") {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.strokeStyle = `hsla(${canvasHue + i * 18}, 60%, 65%, 0.14)`;
        ctx.lineWidth = 2;
        for (let x = 0; x <= canvas.width; x += 24) {
          const y = canvas.height * (0.35 + i * 0.14) + Math.sin(x * 0.004 + frameT + i) * 45;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else {
      for (const p of particles) {
        p.x += p.vx; p.y += p.vy;
        if (p.y > canvas.height) { p.y = -10; p.x = Math.random() * canvas.width; }
        if (p.x < 0) p.x = canvas.width; if (p.x > canvas.width) p.x = 0;
        ctx.fillStyle = `hsla(${canvasHue}, 45%, 72%, ${p.a})`;
        if (canvasMode === "rain") ctx.fillRect(p.x, p.y, 1.2, 12);
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
      }
    }
    canvasRaf = requestAnimationFrame(tick);
  };
  if (canvasRaf) cancelAnimationFrame(canvasRaf);
  canvasRaf = requestAnimationFrame(tick);
}

function applyGlassVars(glass, nt) {
  document.documentElement.setAttribute("data-theme", glass?.appearance === "light" ? "light" : "dark");
  document.documentElement.setAttribute("data-slider", glass?.sliderStyle || "minimal");
  document.documentElement.setAttribute("data-scrollbar", glass?.scrollbarStyle || "minimal");
  document.documentElement.setAttribute("data-anim", glass?.cardAnim || "fade");
  VGPresets.applyAttrs(glass);

  const root = document.documentElement.style;
  root.setProperty("--vg-hue", String(glass?.hue ?? 220));
  root.setProperty("--vg-tint", `${glass?.tint ?? 10}%`);
  root.setProperty("--vg-blur", `${glass?.blur ?? 20}px`);
  root.setProperty("--vg-opacity", String(glass?.opacity ?? 0.72));
  root.setProperty("--vg-rim", String((glass?.rim ?? 14) / 100));
  root.setProperty("--vg-radius", `${glass?.radius ?? 16}px`);
  root.setProperty("--vg-sat", `${glass?.saturation ?? 150}%`);
  root.setProperty("--vg-bg-dim", String((glass?.wallpaperDim ?? 50) / 100));
  root.setProperty("--vg-bg-blur", `${glass?.wallpaperBlur ?? 4}px`);
  root.setProperty("--vg-clock-size", `${nt?.clockSize ?? 72}px`);
  root.setProperty("--vg-font", FONT_MAP[glass?.font || "system"] || FONT_MAP.system);
  root.setProperty("--vg-weight", String(glass?.fontWeight || "500"));
  root.setProperty("--vg-tracking", TRACKING_MAP[glass?.letterSpacing || "normal"] || "0em");
  const dens = DENSITY_MAP[nt?.cardDensity || "standard"] || DENSITY_MAP.standard;
  root.setProperty("--vg-card-pad", dens.pad);
  root.setProperty("--vg-grid-gap", dens.gap);

  const bg = document.getElementById("bg-layer");
  const vid = document.getElementById("bg-video");
  bg.className = "bg-layer";

  const activeVideoSrc = localVideoBlobUrl || (glass?.videoUrl && glass.videoUrl.trim()) || "";
  if (activeVideoSrc) {
    bg.classList.add("has-video"); bg.style.backgroundImage = "";
    vid.classList.remove("hidden");
    if (vid.src !== activeVideoSrc) vid.src = activeVideoSrc;
    vid.playbackRate = Number(glass?.videoSpeed || 1);
  } else {
    vid.classList.add("hidden");
    if (vid.src) vid.removeAttribute("src");
    if (glass?.wallpaperUrl && glass.wallpaperUrl.trim()) {
      bg.classList.add("has-wallpaper");
      bg.style.backgroundImage = `url("${glass.wallpaperUrl.trim()}")`;
    } else bg.style.backgroundImage = "";
  }
  syncCanvasFx(glass?.canvasPreset || "none", glass?.hue ?? 220);
  syncHueCycle(glass);

  try {
    localStorage.setItem("vg_prepaint", JSON.stringify({
      theme: glass?.appearance === "light" ? "light" : "dark",
      attrs: {
        "data-vg-glass": glass?.glassType || "frosted",
        "data-vg-texture": glass?.texture || "grain",
        "data-vg-scene": glass?.scene || "spotlight",
        "data-vg-look": glass?.look || "classic",
        "data-vg-palette": glass?.palette || "obsidian"
      },
      vars: {
        "--vg-hue": glass?.hue ?? 220,
        "--vg-hue2": glass?.hue2 ?? 270,
        "--vg-tint": `${glass?.tint ?? 10}%`,
        "--vg-blur": `${glass?.blur ?? 20}px`,
        "--vg-opacity": glass?.opacity ?? 0.72
      }
    }));
  } catch {}
}

// RGB hue cycle: animates the primary + secondary hue (display only, never written to storage)
let hueCycleTimer = null;
function syncHueCycle(glass) {
  if (hueCycleTimer) { clearInterval(hueCycleTimer); hueCycleTimer = null; }
  const speed = Number(glass?.hueCycle || 0);
  if (!speed || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const h1 = Number(glass?.hue ?? 220), h2 = Number(glass?.hue2 ?? h1 + 50);
  const t0 = performance.now();
  hueCycleTimer = setInterval(() => {
    const d = ((performance.now() - t0) / 1000) * speed * 0.9;
    const rs = document.documentElement.style;
    rs.setProperty("--vg-hue", ((h1 + d) % 360).toFixed(1));
    rs.setProperty("--vg-hue2", ((h2 + d) % 360).toFixed(1));
  }, 100);
}

const BRAND_SVGS = {
  twitch: `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M4.2 2L2 5.6v14.8h5.2V22l2.8-1.6h3.8L22 13.8V2H4.2zm15.6 10.8l-3.4 3.4h-4l-2.6 2.6v-2.6H5.6V4h14.2v8.8zM15.4 7h1.8v5h-1.8V7zm-4.6 0h1.8v5h-1.8V7z"/></svg>`,
  youtube: `<svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>`,
  kick: `<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor"><path d="M4 3h5.2v6.6L14.8 3H21l-6.6 7.8L21.4 21h-6.2l-6-7.6V21H4V3z"/></svg>`,
  discord: `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.6 1.2a18.2 18.2 0 0 0-5.6 0L8.6 3a19.8 19.8 0 0 0-4.9 1.4C.6 9.1-.2 13.6.2 18.1a20 20 0 0 0 6 3l1.3-2.1a13 13 0 0 1-2-.9l.5-.4a14.2 14.2 0 0 0 12 0l.5.4a13 13 0 0 1-2 .9l1.3 2.1a20 20 0 0 0 6-3c.5-5.2-.8-9.7-3.5-13.7zM8.5 15.3c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.1 1.1 2.1 2.4-.9 2.4-2.1 2.4zm7 0c-1.2 0-2.1-1.1-2.1-2.4s.9-2.4 2.1-2.4 2.1 1.1 2.1 2.4-.9 2.4-2.1 2.4z"/></svg>`,
  github: `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 .5A11.5 11.5 0 0 0 .5 12c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.3.8-.6v-2.1c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5z"/></svg>`,
  x: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M18.9 2H22l-6.8 7.8L23 22h-6.2l-4.9-6.4L6.3 22H3.2l7.3-8.3L1 2h6.3l4.4 5.8L18.9 2zm-1.1 18h1.7L6.3 3.9H4.5L17.8 20z"/></svg>`,
  globe: `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>`
};

function getBrandKey(item) {
  const s = `${item.name || ""} ${item.url || ""}`.toLowerCase();
  if (s.includes("youtube")) return "youtube";
  if (s.includes("twitch")) return "twitch";
  if (s.includes("kick.com")) return "kick";
  if (s.includes("discord")) return "discord";
  if (s.includes("github")) return "github";
  if (s.includes("x.com") || s.includes("twitter") || item.name?.trim().toLowerCase() === "x") return "x";
  return "globe";
}

function safeHref(url) {
  try {
    const u = new URL(url);
    return (u.protocol === "http:" || u.protocol === "https:") ? u.href : "https://google.com";
  } catch {
    return "https://google.com";
  }
}

function renderDock(shortcuts) {
  const grid = document.getElementById("dock-grid");
  grid.innerHTML = "";
  let dragIdx = null;
  (shortcuts || []).forEach((item, idx) => {
    const brand = getBrandKey(item);
    const a = document.createElement("a");
    a.className = `dock-item dock-brand-${brand}`;
    a.href = safeHref(item.url);
    a.draggable = true;

    a.addEventListener("dragstart", () => { dragIdx = idx; a.style.opacity = "0.45"; });
    a.addEventListener("dragend", () => { dragIdx = null; a.style.opacity = "1"; });
    a.addEventListener("dragover", (e) => e.preventDefault());
    a.addEventListener("drop", async (e) => {
      e.preventDefault();
      if (dragIdx === null || dragIdx === idx) return;
      const arr = [...(state.newtab.shortcuts || [])];
      const [moved] = arr.splice(dragIdx, 1);
      arr.splice(idx, 0, moved);
      await patchStorage("newtab", { shortcuts: arr });
    });

    const delBtn = document.createElement("button");
    delBtn.className = "dock-del";
    delBtn.type = "button";
    delBtn.title = "Remove";
    delBtn.textContent = "×";
    delBtn.addEventListener("click", async (e) => {
      e.preventDefault(); e.stopPropagation();
      await patchStorage("newtab", { shortcuts: (state.newtab.shortcuts || []).filter((_, i) => i !== idx) });
    });

    const iconWrap = document.createElement("span");
    iconWrap.className = "dock-icon-box";
    iconWrap.innerHTML = BRAND_SVGS[brand] || BRAND_SVGS.globe;

    const label = document.createElement("span");
    label.className = "dock-label";
    label.textContent = item.name || "Link";

    a.append(delBtn, iconWrap, label);
    grid.appendChild(a);
  });

  const addBtn = document.createElement("button");
  addBtn.type = "button";
  addBtn.className = "dock-item dock-add-tile";
  addBtn.innerHTML = `<span class="dock-icon-box"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg></span><span class="dock-label">Add</span>`;
  addBtn.addEventListener("click", () => {
    document.getElementById("shortcut-modal").classList.remove("hidden");
    document.getElementById("sc-name").focus();
  });
  grid.appendChild(addBtn);
}

let draggedCard = null;
const widgetsGrid = document.getElementById("widgets-grid");
function wireCardDrag(card) {
  if (card.dataset.dragBound) return;
  card.dataset.dragBound = "1";

  card.addEventListener("dragstart", (e) => {
    if (state?.newtab?.layoutMode === "freeform") { e.preventDefault(); return; }
    draggedCard = card; card.classList.add("dragging");
  });
  card.addEventListener("dragend", async () => {
    card.classList.remove("dragging"); draggedCard = null;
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

  // Freeform anywhere-drag via card header
  const head = card.querySelector(".widget-head");
  head?.addEventListener("pointerdown", (e) => {
    if (state?.newtab?.layoutMode !== "freeform" || e.target.closest("button")) return;
    e.preventDefault();
    const rect = card.getBoundingClientRect();
    const startX = e.clientX, startY = e.clientY;
    const origX = rect.left, origY = rect.top;

    const onMove = (ev) => {
      card.style.left = `${Math.max(8, origX + (ev.clientX - startX))}px`;
      card.style.top = `${Math.max(8, origY + (ev.clientY - startY))}px`;
    };
    const onUp = async () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const pos = { ...(state?.newtab?.cardPositions || {}), [card.dataset.widget]: { x: parseInt(card.style.left, 10), y: parseInt(card.style.top, 10) } };
      await patchStorage("newtab", { cardPositions: pos });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  });
}
widgetsGrid.querySelectorAll(".widget-card").forEach(wireCardDrag);

document.querySelectorAll("[data-hide-card]").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    patchStorage("newtab", { [btn.dataset.hideCard]: false });
  });
});

function renderCustomCards(cards) {
  widgetsGrid.querySelectorAll(".custom-card-el").forEach((el) => el.remove());
  (cards || []).forEach((c) => {
    const el = document.createElement("article");
    el.className = "vg-liquid-card widget-card custom-card-el";
    el.dataset.widget = c.id; el.draggable = true;
    let bodyHtml = "";
    if (c.type === "note") {
      bodyHtml = `<textarea class="notes-box cc-note-area" placeholder="Notes...">${c.text || ""}</textarea>`;
    } else if (c.type === "counter") {
      const target = Math.max(1, Number(c.target) || 10);
      const val = Number(c.value) || 0;
      const pct = Math.min(100, Math.round((val / target) * 100));
      bodyHtml = `<div class="goal-track"><div class="goal-fill" style="width:${pct}%"></div></div><div class="btn-row"><button class="glass-btn cc-dec" type="button">-1</button><span class="badge">${val} / ${target}</span><button class="glass-btn cc-inc" type="button">+1</button></div>`;
    } else {
      bodyHtml = `<a class="glass-btn" style="text-align:center;text-decoration:none" href="${c.url || "https://google.com"}">Open ${c.title}</a>`;
    }
    el.innerHTML = `<div class="widget-head"><span>${c.title}</span><div><span class="badge">Custom</span><button class="card-remove" type="button" title="Remove">×</button></div></div>${bodyHtml}`;
    el.querySelector(".card-remove").addEventListener("click", async () => {
      await patchStorage("newtab", {
        customCards: (state.newtab.customCards || []).filter((x) => x.id !== c.id),
        widgetOrder: (state.newtab.widgetOrder || []).filter((id) => id !== c.id)
      });
    });
    if (c.type === "note") {
      const ta = el.querySelector(".cc-note-area");
      let t = null;
      ta.addEventListener("input", () => {
        clearTimeout(t);
        t = setTimeout(() => patchStorage("newtab", { customCards: (state.newtab.customCards || []).map((x) => (x.id === c.id ? { ...x, text: ta.value } : x)) }), 250);
      });
    } else if (c.type === "counter") {
      el.querySelector(".cc-inc").addEventListener("click", () => patchStorage("newtab", { customCards: (state.newtab.customCards || []).map((x) => (x.id === c.id ? { ...x, value: (x.value || 0) + 1 } : x)) }));
      el.querySelector(".cc-dec").addEventListener("click", () => patchStorage("newtab", { customCards: (state.newtab.customCards || []).map((x) => (x.id === c.id ? { ...x, value: Math.max(0, (x.value || 0) - 1) } : x)) }));
    }
    wireCardDrag(el);
    widgetsGrid.appendChild(el);
  });
}

function renderAll() {
  if (!state) return;
  const nt = state.newtab || {};
  const glass = state.glass || {};
  const mods = state.modules || {};
  const priv = state.privacy || {};
  const fx = state.fx || {};
  const kb = state.keybinds || {};
  const ab = state.about || {};
  const zen = Boolean(nt.zenMode);

  applyGlassVars(glass, nt);
  updateClock();
  document.title = nt.tabTitle && nt.tabTitle.trim() ? nt.tabTitle.trim() : "New Tab — VelvetGlass";

  const greetEl = document.getElementById("greeting-line");
  if (nt.greeting && nt.greeting.trim()) { greetEl.textContent = nt.greeting.trim(); greetEl.classList.remove("hidden"); }
  else greetEl.classList.add("hidden");
  document.getElementById("search-input").placeholder = nt.searchPlaceholder || "Search or enter URL";

  const sb = document.getElementById("search-form");
  sb.classList.remove("w-compact", "w-wide", "s-rounded", "s-underline", "s-box");
  if (nt.searchWidth === "compact") sb.classList.add("w-compact");
  if (nt.searchWidth === "wide") sb.classList.add("w-wide");
  if (nt.searchStyle && nt.searchStyle !== "pill") sb.classList.add(`s-${nt.searchStyle}`);

  document.getElementById("theme-toggle-label").textContent = glass.appearance === "light" ? "Dark" : "Light";
  document.getElementById("zen-label").textContent = zen ? "Exit Zen" : "Zen Mode";
  document.querySelector(".hero").classList.toggle("hidden", nt.showClock === false);
  sb.classList.toggle("hidden", nt.showSearch === false);
  document.getElementById("dock-section").classList.toggle("hidden", zen || nt.showDock === false);
  widgetsGrid.classList.toggle("hidden", zen);
  widgetsGrid.classList.toggle("cols-2", nt.gridCols === "2");
  widgetsGrid.classList.toggle("cols-3", nt.gridCols === "3");
  document.getElementById("card-timer").classList.toggle("hidden", nt.showTimer === false);
  document.getElementById("card-notes").classList.toggle("hidden", nt.showNotes === false);
  document.getElementById("card-goal").classList.toggle("hidden", nt.showGoal === false);
  document.getElementById("card-ambient").classList.toggle("hidden", nt.showAmbient === false);
  document.getElementById("card-shield").classList.toggle("hidden", nt.showShield === false);

  renderCustomCards(nt.customCards);
  (nt.widgetOrder || []).forEach((key) => { const c = widgetsGrid.querySelector(`[data-widget="${key}"]`); if (c) widgetsGrid.appendChild(c); });
  const isFree = nt.layoutMode === "freeform";
  widgetsGrid.classList.toggle("freeform", isFree);
  widgetsGrid.querySelectorAll(".widget-card").forEach((c, idx) => {
    c.draggable = !isFree;
    if (isFree) {
      const p = nt.cardPositions?.[c.dataset.widget] || { x: 48 + (idx % 3) * 310, y: 340 + Math.floor(idx / 3) * 210 };
      c.style.left = `${p.x}px`;
      c.style.top = `${p.y}px`;
    } else {
      c.style.left = "";
      c.style.top = "";
    }
  });
  window.VGCardKit?.apply();
  renderDock(nt.shortcuts);

  const railStream = document.getElementById("rail-stream-btn");
  railStream.classList.toggle("safe-on", Boolean(priv.streamSafeMode));
  document.getElementById("shield-pill").textContent = priv.streamSafeMode ? "Stream-Safe: ON" : "Stream-Safe";

  const panicBtn = document.getElementById("nt-panic-btn");
  panicBtn.classList.toggle("panic-on", Boolean(state.panicMode));
  document.getElementById("panic-label").textContent = state.panicMode ? "Panic Active" : "Panic Veil";

  const upd = state.updater || {};
  const updPill = document.getElementById("nt-update-pill");
  if (upd.releaseUrl && upd.latestVersion) {
    updPill.classList.remove("hidden"); updPill.href = upd.downloadUrl || upd.releaseUrl; updPill.title = upd.notes || "Download the new release";
    document.getElementById("update-label").textContent = `Update v${upd.latestVersion}`;
  } else updPill.classList.add("hidden");

  // About links
  document.getElementById("link-github").href = ab.github || "https://github.com/p4inz-code";
  document.getElementById("link-repo").href = ab.repo || "https://github.com/p4inz-code/velvetglass";
  document.getElementById("link-linkedin").href = ab.linkedin || "https://linkedin.com/in/p4inz-code";
  document.getElementById("link-docs").href = ab.website || "https://github.com/p4inz-code/velvetglass#readme";

  VGControls.setSelect(document.getElementById("search-engine"), nt.searchEngine || "google");
  VGControls.setSelect(document.getElementById("ctrl-appearance"), glass.appearance || "dark");
  VGControls.setSelect(document.getElementById("ctrl-slider-style"), glass.sliderStyle || "minimal");
  VGControls.setSelect(document.getElementById("ctrl-scrollbar-style"), glass.scrollbarStyle || "minimal");
  VGControls.setSelect(document.getElementById("ctrl-search-style"), nt.searchStyle || "pill");
  VGControls.setSelect(document.getElementById("ctrl-search-width"), nt.searchWidth || "standard");
  VGControls.setSelect(document.getElementById("ctrl-font"), glass.font || "system");
  VGControls.setSelect(document.getElementById("ctrl-weight"), String(glass.fontWeight || "500"));
  VGControls.setSelect(document.getElementById("ctrl-tracking"), glass.letterSpacing || "normal");
  VGControls.setSelect(document.getElementById("ctrl-layout-mode"), nt.layoutMode || "grid");
  VGControls.setSelect(document.getElementById("ctrl-grid-cols"), nt.gridCols || "auto");
  VGControls.setSelect(document.getElementById("ctrl-density"), nt.cardDensity || "standard");
  VGControls.setSelect(document.getElementById("ctrl-card-anim"), glass.cardAnim || "fade");
  VGControls.setSelect(document.getElementById("ctrl-vspeed"), String(glass.videoSpeed || 1));
  VGControls.setSelect(document.getElementById("ctrl-canvas"), glass.canvasPreset || "none");
  VGControls.setSelect(document.getElementById("ctrl-clickfx"), fx.clickFx || "ripple");
  VGControls.setSelect(document.getElementById("ctrl-cursor-style"), fx.cursorStyle || "default");
  VGControls.setSelect(document.getElementById("ctrl-cursor-scope"), fx.cursorScope || "all");
  VGControls.setSlider(document.getElementById("ctrl-cursor-size"), fx.cursorSize ?? 18);
  document.getElementById("cursize-val").textContent = `${fx.cursorSize ?? 18}px`;
  if (document.activeElement !== document.getElementById("ctrl-cursor-pages")) document.getElementById("ctrl-cursor-pages").value = (fx.cursorPages || []).join(", ");
  if (document.activeElement !== document.getElementById("ctrl-cursor-img")) document.getElementById("ctrl-cursor-img").value = fx.cursorImageUrl || "";
  VGControls.setSelect(document.getElementById("kb-panic"), kb.panicKey || "Escape");
  VGControls.setSelect(document.getElementById("kb-stream"), kb.streamKey || "Insert");
  VGControls.setSelect(document.getElementById("kb-settings"), kb.settingsKey || "Home");

  const t = state.widgets?.timer || { elapsedSec: 0, running: false, mode: "stopwatch", targetSec: 1500 };
  const isCountdown = t.mode === "pomo" || t.mode === "break";
  const displaySec = isCountdown ? Math.max(0, (t.targetSec || 1500) - (t.elapsedSec || 0)) : (t.elapsedSec || 0);
  document.getElementById("nt-timer-mode-badge").textContent = t.mode === "pomo" ? "Pomodoro" : t.mode === "break" ? "Break" : "Stopwatch";
  document.getElementById("nt-timer-val").textContent = formatTimer(displaySec);
  document.getElementById("nt-timer-toggle").textContent = t.running ? "Pause" : "Start";
  if (timerTick) clearInterval(timerTick);
  if (t.running) {
    timerTick = setInterval(async () => {
      const { widgets } = await chrome.storage.local.get("widgets");
      if (widgets?.timer?.running) {
        widgets.timer.elapsedSec = (widgets.timer.elapsedSec || 0) + 1;
        if ((widgets.timer.mode === "pomo" || widgets.timer.mode === "break") && widgets.timer.elapsedSec >= (widgets.timer.targetSec || 1500)) {
          widgets.timer.running = false;
        }
        await chrome.storage.local.set({ widgets });
      }
    }, 1000);
  }

  const notesEl = document.getElementById("nt-notes-input");
  if (document.activeElement !== notesEl) notesEl.value = state.widgets?.notes?.text || "";

  const g = nt.goal || { title: "Session Goal", current: 12, target: 40 };
  document.getElementById("goal-title-label").textContent = g.title || "Session Goal";
  document.getElementById("goal-count-badge").textContent = `${g.current} / ${g.target}`;
  document.getElementById("goal-fill").style.width = `${Math.min(100, Math.round((g.current / Math.max(1, g.target)) * 100))}%`;
  const titleIn = document.getElementById("goal-title-in"); if (document.activeElement !== titleIn) titleIn.value = g.title || "";
  const targetIn = document.getElementById("goal-target-in"); if (document.activeElement !== targetIn) targetIn.value = g.target || 40;

  VGControls.setSwitch(document.getElementById("nt-stream-safe"), priv.streamSafeMode);
  VGControls.setSwitch(document.getElementById("nt-privacy-blur"), mods.privacyBlur);
  VGControls.setSwitch(document.getElementById("nt-link-shield"), mods.linkShield);
  VGControls.setSwitch(document.getElementById("nt-global-reskin"), glass.globalReskin);

  document.querySelectorAll("[data-preset]").forEach((btn) => btn.classList.toggle("active", btn.dataset.preset === (glass.presetName || "obsidian")));
  VGControls.setSelect(document.getElementById("ctrl-palette"), glass.palette || "custom");
  VGControls.setSlider(document.getElementById("ctrl-hue2"), glass.hue2 ?? 260); document.getElementById("hue2-val").textContent = `${Math.round(glass.hue2 ?? 260)}°`;
  VGControls.setSlider(document.getElementById("ctrl-tint"), glass.tint ?? 10); document.getElementById("tint-val").textContent = `${glass.tint ?? 10}%`;
  VGControls.setSlider(document.getElementById("ctrl-depth"), glass.depth ?? 35); document.getElementById("depth-val").textContent = `${glass.depth ?? 35}%`;
  VGControls.setSlider(document.getElementById("ctrl-glow"), glass.glow ?? 0); document.getElementById("glow-val").textContent = `${glass.glow ?? 0}%`;
  VGControls.setSlider(document.getElementById("ctrl-hue-cycle"), glass.hueCycle ?? 0); document.getElementById("huecycle-val").textContent = glass.hueCycle ? `${glass.hueCycle}` : "Off";
  VGControls.setSelect(document.getElementById("ctrl-look"), glass.look || "classic");
  VGControls.setSelect(document.getElementById("ctrl-glass-type"), glass.glassType || "frosted");
  VGControls.setSelect(document.getElementById("ctrl-texture"), glass.texture || "none");
  VGControls.setSelect(document.getElementById("ctrl-scene"), glass.scene || "flat");
  VGControls.setSlider(document.getElementById("ctrl-tex-op"), glass.textureOpacity ?? 30);
  document.getElementById("texop-val").textContent = `${glass.textureOpacity ?? 30}%`;

  const opPct = Math.round((glass.opacity ?? 0.72) * 100);
  VGControls.setSlider(document.getElementById("ctrl-blur"), glass.blur ?? 20); document.getElementById("blur-val").textContent = `${glass.blur ?? 20}px`;
  VGControls.setSlider(document.getElementById("ctrl-opacity"), opPct); document.getElementById("opacity-val").textContent = `${opPct}%`;
  VGControls.setSlider(document.getElementById("ctrl-rim"), glass.rim ?? 14); document.getElementById("rim-val").textContent = `${glass.rim ?? 14}%`;
  VGControls.setSlider(document.getElementById("ctrl-radius"), glass.radius ?? 16); document.getElementById("radius-val").textContent = `${glass.radius ?? 16}px`;
  VGControls.setSlider(document.getElementById("ctrl-hue"), glass.hue ?? 220); document.getElementById("hue-val").textContent = `${glass.hue ?? 220}°`;
  VGControls.setSlider(document.getElementById("ctrl-dim"), glass.wallpaperDim ?? 50); document.getElementById("dim-val").textContent = `${glass.wallpaperDim ?? 50}%`;
  VGControls.setSlider(document.getElementById("ctrl-wblur"), glass.wallpaperBlur ?? 4); document.getElementById("wblur-val").textContent = `${glass.wallpaperBlur ?? 4}px`;
  VGControls.setSlider(document.getElementById("ctrl-csize"), nt.clockSize ?? 72); document.getElementById("csize-val").textContent = `${nt.clockSize ?? 72}px`;

  if (document.activeElement !== document.getElementById("ctrl-wallpaper")) document.getElementById("ctrl-wallpaper").value = glass.wallpaperUrl || "";
  if (document.activeElement !== document.getElementById("ctrl-video")) document.getElementById("ctrl-video").value = glass.videoUrl || "";
  if (document.activeElement !== document.getElementById("ctrl-greeting")) document.getElementById("ctrl-greeting").value = nt.greeting || "";
  if (document.activeElement !== document.getElementById("ctrl-tab-title")) document.getElementById("ctrl-tab-title").value = nt.tabTitle || "";

  const mus = state.widgets?.music || { url: "", localName: "", volume: 65, loop: true };
  const audioEl = document.getElementById("bg-music");
  audioEl.volume = (mus.volume ?? 65) / 100;
  audioEl.loop = mus.loop !== false;
  VGControls.setSlider(document.getElementById("music-vol"), mus.volume ?? 65);
  document.getElementById("music-vol-val").textContent = `${mus.volume ?? 65}%`;
  document.getElementById("music-loop-btn").textContent = `Loop: ${mus.loop !== false ? "ON" : "OFF"}`;
  if (document.activeElement !== document.getElementById("music-url-in")) document.getElementById("music-url-in").value = mus.url || "";
  const activeAudioSrc = localMusicBlobUrl || (mus.url && mus.url.trim()) || "";
  if (activeAudioSrc && audioEl.src !== activeAudioSrc) audioEl.src = activeAudioSrc;
  document.getElementById("music-track-label").textContent = mus.localName || (mus.url ? mus.url.split("/").pop() || "Stream URL" : "No track loaded");
  if (document.activeElement !== document.getElementById("ctrl-search-ph")) document.getElementById("ctrl-search-ph").value = nt.searchPlaceholder || "";
  if (document.activeElement !== document.getElementById("ctrl-panic-title")) document.getElementById("ctrl-panic-title").value = priv.panicTitle || "";
  if (document.activeElement !== document.getElementById("ctrl-linkedin")) document.getElementById("ctrl-linkedin").value = ab.linkedin || "";

  VGControls.setSwitch(document.getElementById("ctrl-cursorglow"), fx.cursorGlow);
  VGControls.setSwitch(document.getElementById("ctrl-soundfx"), fx.soundFx);
  VGControls.setSwitch(document.getElementById("ctrl-smooth-anim"), glass.smoothAnimations !== false);
  VGControls.setSwitch(document.getElementById("ctrl-show-clock"), nt.showClock !== false);
  VGControls.setSwitch(document.getElementById("ctrl-show-focus"), Boolean(nt.showFocus));
  VGControls.setSwitch(document.getElementById("ctrl-sync-enabled"), Boolean(state.syncEnabled));

  const focusPill = document.getElementById("focus-pill");
  const focusData = nt.dailyFocus || { text: "", done: false, streak: 0, lastDate: "" };
  focusPill.classList.toggle("hidden", !nt.showFocus || Boolean(nt.zenMode));
  focusPill.classList.toggle("done", Boolean(focusData.done));
  const focusIn = document.getElementById("focus-input");
  if (document.activeElement !== focusIn) focusIn.value = focusData.text || "";
  document.getElementById("focus-streak").textContent = `${focusData.streak || 0}d`;

  document.querySelectorAll(".palette-swatch").forEach((sw) => {
    sw.classList.toggle("active", sw.dataset.pal === (glass.palette || "custom"));
  });

  if (nt.onboarded === false) document.getElementById("onboarding-modal")?.classList.remove("hidden");
  VGControls.setSwitch(document.getElementById("ctrl-show-search"), nt.showSearch !== false);
  VGControls.setSwitch(document.getElementById("ctrl-24h"), nt.clock24h);
  VGControls.setSwitch(document.getElementById("ctrl-seconds"), nt.showSeconds);
  VGControls.setSwitch(document.getElementById("ctrl-dock"), nt.showDock !== false);
  VGControls.setSwitch(document.getElementById("ctrl-timer"), nt.showTimer !== false);
  VGControls.setSwitch(document.getElementById("ctrl-notes"), nt.showNotes !== false);
  VGControls.setSwitch(document.getElementById("ctrl-goal"), nt.showGoal !== false);
  VGControls.setSwitch(document.getElementById("ctrl-ambient"), nt.showAmbient !== false);
  VGControls.setSwitch(document.getElementById("ctrl-shield"), nt.showShield !== false);

  VGControls.setSwitch(document.getElementById("ctrl-updater-enabled"), upd.enabled);
  if (document.activeElement !== document.getElementById("ctrl-updater-repo")) document.getElementById("ctrl-updater-repo").value = upd.repo || "";
  document.getElementById("ctrl-updater-status").textContent = upd.status || "Disabled";
  document.getElementById("ctrl-updater-meta").textContent = upd.lastChecked ? `Last checked ${new Date(upd.lastChecked).toLocaleString()} · Chrome can't self-update unpacked builds: download, replace the folder, then reload.` : "";
  document.getElementById("ctrl-skip-update").classList.toggle("hidden", !(upd.releaseUrl && upd.latestVersion));
}

async function patchStorage(section, patch) {
  const cur = await chrome.storage.local.get(section);
  await chrome.storage.local.set({ [section]: { ...(cur[section] || {}), ...patch } });
}

async function runHealthCheck() {
  const el = document.getElementById("health-status");
  el.textContent = "Checking...";
  const res = await chrome.runtime.sendMessage({ type: "GET_HEALTH" }).catch(() => null);
  if (res?.ok) {
    el.textContent = `Healthy · v${res.version} · ${res.storageKeys} keys · Alarm ${res.alarmActive ? "ON" : "OFF"} · ${res.checkedAt}`;
  } else {
    el.textContent = "Service worker unreachable";
  }
}

const toOptions = (map) => JSON.stringify(Object.entries(map).map(([value, v]) => ({ value, label: typeof v === "string" ? v : v.label })));
document.getElementById("ctrl-palette").dataset.options = JSON.stringify([{ value: "custom", label: "Custom (my own mix)" }, ...Object.entries(VGPresets.PALETTES).map(([value, p]) => ({ value, label: p.label }))]);
document.getElementById("ctrl-look").dataset.options = toOptions(VGPresets.LOOKS);
document.getElementById("ctrl-glass-type").dataset.options = toOptions(VGPresets.GLASS_TYPES);
document.getElementById("ctrl-texture").dataset.options = toOptions(VGPresets.TEXTURES);
document.getElementById("ctrl-scene").dataset.options = toOptions(VGPresets.SCENES);

(function buildPresetGrid() {
  const swWrap = document.getElementById("palette-swatches");
  if (swWrap) {
    Object.entries(VGPresets.PALETTES).forEach(([key, p]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "palette-swatch";
      b.dataset.pal = key;
      b.title = p.label;
      b.style.background = `linear-gradient(135deg, hsl(${p.hue}, ${Math.max(55, p.tint)}%, 56%), hsl(${p.hue2}, ${Math.max(55, p.tint)}%, 42%))`;
      b.addEventListener("click", () => patchStorage("glass", { ...VGPresets.palettePatch(key), presetName: "custom" }));
      swWrap.appendChild(b);
    });
  }
  const grid = document.getElementById("preset-grid");
  grid.innerHTML = "";
  Object.entries(VGPresets.PRESETS).forEach(([key, p]) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "preset-card";
    btn.dataset.preset = key;
    btn.title = `${p.name} — ${VGPresets.GLASS_TYPES[p.glassType].label} · ${VGPresets.TEXTURES[p.texture]}`;
    const sw = document.createElement("span");
    sw.className = "preset-swatch";
    sw.style.setProperty("--ph", String(p.hue));
    sw.style.setProperty("--pt", `${Math.max(p.tint, 20)}%`);
    const name = document.createElement("span");
    name.className = "preset-name";
    name.textContent = p.name;
    const meta = document.createElement("span");
    meta.className = "preset-meta";
    meta.textContent = `${VGPresets.GLASS_TYPES[p.glassType].label.split(" ")[0]} · ${VGPresets.TEXTURES[p.texture].split(" ")[0]}`;
    btn.append(sw, name, meta);
    grid.appendChild(btn);
  });
})();

VGControls.initAll(document);

document.getElementById("theme-toggle-btn").addEventListener("click", () => patchStorage("glass", { appearance: state?.glass?.appearance === "light" ? "dark" : "light" }));
document.getElementById("nt-panic-btn").addEventListener("click", () => chrome.storage.local.set({ panicMode: !state?.panicMode }));
document.getElementById("rail-stream-btn").addEventListener("click", () => patchStorage("privacy", { streamSafeMode: !state?.privacy?.streamSafeMode }));
document.getElementById("zen-btn").addEventListener("click", () => patchStorage("newtab", { zenMode: !state?.newtab?.zenMode }));

document.getElementById("open-about").addEventListener("click", () => {
  document.getElementById("about-modal").classList.remove("hidden");
  runHealthCheck();
});
document.getElementById("close-about").addEventListener("click", () => document.getElementById("about-modal").classList.add("hidden"));
document.getElementById("check-health-btn").addEventListener("click", runHealthCheck);

// Configurable In-Page Keybinds (Escape -> Panic, Insert -> Stream-Safe, F2 -> Studio)
window.addEventListener("keydown", (e) => {
  const tag = document.activeElement?.tagName;
  const typing = tag === "INPUT" || tag === "TEXTAREA";
  const kb = state?.keybinds || { panicKey: "Escape", streamKey: "Insert", settingsKey: "Home" };

  if (e.key === "Escape") {
    const drawer = document.getElementById("customizer-drawer");
    const about = document.getElementById("about-modal");
    const sc = document.getElementById("shortcut-modal");
    const cc = document.getElementById("add-card-modal");
    const ob = document.getElementById("onboarding-modal");
    if (drawer.classList.contains("open")) { drawer.classList.remove("open"); return; }
    if (!about.classList.contains("hidden")) { about.classList.add("hidden"); return; }
    if (!sc.classList.contains("hidden")) { sc.classList.add("hidden"); return; }
    if (!cc.classList.contains("hidden")) { cc.classList.add("hidden"); return; }
    if (ob && !ob.classList.contains("hidden")) { ob.classList.add("hidden"); return; }
  }

  if (typing && e.key !== "Escape") return;

  if (e.key === "/") {
    e.preventDefault();
    document.getElementById("search-input")?.focus();
    return;
  }

  if (e.key === kb.panicKey || e.code === kb.panicKey) {
    e.preventDefault();
    chrome.storage.local.set({ panicMode: !state?.panicMode });
  } else if (e.key === kb.streamKey || e.code === kb.streamKey) {
    e.preventDefault();
    patchStorage("privacy", { streamSafeMode: !state?.privacy?.streamSafeMode });
  } else if (e.key === kb.settingsKey || e.code === kb.settingsKey) {
    e.preventDefault();
    document.getElementById("customizer-drawer").classList.toggle("open");
  } else if (e.altKey && /^[1-9]$/.test(e.key)) {
    const idx = Number(e.key) - 1;
    const item = state?.newtab?.shortcuts?.[idx];
    if (item?.url) {
      e.preventDefault();
      location.href = safeHref(item.url);
    }
  }
});

const BANG_URLS = {
  "!yt": "https://www.youtube.com/results?search_query=",
  "!gh": "https://github.com/search?q=",
  "!r": "https://www.reddit.com/search/?q=",
  "!gpt": "https://chatgpt.com/?q=",
  "!npm": "https://www.npmjs.com/search?q=",
  "!mdn": "https://developer.mozilla.org/en-US/search?q=",
  "!tw": "https://www.twitch.tv/search?term="
};

const searchInputEl = document.getElementById("search-input");
const mathPillEl = document.getElementById("search-math-pill");
searchInputEl.addEventListener("input", () => {
  const val = searchInputEl.value;
  const res = window.VGShare?.evalMath(val);
  if (res !== null && res !== undefined) {
    mathPillEl.textContent = `= ${res}  (click to copy)`;
    mathPillEl.dataset.result = String(res);
    mathPillEl.classList.remove("hidden");
  } else {
    mathPillEl.classList.add("hidden");
  }
});
mathPillEl.addEventListener("click", () => {
  const r = mathPillEl.dataset.result;
  if (!r) return;
  navigator.clipboard?.writeText(r).catch(() => {});
  mathPillEl.textContent = `Copied ${r}`;
});

document.getElementById("search-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const q = searchInputEl.value.trim();
  if (!q) return;
  const bangMatch = q.match(/^(!\w+)\s+(.+)$/);
  if (bangMatch && BANG_URLS[bangMatch[1].toLowerCase()]) {
    location.href = `${BANG_URLS[bangMatch[1].toLowerCase()]}${encodeURIComponent(bangMatch[2])}`;
    return;
  }
  const engine = document.getElementById("search-engine").dataset.value || "google";
  await patchStorage("newtab", { searchEngine: engine });
  if (/^https?:\/\//i.test(q) || (/^[\w-]+\.[a-z]{2,}/i.test(q) && !q.includes(" "))) {
    location.href = /^https?:\/\//i.test(q) ? q : `https://${q}`;
  } else {
    location.href = `${SEARCH_URLS[engine] || SEARCH_URLS.google}${encodeURIComponent(q)}`;
  }
});

document.getElementById("shortcut-modal").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("sc-name").value.trim();
  const url = document.getElementById("sc-url").value.trim();
  const icon = document.getElementById("sc-icon").value.trim() || "VG";
  if (!name || !url) return;
  await patchStorage("newtab", { shortcuts: [...(state?.newtab?.shortcuts || []), { name, url, icon }] });
  e.target.reset(); document.getElementById("sc-icon").value = "VG"; e.target.classList.add("hidden");
});
document.getElementById("sc-cancel").addEventListener("click", () => document.getElementById("shortcut-modal").classList.add("hidden"));

document.getElementById("open-add-card").addEventListener("click", () => { document.getElementById("add-card-modal").classList.remove("hidden"); document.getElementById("cc-title").focus(); });
document.getElementById("cc-cancel").addEventListener("click", () => document.getElementById("add-card-modal").classList.add("hidden"));
document.getElementById("add-card-modal").addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = document.getElementById("cc-title").value.trim();
  const type = document.getElementById("cc-type").dataset.value || "note";
  const extra = document.getElementById("cc-extra").value.trim();
  if (!title) return;
  const id = `custom-${Date.now()}`;
  const card = { id, title, type };
  if (type === "counter") { card.target = Math.max(1, Number(extra) || 10); card.value = 0; }
  else if (type === "link") card.url = extra || "https://google.com";
  else card.text = "";
  await patchStorage("newtab", { customCards: [...(state?.newtab?.customCards || []), card], widgetOrder: [...(state?.newtab?.widgetOrder || []), id] });
  e.target.reset(); e.target.classList.add("hidden");
});

document.getElementById("nt-timer-toggle").addEventListener("click", async () => {
  const { widgets } = await chrome.storage.local.get("widgets");
  widgets.timer.running = !widgets.timer.running; await chrome.storage.local.set({ widgets });
});
document.getElementById("nt-timer-reset").addEventListener("click", async () => {
  const { widgets } = await chrome.storage.local.get("widgets");
  widgets.timer.running = false; widgets.timer.elapsedSec = 0; await chrome.storage.local.set({ widgets });
});
const setTimerMode = async (mode, targetSec) => {
  const { widgets } = await chrome.storage.local.get("widgets");
  widgets.timer = { ...(widgets.timer || {}), mode, targetSec, elapsedSec: 0, running: false };
  await chrome.storage.local.set({ widgets });
};
document.getElementById("mode-stopwatch").addEventListener("click", () => setTimerMode("stopwatch", 0));
document.getElementById("mode-pomo").addEventListener("click", () => setTimerMode("pomo", 1500));
document.getElementById("mode-break").addEventListener("click", () => setTimerMode("break", 300));

let notesSaveTimer = null;
document.getElementById("nt-notes-input").addEventListener("input", (e) => {
  clearTimeout(notesSaveTimer);
  notesSaveTimer = setTimeout(async () => {
    const { widgets } = await chrome.storage.local.get("widgets");
    widgets.notes.text = e.target.value; await chrome.storage.local.set({ widgets });
  }, 250);
});

document.getElementById("goal-inc").addEventListener("click", () => { const g = state?.newtab?.goal || { title: "Session Goal", current: 0, target: 40 }; patchStorage("newtab", { goal: { ...g, current: g.current + 1 } }); });
document.getElementById("goal-dec").addEventListener("click", () => { const g = state?.newtab?.goal || { title: "Session Goal", current: 0, target: 40 }; patchStorage("newtab", { goal: { ...g, current: Math.max(0, g.current - 1) } }); });
document.getElementById("goal-title-in").addEventListener("change", (e) => { const g = state?.newtab?.goal || { title: "Session Goal", current: 0, target: 40 }; patchStorage("newtab", { goal: { ...g, title: e.target.value || "Session Goal" } }); });
document.getElementById("goal-target-in").addEventListener("change", (e) => { const g = state?.newtab?.goal || { title: "Session Goal", current: 0, target: 40 }; patchStorage("newtab", { goal: { ...g, target: Math.max(1, Number(e.target.value) || 1) } }); });

function syncAmbient() {
  const rain = Number(document.getElementById("amb-rain").dataset.value || 0);
  const synth = Number(document.getElementById("amb-synth").dataset.value || 0);
  document.getElementById("rain-val").textContent = `${rain}%`;
  document.getElementById("synth-val").textContent = `${synth}%`;
  document.getElementById("ambient-status").textContent = rain + synth > 0 ? "Playing" : "Muted";
  ambientAudio.setLevels(rain, synth);
}
document.getElementById("amb-rain").addEventListener("vg:input", syncAmbient);
document.getElementById("amb-synth").addEventListener("vg:input", syncAmbient);

// Music Player Controls (URL or PC File via IndexedDB)
const audioPlayer = document.getElementById("bg-music");
document.getElementById("music-pick-btn").addEventListener("click", () => document.getElementById("music-file-in").click());
document.getElementById("music-file-in").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  await VGMediaDB.save("musicTrack", file);
  if (localMusicBlobUrl) URL.revokeObjectURL(localMusicBlobUrl);
  localMusicBlobUrl = URL.createObjectURL(file);
  audioPlayer.src = localMusicBlobUrl;
  const { widgets } = await chrome.storage.local.get("widgets");
  widgets.music = { ...(widgets.music || {}), localName: file.name, url: "" };
  await chrome.storage.local.set({ widgets });
  audioPlayer.play().catch(() => {});
  document.getElementById("music-play-btn").textContent = "Pause";
});
document.getElementById("music-url-in").addEventListener("change", async (e) => {
  const url = e.target.value.trim();
  await VGMediaDB.remove("musicTrack").catch(() => {});
  if (localMusicBlobUrl) { URL.revokeObjectURL(localMusicBlobUrl); localMusicBlobUrl = null; }
  const { widgets } = await chrome.storage.local.get("widgets");
  widgets.music = { ...(widgets.music || {}), url, localName: "" };
  await chrome.storage.local.set({ widgets });
});
document.getElementById("music-play-btn").addEventListener("click", () => {
  if (!audioPlayer.src) return;
  if (audioPlayer.paused) {
    audioPlayer.play().catch(() => {});
    document.getElementById("music-play-btn").textContent = "Pause";
    document.getElementById("ambient-status").textContent = "Playing";
  } else {
    audioPlayer.pause();
    document.getElementById("music-play-btn").textContent = "Play";
    document.getElementById("ambient-status").textContent = "Paused";
  }
});
document.getElementById("music-loop-btn").addEventListener("click", async () => {
  const { widgets } = await chrome.storage.local.get("widgets");
  const cur = widgets?.music?.loop !== false;
  widgets.music = { ...(widgets.music || {}), loop: !cur };
  await chrome.storage.local.set({ widgets });
});
const musVolEl = document.getElementById("music-vol");
const setMusVol = async (val) => {
  audioPlayer.volume = val / 100;
  document.getElementById("music-vol-val").textContent = `${val}%`;
  const { widgets } = await chrome.storage.local.get("widgets");
  widgets.music = { ...(widgets.music || {}), volume: val };
  await chrome.storage.local.set({ widgets });
};
musVolEl.addEventListener("vg:input", (e) => { audioPlayer.volume = e.detail.value / 100; document.getElementById("music-vol-val").textContent = `${e.detail.value}%`; });
musVolEl.addEventListener("vg:change", (e) => setMusVol(e.detail.value));

// Local PC Video Wallpaper Controls
document.getElementById("pick-local-video").addEventListener("click", () => document.getElementById("local-video-file").click());
document.getElementById("local-video-file").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  await VGMediaDB.save("wallpaperVideo", file);
  if (localVideoBlobUrl) URL.revokeObjectURL(localVideoBlobUrl);
  localVideoBlobUrl = URL.createObjectURL(file);
  await patchStorage("glass", { videoUrl: "" });
});
document.getElementById("clear-local-video").addEventListener("click", async () => {
  await VGMediaDB.remove("wallpaperVideo").catch(() => {});
  if (localVideoBlobUrl) { URL.revokeObjectURL(localVideoBlobUrl); localVideoBlobUrl = null; }
  await patchStorage("glass", { videoUrl: "" });
});

document.getElementById("nt-stream-safe").addEventListener("vg:change", (e) => patchStorage("privacy", { streamSafeMode: e.detail.checked }));
document.getElementById("nt-privacy-blur").addEventListener("vg:change", (e) => patchStorage("modules", { privacyBlur: e.detail.checked }));
document.getElementById("nt-link-shield").addEventListener("vg:change", (e) => patchStorage("modules", { linkShield: e.detail.checked }));
document.getElementById("nt-global-reskin").addEventListener("vg:change", (e) => patchStorage("glass", { globalReskin: e.detail.checked }));

const drawer = document.getElementById("customizer-drawer");
document.getElementById("open-customizer").addEventListener("click", () => drawer.classList.add("open"));
document.getElementById("close-customizer").addEventListener("click", () => drawer.classList.remove("open"));

document.querySelectorAll("[data-preset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const patch = VGPresets.presetPatch(btn.dataset.preset);
    if (patch) patchStorage("glass", patch);
  });
});

document.getElementById("ctrl-palette").addEventListener("vg:change", (e) => { const patch = VGPresets.palettePatch(e.detail.value); if (patch) patchStorage("glass", patch); });
document.getElementById("ctrl-look").addEventListener("vg:change", (e) => patchStorage("glass", { look: e.detail.value, presetName: "custom" }));
const setWidgets = (on) => patchStorage("newtab", { showTimer: on, showNotes: on, showGoal: on, showAmbient: on, showShield: on });
document.getElementById("btn-layout-minimal").addEventListener("click", () => setWidgets(false));
document.getElementById("btn-reset-cards").addEventListener("click", () => VGCardKit.resetAll());
document.getElementById("btn-layout-full").addEventListener("click", () => setWidgets(true));
document.getElementById("ctrl-glass-type").addEventListener("vg:change", (e) => patchStorage("glass", VGPresets.glassPatch(e.detail.value)));
document.getElementById("ctrl-texture").addEventListener("vg:change", (e) => patchStorage("glass", { texture: e.detail.value, presetName: "custom" }));
document.getElementById("ctrl-scene").addEventListener("vg:change", (e) => patchStorage("glass", { scene: e.detail.value, presetName: "custom" }));
document.getElementById("ctrl-appearance").addEventListener("vg:change", (e) => patchStorage("glass", { appearance: e.detail.value }));
document.getElementById("ctrl-slider-style").addEventListener("vg:change", (e) => patchStorage("glass", { sliderStyle: e.detail.value }));
document.getElementById("ctrl-scrollbar-style").addEventListener("vg:change", (e) => patchStorage("glass", { scrollbarStyle: e.detail.value }));
document.getElementById("ctrl-search-style").addEventListener("vg:change", (e) => patchStorage("newtab", { searchStyle: e.detail.value }));
document.getElementById("ctrl-search-width").addEventListener("vg:change", (e) => patchStorage("newtab", { searchWidth: e.detail.value }));
document.getElementById("ctrl-font").addEventListener("vg:change", (e) => patchStorage("glass", { font: e.detail.value }));
document.getElementById("ctrl-weight").addEventListener("vg:change", (e) => patchStorage("glass", { fontWeight: e.detail.value }));
document.getElementById("ctrl-tracking").addEventListener("vg:change", (e) => patchStorage("glass", { letterSpacing: e.detail.value }));
document.getElementById("ctrl-layout-mode").addEventListener("vg:change", (e) => patchStorage("newtab", { layoutMode: e.detail.value }));
document.getElementById("ctrl-grid-cols").addEventListener("vg:change", (e) => patchStorage("newtab", { gridCols: e.detail.value }));
document.getElementById("ctrl-density").addEventListener("vg:change", (e) => patchStorage("newtab", { cardDensity: e.detail.value }));
document.getElementById("ctrl-card-anim").addEventListener("vg:change", (e) => patchStorage("glass", { cardAnim: e.detail.value }));
document.getElementById("ctrl-vspeed").addEventListener("vg:change", (e) => patchStorage("glass", { videoSpeed: Number(e.detail.value) }));
document.getElementById("ctrl-canvas").addEventListener("vg:change", (e) => patchStorage("glass", { canvasPreset: e.detail.value }));
document.getElementById("ctrl-clickfx").addEventListener("vg:change", (e) => patchStorage("fx", { clickFx: e.detail.value }));
const bindSlider = (id, section, key, scale = 1) => {
  const el = document.getElementById(id);
  el.addEventListener("vg:input", (e) => patchStorage(section, { [key]: e.detail.value / scale }));
  el.addEventListener("vg:change", (e) => patchStorage(section, { [key]: e.detail.value / scale }));
};

document.getElementById("ctrl-cursor-style").addEventListener("vg:change", (e) => patchStorage("fx", { cursorStyle: e.detail.value }));
document.getElementById("ctrl-cursor-scope").addEventListener("vg:change", (e) => patchStorage("fx", { cursorScope: e.detail.value }));
bindSlider("ctrl-cursor-size", "fx", "cursorSize");
document.getElementById("ctrl-cursor-pages").addEventListener("change", (e) => patchStorage("fx", { cursorPages: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) }));
document.getElementById("ctrl-cursor-img").addEventListener("change", (e) => patchStorage("fx", { cursorImageUrl: e.target.value.trim() }));
document.getElementById("kb-panic").addEventListener("vg:change", (e) => patchStorage("keybinds", { panicKey: e.detail.value }));
document.getElementById("kb-stream").addEventListener("vg:change", (e) => patchStorage("keybinds", { streamKey: e.detail.value }));
document.getElementById("kb-settings").addEventListener("vg:change", (e) => patchStorage("keybinds", { settingsKey: e.detail.value }));

bindSlider("ctrl-blur", "glass", "blur");
bindSlider("ctrl-hue2", "glass", "hue2");
bindSlider("ctrl-tint", "glass", "tint");
bindSlider("ctrl-depth", "glass", "depth");
bindSlider("ctrl-glow", "glass", "glow");
bindSlider("ctrl-hue-cycle", "glass", "hueCycle");
bindSlider("ctrl-tex-op", "glass", "textureOpacity");
bindSlider("ctrl-opacity", "glass", "opacity", 100);
bindSlider("ctrl-rim", "glass", "rim");
bindSlider("ctrl-radius", "glass", "radius");
const hueEl = document.getElementById("ctrl-hue");
hueEl.addEventListener("vg:input", (e) => patchStorage("glass", { hue: e.detail.value, tint: Math.max(36, state?.glass?.tint ?? 10) }));
hueEl.addEventListener("vg:change", (e) => patchStorage("glass", { hue: e.detail.value, tint: Math.max(36, state?.glass?.tint ?? 10) }));
bindSlider("ctrl-dim", "glass", "wallpaperDim");
bindSlider("ctrl-wblur", "glass", "wallpaperBlur");
bindSlider("ctrl-csize", "newtab", "clockSize");

document.getElementById("ctrl-wallpaper").addEventListener("change", (e) => patchStorage("glass", { wallpaperUrl: e.target.value }));
document.getElementById("ctrl-video").addEventListener("change", (e) => patchStorage("glass", { videoUrl: e.target.value }));
document.getElementById("ctrl-greeting").addEventListener("change", (e) => patchStorage("newtab", { greeting: e.target.value }));
document.getElementById("ctrl-tab-title").addEventListener("change", (e) => patchStorage("newtab", { tabTitle: e.target.value }));
document.getElementById("ctrl-search-ph").addEventListener("change", (e) => patchStorage("newtab", { searchPlaceholder: e.target.value }));
document.getElementById("ctrl-panic-title").addEventListener("change", (e) => patchStorage("privacy", { panicTitle: e.target.value }));
document.getElementById("ctrl-linkedin").addEventListener("change", (e) => patchStorage("about", { linkedin: e.target.value }));

document.getElementById("ctrl-cursorglow").addEventListener("vg:change", (e) => patchStorage("fx", { cursorGlow: e.detail.checked }));
document.getElementById("ctrl-soundfx").addEventListener("vg:change", (e) => patchStorage("fx", { soundFx: e.detail.checked }));
document.getElementById("ctrl-smooth-anim").addEventListener("vg:change", (e) => patchStorage("glass", { smoothAnimations: e.detail.checked }));
document.getElementById("ctrl-show-clock").addEventListener("vg:change", (e) => patchStorage("newtab", { showClock: e.detail.checked }));
document.getElementById("ctrl-show-search").addEventListener("vg:change", (e) => patchStorage("newtab", { showSearch: e.detail.checked }));
document.getElementById("ctrl-24h").addEventListener("vg:change", (e) => patchStorage("newtab", { clock24h: e.detail.checked }));
document.getElementById("ctrl-seconds").addEventListener("vg:change", (e) => patchStorage("newtab", { showSeconds: e.detail.checked }));
document.getElementById("ctrl-dock").addEventListener("vg:change", (e) => patchStorage("newtab", { showDock: e.detail.checked }));
document.getElementById("ctrl-timer").addEventListener("vg:change", (e) => patchStorage("newtab", { showTimer: e.detail.checked }));
document.getElementById("ctrl-notes").addEventListener("vg:change", (e) => patchStorage("newtab", { showNotes: e.detail.checked }));
document.getElementById("ctrl-goal").addEventListener("vg:change", (e) => patchStorage("newtab", { showGoal: e.detail.checked }));
document.getElementById("ctrl-ambient").addEventListener("vg:change", (e) => patchStorage("newtab", { showAmbient: e.detail.checked }));
document.getElementById("ctrl-shield").addEventListener("vg:change", (e) => patchStorage("newtab", { showShield: e.detail.checked }));

document.getElementById("ctrl-updater-enabled").addEventListener("vg:change", async (e) => {
  if (e.detail.checked) {
    const granted = await chrome.permissions.request({ origins: ["https://api.github.com/*"] });
    if (!granted) { VGControls.setSwitch(e.target, false); return; }
    await patchStorage("updater", { enabled: true, status: "Enabled (ready)" });
  } else {
    await patchStorage("updater", { enabled: false, status: "Disabled" });
  }
});
document.getElementById("ctrl-updater-repo").addEventListener("change", (e) => patchStorage("updater", { repo: e.target.value.trim() }));
document.getElementById("ctrl-check-updates").addEventListener("click", async () => {
  const repo = document.getElementById("ctrl-updater-repo").value.trim();
  if (!repo) { document.getElementById("ctrl-updater-status").textContent = "Enter owner/repo"; return; }
  const granted = await chrome.permissions.request({ origins: ["https://api.github.com/*"] });
  if (!granted) return;
  await patchStorage("updater", { enabled: true, repo, status: "Checking..." });
  chrome.runtime.sendMessage({ type: "CHECK_UPDATES" });
});

document.getElementById("ctrl-skip-update").addEventListener("click", () => chrome.runtime.sendMessage({ type: "SKIP_UPDATE" }));

document.querySelectorAll("[data-save-slot]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const slot = btn.dataset.saveSlot;
    const snap = { glass: state.glass, newtab: state.newtab, fx: state.fx };
    await patchStorage("profiles", { [slot]: structuredClone(snap) });
    btn.textContent = "Saved";
    setTimeout(() => (btn.textContent = "Save"), 900);
  });
});
document.querySelectorAll("[data-load-slot]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const slot = btn.dataset.loadSlot;
    const p = state?.profiles?.[slot];
    if (!p) { btn.textContent = "Empty"; setTimeout(() => (btn.textContent = "Load"), 900); return; }
    await chrome.storage.local.set({ glass: p.glass, newtab: p.newtab, fx: p.fx });
  });
});

document.getElementById("export-profile").addEventListener("click", async () => {
  const data = await chrome.storage.local.get(null);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  a.download = "velvetglass-profile.json"; a.click();
});
const importFile = document.getElementById("import-profile-file");
document.getElementById("import-profile-btn").addEventListener("click", () => importFile.click());
importFile.addEventListener("change", async (e) => {
  const file = e.target.files?.[0]; if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    if (parsed && typeof parsed === "object" && parsed.glass) await chrome.storage.local.set(parsed);
  } catch { alert("Invalid VelvetGlass profile JSON."); }
});

function hslToRgb(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(255 * f(0)), Math.round(255 * f(8)), Math.round(255 * f(4))];
}
document.getElementById("export-chrome-theme").addEventListener("click", () => {
  const hue = state?.glass?.hue ?? 220;
  const themeJson = {
    manifest_version: 3, name: `VelvetGlass Theme (${hue}deg)`, version: "1.7.0",
    theme: { colors: { frame: hslToRgb(hue, 20, 6), frame_inactive: hslToRgb(hue, 18, 4), toolbar: hslToRgb(hue, 20, 10), tab_text: [243, 244, 246], tab_background_text: [156, 163, 175], bookmark_text: [229, 231, 235], omnibox_background: hslToRgb(hue, 22, 8), omnibox_text: [243, 244, 246], ntp_background: hslToRgb(hue, 20, 6), ntp_text: [243, 244, 246], button_background: hslToRgb(hue, 22, 20) } }
  };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(themeJson, null, 2)], { type: "application/json" }));
  a.download = "manifest.json"; a.click();
});
document.getElementById("reset-defaults").addEventListener("click", () => {
  if (confirm("Reset all VelvetGlass settings to defaults?")) chrome.runtime.sendMessage({ type: "RESET_DEFAULTS" });
});

(async () => {
  const [vidRec, musRec] = await Promise.all([
    VGMediaDB.load("wallpaperVideo").catch(() => null),
    VGMediaDB.load("musicTrack").catch(() => null)
  ]);
  if (vidRec?.blob) localVideoBlobUrl = URL.createObjectURL(vidRec.blob);
  if (musRec?.blob) localMusicBlobUrl = URL.createObjectURL(musRec.blob);

  const manifestVer = chrome.runtime?.getManifest?.().version || "1.7.0";
  const aboutVerEl = document.getElementById("about-version");
  if (aboutVerEl) aboutVerEl.textContent = `VelvetGlass v${manifestVer}`;

  state = await chrome.storage.local.get(null);
  renderAll();
  setInterval(updateClock, 1000);
  document.addEventListener("visibilitychange", () => {
    const vid = document.getElementById("bg-video");
    if (document.hidden) {
      if (canvasRaf) { cancelAnimationFrame(canvasRaf); canvasRaf = null; }
      if (vid && !vid.paused) vid.pause();
    } else {
      syncCanvasFx(state?.glass?.canvasPreset || "none", state?.glass?.hue ?? 220);
      if (vid && vid.src && !vid.classList.contains("hidden")) vid.play().catch(() => {});
    }
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    for (const [k, { newValue }] of Object.entries(changes)) state[k] = newValue;
    renderAll();
  });

  // Daily Focus Pill
  document.getElementById("ctrl-show-focus").addEventListener("vg:change", (e) => patchStorage("newtab", { showFocus: e.detail.checked }));
  document.getElementById("focus-input").addEventListener("change", (e) => {
    const cur = state?.newtab?.dailyFocus || { text: "", done: false, streak: 0, lastDate: "" };
    patchStorage("newtab", { dailyFocus: { ...cur, text: e.target.value.trim() } });
  });
  document.getElementById("focus-check").addEventListener("click", () => {
    const cur = state?.newtab?.dailyFocus || { text: "", done: false, streak: 0, lastDate: "" };
    const today = new Date().toISOString().slice(0, 10);
    const nextDone = !cur.done;
    let streak = cur.streak || 0;
    let lastDate = cur.lastDate || "";
    if (nextDone && lastDate !== today) { streak += 1; lastDate = today; }
    patchStorage("newtab", { dailyFocus: { ...cur, done: nextDone, streak, lastDate } });
  });

  // Share Codes (vg1:...), Flex Snapshot PNG, and Sync
  const setShareMsg = (m) => { const el = document.getElementById("share-status"); if (el) el.textContent = m; };
  document.getElementById("share-code-btn").addEventListener("click", async () => {
    const code = VGShare.encode(state?.glass, state?.newtab?.cardStyle);
    await navigator.clipboard?.writeText(code).catch(() => {});
    setShareMsg("Copied vg1 share code to clipboard!");
  });
  document.getElementById("import-code-btn").addEventListener("click", async () => {
    const raw = prompt("Paste a VelvetGlass share code (vg1:...):");
    if (!raw) return;
    try {
      const res = VGShare.decode(raw);
      if (!res) { setShareMsg("Invalid vg1 share code."); return; }
      await patchStorage("glass", res.glass);
      if (Object.keys(res.cardStyle).length) await patchStorage("newtab", { cardStyle: res.cardStyle });
      setShareMsg("Theme imported!");
    } catch { setShareMsg("Could not decode share code."); }
  });
  document.getElementById("flex-setup-btn").addEventListener("click", () => {
    const fname = VGShare.exportSnapshot(state) || "velvetglass-setup.png";
    setShareMsg(`Downloaded ${fname}!`);
  });
  document.getElementById("ctrl-sync-enabled").addEventListener("vg:change", async (e) => {
    await chrome.storage.local.set({ syncEnabled: e.detail.checked });
    if (e.detail.checked && chrome.storage?.sync) {
      chrome.storage.sync.set({ vg_sync: { glass: state.glass, keybinds: state.keybinds } }).catch(() => {});
      setShareMsg("Synced theme & keybinds to your browser profile.");
    }
  });

  // Onboarding Wizard
  let obStep = 1;
  const obModal = document.getElementById("onboarding-modal");
  const showObStep = (n) => {
    obStep = n;
    [1, 2, 3].forEach((i) => document.getElementById(`ob-step-${i}`).classList.toggle("hidden", i !== n));
    document.getElementById("ob-prev").classList.toggle("hidden", n === 1);
    document.getElementById("ob-next").textContent = n === 3 ? "Start Using VelvetGlass" : "Next";
  };
  const finishOb = () => { obModal.classList.add("hidden"); patchStorage("newtab", { onboarded: true }); };
  document.getElementById("ob-skip").addEventListener("click", finishOb);
  document.getElementById("ob-prev").addEventListener("click", () => showObStep(Math.max(1, obStep - 1)));
  document.getElementById("ob-next").addEventListener("click", () => (obStep < 3 ? showObStep(obStep + 1) : finishOb()));
  document.querySelectorAll("[data-ob-preset]").forEach((b) => {
    b.addEventListener("click", () => patchStorage("glass", VGPresets.presetPatch(b.dataset.obPreset)));
  });
  document.getElementById("ob-stream-safe").addEventListener("vg:change", (e) => patchStorage("privacy", { streamSafeMode: e.detail.checked }));
  document.getElementById("ob-privacy-blur").addEventListener("vg:change", (e) => patchStorage("modules", { privacyBlur: e.detail.checked }));
  document.getElementById("replay-onboarding-btn").addEventListener("click", () => {
    document.getElementById("about-modal").classList.add("hidden");
    showObStep(1);
    obModal.classList.remove("hidden");
  });
})();
