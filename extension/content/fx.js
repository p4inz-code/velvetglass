(() => {
  let fxState = { clickFx: "ripple", cursorGlow: true, soundFx: false, soundVolume: 35 };
  let glowEl = null;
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
  }, { passive: true });

  window.addEventListener("pointermove", (e) => {
    if (!glowEl) return;
    glowEl.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
  }, { passive: true });

  if (window.VelvetGlass?.onStateChange) {
    window.VelvetGlass.onStateChange((state) => {
      fxState = { ...fxState, ...(state?.fx || {}) };
      syncGlow();
    });
  } else {
    chrome.storage.local.get("fx").then(({ fx }) => {
      if (fx) fxState = { ...fxState, ...fx };
      syncGlow();
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes.fx?.newValue) {
        fxState = { ...fxState, ...changes.fx.newValue };
        syncGlow();
      }
    });
  }
})();
