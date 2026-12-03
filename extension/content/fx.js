(() => {
  let fxState = {
    clickFx: "ripple",
    cursorGlow: true,
    cursorStyle: "default",
    cursorSize: 18,
    cursorScope: "all",
    cursorPages: [],
    cursorImageUrl: "",
    soundFx: false,
    soundVolume: 35
  };
  let glowEl = null;
  let cursorEl = null;
  let audioCtx = null;

  function playGlassTap() {
    if (!fxState.soundFx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(680, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(320, audioCtx.currentTime + 0.055);
      const vol = Math.max(0.01, ((fxState.soundVolume ?? 35) / 100) * 0.12);
      gain.gain.setValueAtTime(vol, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.06);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.065);
    } catch {
      // ignore autoplay blocks
    }
  }

  function spawnClickFx(x, y) {
    const mode = fxState.clickFx || "ripple";
    if (mode === "none") return;

    if (mode === "ripple" || mode === "ring" || mode === "crosshair") {
      const el = document.createElement("div");
      el.className = `vg-click-${mode}`;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      document.documentElement.appendChild(el);
      setTimeout(() => el.remove(), 520);
      return;
    }

    if (mode === "spark") {
      for (let i = 0; i < 8; i++) {
        const p = document.createElement("div");
        p.className = "vg-click-spark";
        const angle = (Math.PI * 2 * i) / 8 + (Math.random() * 0.3 - 0.15);
        const dist = 22 + Math.random() * 20;
        p.style.left = `${x}px`;
        p.style.top = `${y}px`;
        p.style.setProperty("--tx", `${Math.cos(angle) * dist}px`);
        p.style.setProperty("--ty", `${Math.sin(angle) * dist}px`);
        document.documentElement.appendChild(p);
        setTimeout(() => p.remove(), 460);
      }
    }
  }

  function isCursorEnabledHere() {
    const style = fxState.cursorStyle || "default";
    if (style === "default") return false;
    const scope = fxState.cursorScope || "all";
    const isExtPage = location.protocol === "chrome-extension:";
    if (scope === "newtab") return isExtPage;
    if (scope === "pages") {
      if (isExtPage) return true;
      const host = location.hostname.toLowerCase();
      const pages = Array.isArray(fxState.cursorPages) ? fxState.cursorPages : [];
      return pages.some((p) => p && host.includes(String(p).toLowerCase().trim()));
    }
    return true;
  }

  function syncCursor() {
    const root = document.documentElement;
    const active = isCursorEnabledHere();
    const style = fxState.cursorStyle || "default";
    const size = Number(fxState.cursorSize || 18);

    root.classList.remove("vg-custom-cursor");
    root.style.removeProperty("--vg-cursor-img");

    if (!active) {
      if (cursorEl) { cursorEl.remove(); cursorEl = null; }
      return;
    }

    if (style === "custom" && fxState.cursorImageUrl?.trim()) {
      if (cursorEl) { cursorEl.remove(); cursorEl = null; }
      root.style.setProperty("--vg-cursor-img", `url("${fxState.cursorImageUrl.trim()}") 8 8, auto`);
      root.classList.add("vg-custom-cursor-img");
      return;
    }

    root.classList.remove("vg-custom-cursor-img");
    root.classList.add("vg-custom-cursor");

    if (!cursorEl) {
      cursorEl = document.createElement("div");
      cursorEl.id = "vg-custom-cursor";
      document.documentElement.appendChild(cursorEl);
    }
    cursorEl.className = `vg-cur-${style}`;
    cursorEl.style.setProperty("--vg-cur-size", `${size}px`);
  }

  function syncGlow() {
    if (fxState.cursorGlow) {
      if (!glowEl) {
        glowEl = document.createElement("div");
        glowEl.id = "vg-cursor-glow";
        document.documentElement.appendChild(glowEl);
      }
    } else if (glowEl) {
      glowEl.remove();
      glowEl = null;
    }
  }

  window.addEventListener("pointerdown", (e) => {
    spawnClickFx(e.clientX, e.clientY);
    playGlassTap();
    if (cursorEl) cursorEl.classList.add("pressed");
  }, { passive: true });

  window.addEventListener("pointerup", () => {
    if (cursorEl) cursorEl.classList.remove("pressed");
  }, { passive: true });

  window.addEventListener("pointermove", (e) => {
    if (glowEl) glowEl.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
    if (cursorEl) {
      cursorEl.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      const interactive = e.target?.closest?.("a, button, input, textarea, select, [role='button'], [role='switch']");
      cursorEl.classList.toggle("hovering", Boolean(interactive));
    }
  }, { passive: true });

  // Never hide the native cursor while a page element (e.g. a YouTube player) is fullscreen:
  // our cursor element lives outside the fullscreen subtree and would be invisible.
  document.addEventListener("fullscreenchange", () => {
    document.documentElement.classList.toggle("vg-fs", Boolean(document.fullscreenElement));
  });

  const applyFx = (fx) => {
    fxState = { ...fxState, ...(fx || {}) };
    syncGlow();
    syncCursor();
  };

  if (window.VelvetGlass?.onStateChange) {
    window.VelvetGlass.onStateChange((state) => applyFx(state?.fx));
  } else {
    chrome.storage.local.get("fx").then(({ fx }) => applyFx(fx));
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes.fx?.newValue) applyFx(changes.fx.newValue);
    });
  }
})();
