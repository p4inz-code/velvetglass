"""Local UI/UX preview server for VelvetGlass (injects an in-memory chrome.* mock shim)."""

import http.server
import os
import socketserver

EXT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "extension")
PORT = 4849

CHROME_SHIM = """<script>
(() => {
  if (window.chrome && window.chrome.storage) return;
  const store = {
    panicMode: false,
    glass: {
      appearance: "dark", presetName: "obsidian", hue: 220, blur: 20, opacity: 0.72, rim: 14,
      radius: 16, saturation: 140, glow: 0, font: "system",
      wallpaperPreset: "obsidian", canvasPreset: "none", wallpaperUrl: "",
      videoUrl: "", wallpaperDim: 50, wallpaperBlur: 4,
      globalReskin: false, hideClutter: false, glassType: "frosted", texture: "grain", textureOpacity: 30, scene: "spotlight", tint: 8, excludedHosts: [],
      siteSkins: { twitch: true, youtube: true, discord: true, kick: true, chatgpt: true, claude: true, github: true, reddit: true, spotify: true },
      perSiteCss: {}
    },
    fx: { clickFx: "ripple", cursorGlow: true, soundFx: false, soundVolume: 35 },
    modules: { privacyBlur: true, linkShield: true, timerWidget: false, notesWidget: false, glassScrollbars: true },
    privacy: {
      streamSafeMode: false, blurEmails: true, blurIps: true, blurTokens: true,
      blurDiscordDms: true, altToPeek: false, customKeywords: [],
      autoPanicDomains: ["mail.google.com"], panicTitle: "Screen Protected"
    },
    updater: { enabled: false, repo: "p4inz-code/velvetglass", status: "Disabled (Preview)" },
    newtab: {
      clock24h: false, showSeconds: false, clockSize: 72, greeting: "",
      zenMode: false, searchEngine: "google", searchPlaceholder: "Search or enter URL",
      showClock: true, showFocus: true, onboarded: true, dailyFocus: { text: "Ship VelvetGlass v1.7.0", done: false, streak: 3, lastDate: "" }, showSearch: true, showDock: true, showTimer: true,
      showNotes: true, showGoal: true, showAmbient: true, showShield: true,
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
      timer: { x: 24, y: 24, elapsedSec: 125, running: false },
      notes: { x: 24, y: 165, text: "- Audio & mic check\\n- Stream-Safe active\\n- Ready to broadcast" }
    }
  };
  const listeners = [];
  window.chrome = {
    storage: {
      local: {
        async get(key) {
          if (!key) return structuredClone(store);
          return { [key]: structuredClone(store[key]) };
        },
        async set(patch) {
          const changes = {};
          for (const [k, v] of Object.entries(patch)) {
            changes[k] = { oldValue: store[k], newValue: v };
            store[k] = v;
          }
          listeners.forEach((fn) => fn(changes, "local"));
        }
      },
      onChanged: { addListener: (fn) => listeners.push(fn) }
    },
    runtime: {
      sendMessage: async (msg) => {
        if (msg?.type === "GET_TABS") {
          return { tabs: [{ id: 1, title: "VelvetGlass New Tab", url: "chrome://newtab", active: true }] };
        }
        if (msg?.type === "GET_HEALTH") {
          return { ok: true, version: "1.7.0", storageKeys: 8, alarmActive: true, updaterStatus: "Disabled (Preview)", checkedAt: new Date().toLocaleTimeString() };
        }
        if (msg?.type === "GET_TABS") {
          return { tabs: [{ id: 1, windowId: 1, active: true, title: "VelvetGlass Preview", url: location.href }] };
        }
        return { ok: true };
      },
      onMessage: { addListener: () => {} },
      getManifest: () => ({ version: "1.7.0" })
    },
    tabs: {
      query: async () => [{ id: 1, url: "https://twitch.tv", title: "Twitch", active: true }],
      create: async () => {},
      onUpdated: { addListener: () => {} },
      onRemoved: { addListener: () => {} },
      onActivated: { addListener: () => {} }
    },
    permissions: { request: async () => true }
  };
})();
</script>"""


class PreviewHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=EXT_DIR, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        if self.path == "/" or self.path == "":
            self.send_response(302)
            self.send_header("Location", "/newtab/newtab.html")
            self.end_headers()
            return

        path = self.translate_path(self.path.split("?")[0])
        if os.path.isfile(path) and path.endswith(".html"):
            with open(path, "r", encoding="utf-8") as f:
                html = f.read().replace("<head>", "<head>\n" + CHROME_SHIM, 1)
            data = html.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        super().do_GET()

    def log_message(self, format, *args):
        pass


if __name__ == "__main__":
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("127.0.0.1", PORT), PreviewHandler) as httpd:
        print(f"VelvetGlass preview running at http://127.0.0.1:{PORT}/newtab/newtab.html")
        httpd.serve_forever()
