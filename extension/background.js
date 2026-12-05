const DEFAULT_STATE = {
  panicMode: false,
  glass: {
    appearance: "dark",
    presetName: "obsidian",
    glassType: "frosted",
    texture: "grain",
    textureOpacity: 30,
    scene: "spotlight",
    look: "classic",
    palette: "obsidian",
    hue2: 270,
    depth: 35,
    hueCycle: 0,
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
      kick: true,
      chatgpt: true,
      claude: true,
      github: true,
      reddit: true,
      spotify: true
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
    downloadUrl: null,
    notes: "",
    etag: null,
    failCount: 0,
    nextRetryAt: 0,
    skippedVersion: null,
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
    cardStyle: {},
    showClock: true,
    showFocus: false,
    onboarded: false,
    dailyFocus: { text: "", done: false, streak: 0, lastDate: "" },
    showSearch: true,
    showDock: true,
    showTimer: false,
    showNotes: false,
    showGoal: false,
    showAmbient: false,
    showShield: false,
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
  profiles: {},
  sessions: [],
  syncEnabled: false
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

const UPDATE_ALARM = "velvetglass-update-check";
const REPO_RE = /^[\w.-]+\/[\w.-]+$/;

function scheduleUpdateAlarm(minutes = 720) {
  chrome.alarms.create(UPDATE_ALARM, { delayInMinutes: Math.max(1, minutes), periodInMinutes: 720 });
}

async function setBadge(hasUpdate) {
  try {
    await chrome.action.setBadgeText({ text: hasUpdate ? "NEW" : "" });
    if (hasUpdate) await chrome.action.setBadgeBackgroundColor({ color: "#e5e7eb" });
  } catch { /* badge is cosmetic */ }
}

/**
 * Hardened opt-in updater:
 *  - runs only when enabled AND the optional GitHub host permission is granted
 *  - conditional requests (ETag) so unchanged releases cost nothing / dodge rate limits
 *  - exponential backoff + GitHub rate-limit awareness; never hammers the API
 *  - drafts/prereleases ignored; release + asset URLs must belong to the configured repo
 *  - "NEW" action badge, release notes excerpt, direct download link, skip-this-version
 */
async function checkForUpdates({ force = false } = {}) {
  const { updater = {} } = await chrome.storage.local.get("updater");
  const repo = (updater.repo || "").trim();
  if (!updater.enabled) { await setBadge(false); return; }
  if (!REPO_RE.test(repo)) {
    await chrome.storage.local.set({ updater: { ...updater, status: "Invalid repo (use owner/repo)" } });
    return;
  }

  const now = Date.now();
  if (!force && updater.nextRetryAt && now < updater.nextRetryAt) return;

  const granted = await chrome.permissions.contains({ origins: ["https://api.github.com/*"] }).catch(() => false);
  if (!granted) {
    await chrome.storage.local.set({ updater: { ...updater, status: "Permission needed — toggle the updater off/on to grant GitHub access" } });
    return;
  }

  const current = chrome.runtime.getManifest().version;
  const failStatus = async (msg, retryMin, extra = {}) => {
    const fails = (updater.failCount || 0) + 1;
    const wait = retryMin ?? Math.min(720, 5 * 2 ** Math.min(fails, 8));
    await chrome.storage.local.set({
      updater: { ...updater, ...extra, failCount: fails, nextRetryAt: Date.now() + wait * 60000,
        lastChecked: new Date().toISOString(), status: `${msg} · retry in ${wait}m` }
    });
  };

  try {
    const headers = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
    if (updater.etag && !force) headers["If-None-Match"] = updater.etag;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, { headers, signal: ctrl.signal, cache: "no-store" });
    clearTimeout(timer);

    if (res.status === 304) {
      await chrome.storage.local.set({ updater: { ...updater, failCount: 0, nextRetryAt: 0,
        lastChecked: new Date().toISOString(),
        status: updater.releaseUrl ? `Update available: v${updater.latestVersion}` : `Up to date (v${current})` } });
      return;
    }
    if (res.status === 403 || res.status === 429) {
      const reset = Number(res.headers.get("x-ratelimit-reset")) * 1000;
      const mins = reset > Date.now() ? Math.ceil((reset - Date.now()) / 60000) + 1 : 60;
      return failStatus("GitHub rate limit", Math.min(mins, 720));
    }
    if (res.status === 404) return failStatus("No published release found", 360);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json();
    if (data.draft || data.prerelease) return failStatus("Latest release is a draft/pre-release", 360);
    const latest = String(data.tag_name || "").replace(/^v/i, "");
    if (!/^\d+\.\d+\.\d+/.test(latest)) throw new Error("Unrecognised release tag");

    const base = `https://github.com/${repo}/`;
    const releaseUrl = typeof data.html_url === "string" && data.html_url.startsWith(base) ? data.html_url : `${base}releases/latest`;
    const asset = (data.assets || []).find((a) => /chromium\.zip$/i.test(a.name) && String(a.browser_download_url).startsWith(`${base}releases/download/`));
    const hasUpdate = compareSemver(latest, current) > 0 && updater.skippedVersion !== latest;
    await setBadge(hasUpdate);

    await chrome.storage.local.set({
      updater: {
        ...updater,
        etag: res.headers.get("etag") || null,
        failCount: 0,
        nextRetryAt: 0,
        latestVersion: hasUpdate ? latest : current,
        releaseUrl: hasUpdate ? releaseUrl : null,
        downloadUrl: hasUpdate && asset ? asset.browser_download_url : null,
        notes: hasUpdate ? String(data.body || "").slice(0, 400) : "",
        lastChecked: new Date().toISOString(),
        status: hasUpdate ? `Update available: v${latest}` : `Up to date (v${current})`
      }
    });
  } catch (err) {
    await failStatus(`Check failed (${err.name === "AbortError" ? "timeout" : err.message})`);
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
  scheduleUpdateAlarm(1);
  checkForUpdates({ force: true });
});

chrome.runtime.onStartup.addListener(() => {
  scheduleUpdateAlarm(2);
  checkForUpdates();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === UPDATE_ALARM) checkForUpdates();
});

// Check immediately when the user switches the updater on or changes its repo.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes.updater) return;
  const o = changes.updater.oldValue || {}, n = changes.updater.newValue || {};
  if ((n.enabled && !o.enabled) || (n.enabled && n.repo !== o.repo)) checkForUpdates({ force: true });
  if (!n.enabled && o.enabled) setBadge(false);
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === "SKIP_UPDATE") {
    chrome.storage.local.get("updater").then(({ updater }) => chrome.storage.local.set({
      updater: { ...updater, skippedVersion: updater?.latestVersion, releaseUrl: null, downloadUrl: null, status: `Skipped v${updater?.latestVersion}` }
    })).then(() => setBadge(false)).then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg?.type === "CHECK_UPDATES") {
    checkForUpdates({ force: true }).then(() => sendResponse({ ok: true }));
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
      chrome.alarms.get(UPDATE_ALARM)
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
