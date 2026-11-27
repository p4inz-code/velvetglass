<h1 align="center">VelvetGlass</h1>
<p align="center"><b>Apple Liquid Glass customization suite &amp; live privacy shield for Chrome.</b><br>A lightweight, zero-telemetry Manifest V3 extension and cosmic purple Chrome theme by P4inz Interactive Labs.</p>

<p align="center">
  <a href="https://github.com/p4inz-code/velvetglass/releases/latest"><img src="https://img.shields.io/github/v/release/p4inz-code/velvetglass?style=flat-square&labelColor=120b22&color=a855f7&label=release" alt="Latest release"></a>
  <a href="https://github.com/p4inz-code/velvetglass/stargazers"><img src="https://img.shields.io/github/stars/p4inz-code/velvetglass?style=flat-square&labelColor=120b22&color=c084fc&label=stars" alt="Stars"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/p4inz-code/velvetglass?style=flat-square&labelColor=120b22&color=ec4899&label=license" alt="GPLv3 license"></a>
</p>

---

**VelvetGlass** transforms Chromium browsers into a cohesive, customizable liquid-glass workspace—without telemetry, accounts, or background bloat.

## Architecture
- `extension/` — Manifest V3 Chrome extension (Liquid Glass New Tab, unlimited custom cards, Side Panel, Command Palette, global & platform skins, click/cursor FX, live privacy shield, and opt-in backend updater).
- `chrome-theme/` — Cosmic purple Chrome theme for the native frame, tab strip, omnibox, and bookmarks bar.
- `tests/audit.py` — Automated manifest, syntax, security/CSP hygiene, and DOM integrity audit suite.

## Core Capabilities
- **Liquid Glass Studio**: Real-time sliders for Purple Hue, Liquid Blur, Glass Opacity, Specular Rim, Corner Radius, Saturation, Glow, Typography, Wallpaper Dim/Blur, and 1-click presets (*Cosmic*, *Cyber*, *OLED*, *Lavender*).
- **Unlimited Modular Cards**: Add custom **Notes**, **Counter/Goal**, and **Quick Link** cards, drag-and-drop to reorder, remove any built-in element, toggle **Zen Mode**, or export/import `.json` profiles.
- **Live Video & Canvas Wallpapers**: Loop `.mp4`/`.webm` video URLs or 60fps interactive **Cosmic Starfield** / **Glass Raindrops** backgrounds.
- **Browser-Wide Surface & FX**:
  - Custom purple liquid-glass scrollbars, global dark-purple glass reskin (with per-site exclude), and platform skins for **Twitch**, **YouTube**, **Discord Web**, and **Kick**, plus per-site Custom CSS.
  - **Click FX** (*Liquid Ripple*, *Violet Spark*, *Minimal Ring*), **Cursor Aura Glow**, and opt-in **UI Sound FX**.
  - **Command Palette & Tab Switcher** (`Alt+Space` / `Alt+Shift+K`) and persistent **Chrome Side Panel**.
  - **Chrome Theme Hue Sync**: Export a `chrome-theme` `manifest.json` matched to your exact hue slider.
- **Live Privacy & Link Shield**:
  - Instant **Panic Veil** (`Alt+Shift+P`) + **Stream-Safe Auto-Panic** for sensitive domains.
  - Auto-blur for emails, IPv4 addresses, API keys/JWTs, Discord Web DMs, and custom user keywords.
  - Phishing & lookalike domain scanner for chat and web links.
- **Opt-In Backend Auto-Updater**: Disabled by default. When enabled in **Studio**, `background.js` periodically checks `api.github.com/repos/p4inz-code/velvetglass/releases/latest` (requiring explicit `optional_host_permissions` grant).

## Installation
1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select `extension/`.
3. *(Optional)* Click **Load unpacked** again and select `chrome-theme/` to theme Chrome's native tab bar and toolbar.

## Audit & Packaging
```bash
python tests/audit.py
python tests/audit.py --package
```

## License
Copyright (C) 2026 P4inz Interactive Labs (`p4inz-code`).  
Licensed under the **GNU General Public License v3.0** — see [LICENSE](LICENSE).
