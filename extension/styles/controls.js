/* VelvetGlass — Custom UI Controls (Zero native <select>, <input type=range>, or <input type=checkbox>) */
window.VGControls = {
  initSwitches(root = document) {
    root.querySelectorAll("button.vg-switch").forEach((btn) => {
      if (btn.dataset.vgBound) return;
      btn.dataset.vgBound = "1";
      btn.setAttribute("role", "switch");
      if (!btn.hasAttribute("aria-checked")) btn.setAttribute("aria-checked", "false");
      btn.addEventListener("click", () => {
        const next = btn.getAttribute("aria-checked") !== "true";
        btn.setAttribute("aria-checked", String(next));
        btn.dispatchEvent(new CustomEvent("vg:change", { detail: { checked: next } }));
      });
    });
  },

  setSwitch(el, checked) {
    if (!el) return;
    el.setAttribute("aria-checked", String(Boolean(checked)));
  },

  getSwitch(el) {
    return el?.getAttribute("aria-checked") === "true";
  },

  initSliders(root = document) {
    root.querySelectorAll(".vg-slider").forEach((el) => {
      if (el.dataset.vgBound) return;
      el.dataset.vgBound = "1";
      el.innerHTML = `<div class="vg-slider-track"><div class="vg-slider-fill"></div></div><div class="vg-slider-thumb"></div>`;

      const min = Number(el.dataset.min ?? 0);
      const max = Number(el.dataset.max ?? 100);

      const updateFromClientX = (clientX, commit) => {
        const rect = el.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
        const val = Math.round(min + ratio * (max - min));
        this.setSlider(el, val);
        el.dispatchEvent(new CustomEvent(commit ? "vg:change" : "vg:input", { detail: { value: val } }));
      };

      el.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        el.classList.add("dragging");
        updateFromClientX(e.clientX, false);

        const onMove = (ev) => updateFromClientX(ev.clientX, false);
        const onUp = (ev) => {
          el.classList.remove("dragging");
          updateFromClientX(ev.clientX, true);
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
      });

      this.setSlider(el, Number(el.dataset.value ?? min));
    });
  },

  setSlider(el, value) {
    if (!el) return;
    const min = Number(el.dataset.min ?? 0);
    const max = Number(el.dataset.max ?? 100);
    const clamped = Math.max(min, Math.min(max, Number(value)));
    const pct = ((clamped - min) / Math.max(1, max - min)) * 100;
    el.dataset.value = String(clamped);
    const fill = el.querySelector(".vg-slider-fill");
    const thumb = el.querySelector(".vg-slider-thumb");
    if (fill) fill.style.width = `${pct}%`;
    if (thumb) thumb.style.left = `${pct}%`;
  },

  initSelects(root = document) {
    root.querySelectorAll(".vg-select").forEach((wrap) => {
      if (wrap.dataset.vgBound) return;
      wrap.dataset.vgBound = "1";
      const opts = JSON.parse(wrap.dataset.options || "[]");
      const current = wrap.dataset.value || opts[0]?.value || "";
      const currentLabel = opts.find((o) => o.value === current)?.label || current;

      wrap.innerHTML = `
        <button type="button" class="vg-select-trigger">
          <span class="vg-select-label">${currentLabel}</span>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        <div class="vg-select-menu">
          ${opts.map((o) => `<button type="button" class="vg-select-opt ${o.value === current ? "active" : ""}" data-val="${o.value}">${o.label}</button>`).join("")}
        </div>
      `;

      const trigger = wrap.querySelector(".vg-select-trigger");
      trigger.addEventListener("click", (e) => {
        e.stopPropagation();
        document.querySelectorAll(".vg-select.open").forEach((other) => {
          if (other !== wrap) other.classList.remove("open");
        });
        wrap.classList.toggle("open");
      });

      wrap.querySelectorAll(".vg-select-opt").forEach((optBtn) => {
        optBtn.addEventListener("click", () => {
          this.setSelect(wrap, optBtn.dataset.val);
          wrap.classList.remove("open");
          wrap.dispatchEvent(new CustomEvent("vg:change", { detail: { value: optBtn.dataset.val } }));
        });
      });
    });

    if (!window._vgSelectGlobalClose) {
      window._vgSelectGlobalClose = true;
      document.addEventListener("click", () => {
        document.querySelectorAll(".vg-select.open").forEach((w) => w.classList.remove("open"));
      });
    }
  },

  setSelect(wrap, value) {
    if (!wrap) return;
    wrap.dataset.value = value;
    const labelEl = wrap.querySelector(".vg-select-label");
    wrap.querySelectorAll(".vg-select-opt").forEach((btn) => {
      const match = btn.dataset.val === value;
      btn.classList.toggle("active", match);
      if (match && labelEl) labelEl.textContent = btn.textContent;
    });
  },

  initAll(root = document) {
    this.initSwitches(root);
    this.initSliders(root);
    this.initSelects(root);
  }
};
