(() => {
  let modal = null;
  let allTabs = [];

  function closePalette() {
    if (modal) {
      modal.remove();
      modal = null;
    }
  }

  async function openPalette() {
    if (modal) {
      closePalette();
      return;
    }

    const res = await chrome.runtime.sendMessage({ type: "GET_TABS" }).catch(() => ({ tabs: [] }));
    allTabs = res?.tabs || [];

    modal = document.createElement("div");
    modal.id = "vg-palette-backdrop";
    modal.innerHTML = `
      <div class="vg-liquid-card vg-palette-box" role="dialog" aria-label="VelvetGlass Command Palette">
        <input id="vg-palette-input" type="text" placeholder="Search open tabs or commands (Panic, Global Glass, New Tab)..." autocomplete="off" />
        <div class="vg-palette-list" id="vg-palette-list"></div>
      </div>
    `;
    document.documentElement.appendChild(modal);

    const input = modal.querySelector("#vg-palette-input");
    const list = modal.querySelector("#vg-palette-list");

    const actions = [
      { label: "Toggle Picture-in-Picture (PiP)", hint: "Video", run: async () => {
        if (document.pictureInPictureElement) {
          await document.exitPictureInPicture().catch(() => {});
        } else {
          const v = Array.from(document.querySelectorAll("video")).find((el) => el.readyState >= 2 && el.videoWidth > 0);
          if (v) await v.requestPictureInPicture().catch(() => {});
        }
      }},
      { label: "Toggle Panic Veil", hint: "Alt+Shift+P", run: async () => {
        const { panicMode } = await chrome.storage.local.get("panicMode");
        await chrome.storage.local.set({ panicMode: !panicMode });
      }},
      { label: "Toggle Global Purple Glass", hint: "Surface", run: async () => {
        const { glass } = await chrome.storage.local.get("glass");
        await chrome.storage.local.set({ glass: { ...glass, globalReskin: !glass?.globalReskin } });
      }},
      { label: "Open VelvetGlass New Tab", hint: "Workspace", run: () => chrome.runtime.sendMessage({ type: "OPEN_NEWTAB" }) }
    ];

    function render(q) {
      const query = (q || "").toLowerCase().trim();
      list.innerHTML = "";

      actions
        .filter((a) => !query || a.label.toLowerCase().includes(query))
        .forEach((a) => {
          const row = document.createElement("button");
          row.type = "button";
          row.className = "vg-palette-item";
          row.innerHTML = `<span>${a.label}</span><span class="vg-palette-hint">${a.hint}</span>`;
          row.addEventListener("click", () => {
            a.run();
            closePalette();
          });
          list.appendChild(row);
        });

      allTabs
        .filter((t) => !query || (t.title || "").toLowerCase().includes(query) || (t.url || "").toLowerCase().includes(query))
        .slice(0, 12)
        .forEach((t) => {
          const row = document.createElement("div");
          row.className = `vg-palette-item ${t.active ? "active" : ""}`;
          row.innerHTML = `
            <button type="button" class="vg-palette-tab-btn">${t.title || t.url || "Untitled"}</button>
            <button type="button" class="vg-palette-close" title="Close Tab">×</button>
          `;
          row.querySelector(".vg-palette-tab-btn").addEventListener("click", () => {
            chrome.runtime.sendMessage({ type: "SWITCH_TAB", tabId: t.id, windowId: t.windowId });
            closePalette();
          });
          row.querySelector(".vg-palette-close").addEventListener("click", (e) => {
            e.stopPropagation();
            chrome.runtime.sendMessage({ type: "CLOSE_TAB", tabId: t.id });
            allTabs = allTabs.filter((x) => x.id !== t.id);
            render(input.value);
          });
          list.appendChild(row);
        });
    }

    render("");
    input.focus();
    input.addEventListener("input", () => render(input.value));
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closePalette();
      if (e.key === "Enter") {
        const first = list.querySelector(".vg-palette-item button, button.vg-palette-item");
        first?.click();
      }
    });
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closePalette();
    });
  }

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type === "TOGGLE_PALETTE") openPalette();
  });

  window.addEventListener("keydown", (e) => {
    if (e.altKey && e.code === "Space") {
      e.preventDefault();
      openPalette();
    }
  });
})();
