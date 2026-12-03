const DEFAULT_STATE = {
  panicMode: false,
  glass: {
    appearance: "dark",
    presetName: "obsidian",
    glassType: "frosted",
    texture: "grain",
    textureOpacity: 30,
    scene: "spotlight",
    tint: 8,
    hue: 220,
    blur: 20,
    opacity: 0.72,
    rim: 14,
    radius: 16,
    saturation: 140,
    glow: 0,
    font: "system",
    fontWeight: "500",
    letterSpacing: "normal",
    wallpaperPreset: "obsidian",
    canvasPreset: "none",
    wallpaperUrl: "",
    videoUrl: "",
    videoSpeed: 1,
    wallpaperDim: 50,
    wallpaperBlur: 4,
    smoothAnimations: true,
    globalReskin: false,
    hideClutter: false,
    sliderStyle: "minimal",
    scrollbarStyle: "minimal",
    cardAnim: "fade",
    youtube: {
      hideShorts: false,
      hideHomeFeed: false,
      hideComments: false,
      hideRelated: false,
      minimalHeader: false,
      hideEndscreens: false,
      cinemaDim: false
    },
    excludedHosts: [],
    siteSkins: {
      twitch: true,
      youtube: true,
      discord: true,
      kick: true
    },
    perSiteCss: {}
  },
  fx: {
    clickFx: "ripple",
    cursorGlow: true,
    cursorStyle: "default",
    cursorSize: 18,
    cursorScope: "all",
    cursorPages: [],
    cursorImageUrl: "",
    soundFx: false,
    soundVolume: 35
  },
  modules: {
    privacyBlur: true,
    linkShield: true,
    timerWidget: false,
    notesWidget: false,
    glassScrollbars: true
  },
  privacy: {
    streamSafeMode: false,
    blurEmails: true,
    blurIps: true,
    blurTokens: true,
    blurDiscordDms: true,
    altToPeek: false,
    customKeywords: [],
    autoPanicDomains: ["mail.google.com", "accounts.google.com"],
    panicTitle: "Screen Protected",
    panicSubtitle: "Sensitive content & widgets are veiled. Press Escape or click below to resume."
  },
  keybinds: {
    panicKey: "Escape",
    streamKey: "Insert",
    settingsKey: "Home"
  },
  about: {
    author: "Atharva Patil | P4inz (P4inz Interactive Labs)",
    github: "https://github.com/p4inz-code",
    repo: "https://github.com/p4inz-code/velvetglass",
    linkedin: "https://linkedin.com/in/p4inz-code",
    website: "https://atharvapatil.tech"
  },
  updater: {
    enabled: false,
    repo: "p4inz-code/velvetglass",
    latestVersion: null,
    releaseUrl: null,
    lastChecked: null,
    status: "Disabled"
  },
  newtab: {
    clock24h: false,
    showSeconds: false,
    clockSize: 72,
    greeting: "",
    tabTitle: "New Tab — VelvetGlass",
    zenMode: false,
    searchEngine: "google",
    searchPlaceholder: "Search or enter URL",
    searchStyle: "pill",
    searchWidth: "standard",
    gridCols: "auto",
    cardDensity: "standard",
    layoutMode: "grid",
    cardPositions: {},
    showClock: true,
    showSearch: true,
    showDock: true,
    showTimer: true,
    showNotes: true,
    showGoal: true,
    showAmbient: true,
    showShield: true,
    widgetOrder: ["timer", "notes", "goal", "ambient", "shield"],
    customCards: [],
    goal: { title: "Session Goal", current: 12, target: 40 },
    shortcuts: [
      { name: "Twitch", url: "https://twitch.tv", icon: "TW" },
      { name: "YouTube", url: "https://youtube.com", icon: "YT" },
      { name: "Kick", url: "https://kick.com", icon: "KK" },
      { name: "Discord", url: "https://discord.com/app", icon: "DC" },
      { name: "GitHub", url: "https://github.com", icon: "GH" },
      { name: "X", url: "https://x.com", icon: "X" }
    ]
  },
  widgets: {
    timer: { x: 24, y: 24, elapsedSec: 0, running: false, mode: "stopwatch", targetSec: 1500 },
    music: { url: "", localName: "", volume: 65, loop: true },
    notes: {
      x: 24,
      y: 165,
      text: "- Audio & mic check\n- Stream-Safe active\n- Ready to broadcast"
    }
  },
  profiles: {}
};

