window.VelvetGlass = window.VelvetGlass || {
  state: null,
  handlers: [],
  autoPanicDismissed: false,

  onStateChange(fn) {
    this.handlers.push(fn);
    if (this.state) fn(this.state);
  },

  applyTokens(glass) {
    const rootEl = document.documentElement;
    const root = rootEl.style;
    root.setProperty("--vg-hue", String(glass?.hue ?? 220));
    root.setProperty("--vg-blur", `${glass?.blur ?? 20}px`);
    root.setProperty("--vg-opacity", String(glass?.opacity ?? 0.72));
    root.setProperty("--vg-rim", String((glass?.rim ?? 14) / 100));
    root.setProperty("--vg-radius", `${glass?.radius ?? 16}px`);
    root.setProperty("--vg-sat", `${glass?.saturation ?? 140}%`);
    root.setProperty("--vg-glow", String(((glass?.glow ?? 0) / 100) * 0.45));
    root.setProperty("--vg-tex-op", String(Math.max(0, Math.min(100, Number(glass?.textureOpacity ?? 30))) / 100));
    // Texture + glass type for VelvetGlass UI injected into pages (palette, widgets)
    rootEl.setAttribute("data-vg-glass", glass?.glassType || "frosted");
    rootEl.setAttribute("data-vg-texture", glass?.texture || "none");
  },

  isAutoPanicHost(privacy) {
    if (!privacy?.streamSafeMode || this.autoPanicDismissed) return false;
    const host = location.hostname.toLowerCase();
    const list = Array.isArray(privacy.autoPanicDomains) ? privacy.autoPanicDomains : [];
    return list.some((d) => d && host.includes(d.toLowerCase().trim()));
  },

  applyPanicOverlay(state) {
    const manualPanic = Boolean(state?.panicMode);
    const autoPanic = this.isAutoPanicHost(state?.privacy);
    const active = manualPanic || autoPanic;

    let overlay = document.getElementById("vg-panic-overlay");
    if (active) {
      if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "vg-panic-overlay";
        const title = state?.privacy?.panicTitle || "Screen Protected";
        const sub = state?.privacy?.panicSubtitle || "Sensitive content & widgets are veiled. Press Alt+Shift+P or click below to resume.";
        overlay.innerHTML = `
          <span class="vg-panic-pill">${manualPanic ? "VelvetGlass Panic Active" : "Auto-Panic: Sensitive Domain"}</span>
          <h2>${title}</h2>
          <p>${sub}</p>
          <button id="vg-panic-unblur" type="button">${manualPanic ? "Disable Panic Mode" : "Reveal This Tab"}</button>
        `;
        document.documentElement.appendChild(overlay);
        overlay.querySelector("#vg-panic-unblur").addEventListener("click", () => {
          if (manualPanic) {
            chrome.storage.local.set({ panicMode: false });
          } else {
            this.autoPanicDismissed = true;
            this.applyPanicOverlay(this.state);
          }
        });
      }
    } else if (overlay) {
      overlay.remove();
    }
  },

  async init() {
    const data = await chrome.storage.local.get(null);
    this.state = data;
    this.applyTokens(data.glass);
    this.applyPanicOverlay(data);
    this.handlers.forEach((fn) => fn(this.state));

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      for (const [k, { newValue }] of Object.entries(changes)) {
        this.state[k] = newValue;
      }
      this.applyTokens(this.state.glass);
      this.applyPanicOverlay(this.state);
      this.handlers.forEach((fn) => fn(this.state));
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Alt" && this.state?.privacy?.altToPeek) {
        document.documentElement.classList.add("vg-alt-peek");
      }
    });
    window.addEventListener("keyup", (e) => {
      if (e.key === "Alt") {
        document.documentElement.classList.remove("vg-alt-peek");
      }
    });
  }
};

window.VelvetGlass.init();
