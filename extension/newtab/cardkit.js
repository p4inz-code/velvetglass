/* VelvetGlass — Card Kit: per-card size, drag-resize and style customisation.
   Config lives in storage: newtab.cardStyle[cardId] = { span, h, w, hue, opacity, radius, glow, blur, tex }.
   Depends on globals from newtab.js: state, patchStorage, VGControls, VGPresets. */
window.VGCardKit = (() => {
  const SIZE_PRESETS = {
    s:    { label: "S",    span: 1, h: 0 },
    m:    { label: "M",    span: 1, h: 230 },
    l:    { label: "L",    span: 2, h: 280 },
    wide: { label: "Wide", span: 3, h: 0 },
    tall: { label: "Tall", span: 1, h: 440 }
  };

  let pop = null;
  let popFor = null;

  const styles = () => (state?.newtab?.cardStyle || {});
  const isFree = () => state?.newtab?.layoutMode === "freeform";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function gridInfo(grid) {
    const cols = getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean);
    const gap = parseFloat(getComputedStyle(grid).columnGap) || 16;
    const colW = parseFloat(cols[0]) || 280;
    return { count: Math.max(1, cols.length), gap, colW };
  }

  function applyStyle(card) {
    const id = card.dataset.widget;
    const cfg = styles()[id] || {};
    const grid = card.parentElement;
    const free = isFree();

    // size
    card.style.gridColumn = "";
    card.style.minHeight = "";
    card.style.height = "";
    card.style.width = "";
    card.classList.toggle("is-sized", Boolean(cfg.h || cfg.span > 1 || cfg.w));
    if (free) {
      if (cfg.w) card.style.width = `${cfg.w}px`;
      if (cfg.h) card.style.height = `${cfg.h}px`;
    } else {
      if (cfg.span > 1 && grid) card.style.gridColumn = `span ${Math.min(cfg.span, gridInfo(grid).count)}`;
      if (cfg.h) card.style.minHeight = `${cfg.h}px`;
    }

    // look
    const custom = cfg.hue != null || cfg.opacity != null || cfg.glow != null;
    card.classList.toggle("vg-card-custom", custom);
    const set = (name, val) => (val == null ? card.style.removeProperty(name) : card.style.setProperty(name, String(val)));
    set("--vg-hue", cfg.hue ?? null);
    set("--vg-tint", cfg.hue != null ? `${Math.max(55, Number(state?.glass?.tint ?? 10))}%` : null);
    set("--vg-opacity", cfg.opacity != null ? cfg.opacity / 100 : null);
    set("--vg-glow", cfg.glow != null ? cfg.glow / 100 : null);
    set("--vg-radius", cfg.radius != null ? `${cfg.radius}px` : null);
    set("--vg-blur", cfg.blur != null ? `${cfg.blur}px` : null);
    if (cfg.tex) { card.dataset.cardTex = cfg.tex; card.style.setProperty("--vg-tex-op", String(Math.max(0.45, Number(state?.glass?.textureOpacity ?? 30) / 100))); }
    else { delete card.dataset.cardTex; card.style.removeProperty("--vg-tex-op"); }
  }

  async function save(id, patch, { replace = false } = {}) {
    const all = { ...styles() };
    const next = replace ? patch : { ...(all[id] || {}), ...patch };
    Object.keys(next).forEach((k) => (next[k] == null || next[k] === "") && delete next[k]);
    if (Object.keys(next).length) all[id] = next; else delete all[id];
    await patchStorage("newtab", { cardStyle: all });
  }

  // ---------- resize handle ----------
  function wireResize(card) {
    if (card.querySelector(".card-resize")) return;
    const h = document.createElement("div");
    h.className = "card-resize";
    h.title = "Drag to resize";
    h.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12"><path d="M11 5L5 11M11 8L8 11" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" fill="none"/></svg>';
    card.appendChild(h);

    h.addEventListener("pointerdown", (e) => {
      e.preventDefault(); e.stopPropagation();
      h.setPointerCapture(e.pointerId);
      const grid = card.parentElement;
      const free = isFree();
      const rect = card.getBoundingClientRect();
      const sx = e.clientX, sy = e.clientY;
      const info = gridInfo(grid);
      const wasDraggable = card.draggable;
      card.draggable = false;
      card.classList.add("resizing");
      let result = {};

      const move = (ev) => {
        const w = Math.max(220, rect.width + (ev.clientX - sx));
        const hh = Math.max(110, rect.height + (ev.clientY - sy));
        if (free) {
          card.style.width = `${Math.round(w)}px`; card.style.height = `${Math.round(hh)}px`;
          result = { w: Math.round(w), h: Math.round(hh), span: null };
        } else {
          const span = clamp(Math.round((w + info.gap) / (info.colW + info.gap)), 1, info.count);
          card.style.gridColumn = `span ${span}`; card.style.minHeight = `${Math.round(hh)}px`;
          result = { span, h: Math.round(hh), w: null };
        }
        card.classList.add("is-sized");
      };
      const up = async () => {
        h.removeEventListener("pointermove", move);
        h.removeEventListener("pointerup", up);
        card.classList.remove("resizing");
        card.draggable = wasDraggable;
        if (result.h) await save(card.dataset.widget, result);
      };
      h.addEventListener("pointermove", move);
      h.addEventListener("pointerup", up);
    });

    h.addEventListener("dblclick", () => save(card.dataset.widget, { span: null, h: null, w: null }));
  }

  // ---------- gear button ----------
  function wireGear(card) {
    const head = card.querySelector(".widget-head");
    const group = head?.lastElementChild;
    if (!group || group.querySelector(".card-gear")) return;
    const g = document.createElement("button");
    g.type = "button";
    g.className = "card-gear";
    g.title = "Customize this card";
    g.textContent = "⚙";
    g.addEventListener("click", (e) => { e.stopPropagation(); togglePopover(card, g); });
    group.insertBefore(g, group.firstChild);
  }

  // ---------- popover ----------
  function closePopover() { if (pop) { pop.remove(); pop = null; popFor = null; } }

  function row(label, controlHtml, valId) {
    return `<div class="cp-row"><label>${label}${valId ? ` <span id="${valId}"></span>` : ""}</label>${controlHtml}</div>`;
  }

  function togglePopover(card, anchor) {
    if (pop && popFor === card.dataset.widget) { closePopover(); return; }
    closePopover();
    const id = card.dataset.widget;
    const cfg = styles()[id] || {};
    const glass = state?.glass || {};

    pop = document.createElement("div");
    pop.className = "vg-liquid-card card-pop";
    popFor = id;
    const texOpts = JSON.stringify([{ value: "", label: "Match theme" }, ...Object.entries(VGPresets.TEXTURES).map(([value, label]) => ({ value, label }))]);
    pop.innerHTML = `
      <div class="cp-head"><strong>Customize card</strong><button type="button" class="card-remove cp-close" title="Close">×</button></div>
      <div class="cp-row"><label>Size</label><div class="cp-sizes">${Object.entries(SIZE_PRESETS).map(([k, v]) => `<button type="button" class="glass-btn small" data-size="${k}">${v.label}</button>`).join("")}</div></div>
      ${row("Card Hue", '<div class="vg-slider" id="cp-hue" data-min="0" data-max="360" data-value="' + (cfg.hue ?? glass.hue ?? 220) + '"></div>', "cp-hue-val")}
      ${row("Glass Opacity", '<div class="vg-slider" id="cp-opacity" data-min="20" data-max="95" data-value="' + (cfg.opacity ?? Math.round((glass.opacity ?? 0.72) * 100)) + '"></div>', "cp-opacity-val")}
      ${row("Blur", '<div class="vg-slider" id="cp-blur" data-min="0" data-max="44" data-value="' + (cfg.blur ?? glass.blur ?? 20) + '"></div>', "cp-blur-val")}
      ${row("Corner Radius", '<div class="vg-slider" id="cp-radius" data-min="0" data-max="44" data-value="' + (cfg.radius ?? glass.radius ?? 16) + '"></div>', "cp-radius-val")}
      ${row("Neon Glow", '<div class="vg-slider" id="cp-glow" data-min="0" data-max="100" data-value="' + (cfg.glow ?? glass.glow ?? 0) + '"></div>', "cp-glow-val")}
      ${row("Texture", `<div class="vg-select" id="cp-tex" data-value="${cfg.tex || ""}" data-options='${texOpts}'></div>`)}
      <div class="cp-actions"><button type="button" class="glass-btn small" id="cp-reset-color">Reset look</button><button type="button" class="glass-btn small" id="cp-reset-all">Reset all</button></div>
      <div class="cp-hint">Tip: drag the ◢ corner to resize · double-click it to reset size</div>`;
    document.body.appendChild(pop);
    VGControls.initAll(pop);

    state.newtab = state.newtab || {};
    state.newtab.cardStyle = state.newtab.cardStyle || {};
    const val = (sel, t) => { const el = pop.querySelector(sel); if (el) el.textContent = t; };
    const bind = (sliderId, key, fmt) => {
      const el = pop.querySelector(sliderId);
      val(sliderId + "-val", cfg[key] != null ? fmt(cfg[key]) : "theme");
      const live = (v) => {
        val(sliderId + "-val", fmt(v));
        state.newtab.cardStyle[id] = { ...(state.newtab.cardStyle[id] || {}), [key]: v };
        applyStyle(card);
      };
      el.addEventListener("vg:input", (e) => live(e.detail.value));
      el.addEventListener("vg:change", (e) => save(id, { [key]: e.detail.value }));
    };
    bind("#cp-hue", "hue", (v) => `${v}°`);
    bind("#cp-opacity", "opacity", (v) => `${v}%`);
    bind("#cp-blur", "blur", (v) => `${v}px`);
    bind("#cp-radius", "radius", (v) => `${v}px`);
    bind("#cp-glow", "glow", (v) => `${v}%`);

    pop.querySelectorAll("[data-size]").forEach((b) => b.addEventListener("click", () => {
      const p = SIZE_PRESETS[b.dataset.size];
      save(id, isFree() ? { w: 288 * p.span + (p.span - 1) * 16, h: p.h || null, span: null } : { span: p.span > 1 ? p.span : null, h: p.h || null, w: null });
    }));
    pop.querySelector("#cp-tex").addEventListener("vg:change", (e) => save(id, { tex: e.detail.value || null }));
    pop.querySelector("#cp-reset-color").addEventListener("click", async () => { const c = { ...(styles()[id] || {}) }; ["hue", "opacity", "blur", "radius", "glow", "tex"].forEach((k) => delete c[k]); await save(id, c, { replace: true }); closePopover(); });
    pop.querySelector("#cp-reset-all").addEventListener("click", async () => { await save(id, {}, { replace: true }); closePopover(); });
    pop.querySelector(".cp-close").addEventListener("click", closePopover);

    // position next to the card, kept inside the viewport
    const a = anchor.getBoundingClientRect();
    const w = 280;
    const left = clamp(a.right - w, 8, window.innerWidth - w - 8);
    const top = clamp(a.bottom + 8, 8, Math.max(8, window.innerHeight - pop.offsetHeight - 8));
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  }

  document.addEventListener("pointerdown", (e) => {
    if (pop && !pop.contains(e.target) && !e.target.closest(".card-gear")) closePopover();
  });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") closePopover(); });

  function apply() {
    document.querySelectorAll("#widgets-grid .widget-card").forEach((card) => {
      wireResize(card);
      wireGear(card);
      applyStyle(card);
    });
  }

  return { apply, closePopover, resetAll: () => patchStorage("newtab", { cardStyle: {} }) };
})();