function mergeDefaults(target, defaults) {
  const out = { ...(target || {}) };
  for (const [k, v] of Object.entries(defaults)) {
    if (out[k] === undefined) {
      out[k] = structuredClone(v);
    } else if (v && typeof v === "object" && !Array.isArray(v)) {
      out[k] = mergeDefaults(out[k], v);
    }
  }
  return out;
}

function compareSemver(a, b) {
  const pa = String(a).replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
  }
  return 0;
}

async function checkForUpdates() {
  const { updater } = await chrome.storage.local.get("updater");
  const repo = (updater?.repo || "").trim();
  if (!updater?.enabled || !/^[\w.-]+\/[\w.-]+$/.test(repo)) return;

  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const current = chrome.runtime.getManifest().version;
    const latest = String(data.tag_name || "").replace(/^v/i, "");
    const hasUpdate = latest && compareSemver(latest, current) > 0;

    await chrome.storage.local.set({
      updater: {
        ...updater,
        latestVersion: hasUpdate ? latest : current,
        releaseUrl: hasUpdate ? data.html_url : null,
        lastChecked: new Date().toISOString(),
        status: hasUpdate ? `Update available: v${latest}` : `Up to date (v${current})`
      }
    });
  } catch (err) {
    await chrome.storage.local.set({
      updater: {
        ...updater,
        lastChecked: new Date().toISOString(),
        status: `Check failed (${err.message})`
      }
    });
  }
}

chrome.runtime.onInstalled.addListener(async (details) => {
  const existing = await chrome.storage.local.get(null);
  const merged = mergeDefaults(existing, DEFAULT_STATE);
  // v1.3.0 migration: "Hide Platform Clutter" used to default ON and silently hid the
  // YouTube home feed + related videos. Turn it off once for upgrading users.
  if (details?.reason === "update" && compareSemver(details.previousVersion || "0.0.0", "1.3.0") < 0 && merged.glass) {
    merged.glass.hideClutter = false;
  }
  await chrome.storage.local.set(merged);
  chrome.alarms.create("velvetglass-update-check", { periodInMinutes: 720 });
});

chrome.runtime.onStartup.addListener(checkForUpdates);

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "velvetglass-update-check") {
    checkForUpdates();
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === "CHECK_UPDATES") {
    checkForUpdates().then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg?.type === "RESET_DEFAULTS") {
    chrome.storage.local.set(structuredClone(DEFAULT_STATE)).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg?.type === "GET_TABS") {
    chrome.tabs.query({}).then((tabs) => {
      sendResponse({
        tabs: tabs.map((t) => ({ id: t.id, windowId: t.windowId, title: t.title, url: t.url, active: t.active }))
      });
    });
    return true;
  }
  if (msg?.type === "SWITCH_TAB" && msg.tabId) {
    chrome.tabs.update(msg.tabId, { active: true }).then(() => {
      if (msg.windowId) chrome.windows.update(msg.windowId, { focused: true });
      sendResponse({ ok: true });
    });
    return true;
  }
  if (msg?.type === "CLOSE_TAB" && msg.tabId) {
    chrome.tabs.remove(msg.tabId).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg?.type === "OPEN_NEWTAB") {
    chrome.tabs.create({ url: "chrome://newtab" }).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg?.type === "GET_HEALTH") {
    Promise.all([
      chrome.storage.local.get(null),
      chrome.alarms.get("velvetglass-update-check")
    ]).then(([st, alarm]) => {
      sendResponse({
        ok: true,
        version: chrome.runtime.getManifest().version,
        storageKeys: Object.keys(st || {}).length,
        alarmActive: Boolean(alarm),
        updaterStatus: st?.updater?.status || "Disabled",
        checkedAt: new Date().toLocaleTimeString()
      });
    });
    return true;
  }
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command === "toggle-panic") {
    const { panicMode } = await chrome.storage.local.get("panicMode");
    await chrome.storage.local.set({ panicMode: !panicMode });
  } else if (command === "toggle-palette") {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) chrome.tabs.sendMessage(tab.id, { type: "TOGGLE_PALETTE" }).catch(() => {});
  }
});
