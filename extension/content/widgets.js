(() => {
  let timerInterval = null;

  function formatTime(sec) {
    const h = String(Math.floor(sec / 3600)).padStart(2, "0");
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${h}:${m}:${s}`;
  }

  function makeDraggable(el, header, widgetKey) {
    let startX = 0, startY = 0, origX = 0, origY = 0;

    header.addEventListener("mousedown", (e) => {
      e.preventDefault();
      startX = e.clientX;
      startY = e.clientY;
      origX = parseInt(el.style.left || "24", 10);
      origY = parseInt(el.style.top || "24", 10);

      const onMove = (ev) => {
        el.style.left = `${Math.max(8, origX + (ev.clientX - startX))}px`;
        el.style.top = `${Math.max(8, origY + (ev.clientY - startY))}px`;
      };

      const onUp = async () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
        const { widgets } = await chrome.storage.local.get("widgets");
        if (widgets?.[widgetKey]) {
          widgets[widgetKey].x = parseInt(el.style.left, 10);
          widgets[widgetKey].y = parseInt(el.style.top, 10);
          await chrome.storage.local.set({ widgets });
        }
      };

      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    });
  }

  function renderTimerWidget(state) {
    const show = Boolean(state?.modules?.timerWidget) && !state?.panicMode;
    let el = document.getElementById("vg-widget-timer");
    if (!show) {
      if (el) el.remove();
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }
      return;
    }

    const cfg = state.widgets?.timer || { x: 24, y: 24, elapsedSec: 0, running: false };
    if (!el) {
      el = document.createElement("div");
      el.id = "vg-widget-timer";
      el.className = "vg-widget vg-liquid-card";
      el.style.left = `${cfg.x}px`;
      el.style.top = `${cfg.y}px`;
      el.innerHTML = `
        <div class="vg-widget-header"><span>Session Timer</span><span>⋮⋮</span></div>
        <div class="vg-widget-body">
          <div class="vg-timer-display" id="vg-timer-val">00:00:00</div>
          <div class="vg-btn-row">
            <button class="vg-btn" id="vg-timer-toggle" type="button">Start</button>
            <button class="vg-btn" id="vg-timer-reset" type="button">Reset</button>
          </div>
        </div>
      `;
      document.documentElement.appendChild(el);
      makeDraggable(el, el.querySelector(".vg-widget-header"), "timer");

      el.querySelector("#vg-timer-toggle").addEventListener("click", async () => {
        const { widgets } = await chrome.storage.local.get("widgets");
        widgets.timer.running = !widgets.timer.running;
        await chrome.storage.local.set({ widgets });
      });

      el.querySelector("#vg-timer-reset").addEventListener("click", async () => {
        const { widgets } = await chrome.storage.local.get("widgets");
        widgets.timer.running = false;
        widgets.timer.elapsedSec = 0;
        await chrome.storage.local.set({ widgets });
      });
    }

    el.querySelector("#vg-timer-val").textContent = formatTime(cfg.elapsedSec || 0);
    el.querySelector("#vg-timer-toggle").textContent = cfg.running ? "Pause" : "Start";

    if (timerInterval) clearInterval(timerInterval);
    if (cfg.running) {
      timerInterval = setInterval(async () => {
        const { widgets } = await chrome.storage.local.get("widgets");
        if (widgets?.timer?.running) {
          widgets.timer.elapsedSec = (widgets.timer.elapsedSec || 0) + 1;
          await chrome.storage.local.set({ widgets });
        }
      }, 1000);
    }
  }

  function renderNotesWidget(state) {
    const show = Boolean(state?.modules?.notesWidget) && !state?.panicMode;
    let el = document.getElementById("vg-widget-notes");
    if (!show) {
      if (el) el.remove();
      return;
    }

    const cfg = state.widgets?.notes || { x: 24, y: 165, text: "" };
    if (!el) {
      el = document.createElement("div");
      el.id = "vg-widget-notes";
      el.className = "vg-widget vg-liquid-card";
      el.style.left = `${cfg.x}px`;
      el.style.top = `${cfg.y}px`;
      el.innerHTML = `
        <div class="vg-widget-header"><span>Notes</span><span>⋮⋮</span></div>
        <div class="vg-widget-body">
          <textarea class="vg-notes-area" id="vg-notes-input" placeholder="Stream notes..."></textarea>
        </div>
      `;
      document.documentElement.appendChild(el);
      makeDraggable(el, el.querySelector(".vg-widget-header"), "notes");

      const textarea = el.querySelector("#vg-notes-input");
      let saveTimer = null;
      textarea.addEventListener("input", () => {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(async () => {
          const { widgets } = await chrome.storage.local.get("widgets");
          widgets.notes.text = textarea.value;
          await chrome.storage.local.set({ widgets });
        }, 250);
      });
    }

    const textarea = el.querySelector("#vg-notes-input");
    if (document.activeElement !== textarea && textarea.value !== (cfg.text || "")) {
      textarea.value = cfg.text || "";
    }
  }

  window.VelvetGlass.onStateChange((state) => {
    renderTimerWidget(state);
    renderNotesWidget(state);
  });
})();
