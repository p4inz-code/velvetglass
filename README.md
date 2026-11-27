<h1 align="center">VelvetGlass</h1>
<p align="center"><b>Custom frosted workspace, browser surface engine &amp; live privacy shield for Chrome.</b><br>A lightweight, zero-telemetry Manifest V3 extension and Obsidian Chrome theme by <b>P4inz Interactive Labs</b>.</p>

<p align="center">
  <a href="https://github.com/p4inz-code/velvetglass/releases/latest"><img src="https://img.shields.io/github/v/release/p4inz-code/velvetglass?style=flat-square&labelColor=0b0c10&color=e5e7eb&label=release" alt="Latest release"></a>
  <a href="https://github.com/p4inz-code/velvetglass/stargazers"><img src="https://img.shields.io/github/stars/p4inz-code/velvetglass?style=flat-square&labelColor=0b0c10&color=9ca3af&label=stars" alt="Stars"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/p4inz-code/velvetglass?style=flat-square&labelColor=0b0c10&color=64748b&label=license" alt="GPLv3 license"></a>
</p>

---

**VelvetGlass** replaces default browser clutter with a custom-built Dark & Light frosted workspace—using zero native OS form controls, zero telemetry, and zero background bloat.

## Architecture
- `extension/` — Manifest V3 Chrome extension (Dark & Light New Tab Studio, custom UI controls, unlimited modular cards, Side Panel, Command Palette + PiP, YouTube modules, platform skins, click/cursor FX, live privacy shield, and opt-in backend updater).
- `chrome-theme/` — Minimal Obsidian Chrome theme for the native frame, tab strip, omnibox, and bookmarks bar.
- `tests/audit.py` — Automated manifest, syntax, security/CSP hygiene, DOM integrity, and release packaging suite.

## Core Capabilities
- **Dark & Light Frosted Themes**: Neutral Obsidian (Dark) and Porcelain (Light) defaults with 1-click header switching, plus Studio presets (*Obsidian*, *Porcelain*, *Slate*, *Violet*).
- **100% Custom Controls**: Custom pointer-drag sliders, custom popover dropdowns, custom pill switches, and custom scrollbars—zero native OS `<select>`, `<input type="range">`, or `<input type="checkbox">` elements.
- **Typography & Layout Studio**: 5 font families (*System Sans*, *Inter*, *Space Grotesk*, *JetBrains Mono*, *Editorial Serif*), font weight, letter spacing, grid columns (`Auto`, `2`, `3`), card density (`Compact`, `Standard`, `Relaxed`), glass blur, opacity, edge highlight, corner radius, and smooth animations.
- **Unlimited Modular Cards**: Add custom **Notes**, **Counter/Goal**, and **Quick Link** cards, drag-and-drop to reorder, hide or remove any element, toggle **Zen Mode**, or export/import `.json` profiles.
- **Live Video, Canvas & PiP**:
  - Loop `.mp4`/`.webm` video wallpapers with playback speed (`0.5x`, `1.0x`, `1.25x`), dim, and blur controls.
  - Built-in 60fps Canvas backgrounds (*Subtle Starfield*, *Glass Rain*).
  - **Picture-in-Picture (PiP)** toggle via Command Palette (`Alt+Space` / `Alt+Shift+K`) for any playing video.
- **YouTube & Platform Customization**: Granular YouTube toggles (*Hide Shorts*, *Hide Home Feed*, *Hide Comments*, *Hide Related Sidebar*, *Minimal Glass Header*), platform skins for **Twitch**, **YouTube**, **Discord Web**, and **Kick**, plus per-site Custom CSS.
- **Live Privacy & Link Shield**:
  - Instant **Panic Veil** (`Alt+Shift+P`) + **Stream-Safe Auto-Panic** for sensitive domains.
  - Auto-blur for emails, IPv4 addresses, API keys/JWTs, Discord Web DMs, and custom user keywords.
  - Phishing & lookalike domain scanner for chat and web links.
- **Opt-In Backend Auto-Updater**: Disabled by default. When enabled in **Studio**, `background.js` periodically checks `api.github.com/repos/p4inz-code/velvetglass/releases/latest` using explicit `optional_host_permissions`.

## Installation
1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select `extension/`.
3. *(Optional)* Click **Load unpacked** again and select `chrome-theme/` to theme Chrome's native tab bar and toolbar.

## Audit & Packaging
```bash
python tests/audit.py
python tests/audit.py --package
```

## License & Copyright
Copyright (C) 2026 **P4inz Interactive Labs** (`p4inz-code`).  
Licensed under the **GNU General Public License v3.0** — see [LICENSE](LICENSE).
