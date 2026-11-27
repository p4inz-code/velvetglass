<p align="center">
  <img src="assets/readme/hero.png" alt="VelvetGlass — Custom Frosted Workspace &amp; Live Privacy Shield for Chrome" width="100%" />
</p>

<h1 align="center">VelvetGlass</h1>
<p align="center"><b>Custom frosted workspace, browser surface engine &amp; live privacy shield for Chrome.</b><br>A lightweight, zero-telemetry Manifest V3 extension and Obsidian Chrome theme by <a href="https://atharvapatil.tech">Atharva Patil | P4inz</a> (<b>P4inz Interactive Labs</b>).</p>

<p align="center">
  <a href="https://github.com/p4inz-code/velvetglass/releases/latest"><img src="https://img.shields.io/github/v/release/p4inz-code/velvetglass?style=flat-square&labelColor=0b0c10&color=e5e7eb&label=release" alt="Latest release"></a>
  <a href="https://github.com/p4inz-code/velvetglass/stargazers"><img src="https://img.shields.io/github/stars/p4inz-code/velvetglass?style=flat-square&labelColor=0b0c10&color=9ca3af&label=stars" alt="Stars"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/p4inz-code/velvetglass?style=flat-square&labelColor=0b0c10&color=64748b&label=license" alt="GPLv3 license"></a>
</p>

---

**VelvetGlass** replaces default browser clutter with a custom-built Dark & Light frosted workspace—using zero native OS form controls, zero telemetry, and zero background bloat.

## Preview

<table>
  <tr>
    <td width="50%" align="center">
      <b>Studio Drawer &amp; Violet Preset</b><br/>
      <img src="assets/readme/studio.png" alt="VelvetGlass Studio Drawer" width="100%" />
    </td>
    <td width="50%" align="center">
      <b>Light Mode &amp; Ocean Preset</b><br/>
      <img src="assets/readme/light.png" alt="VelvetGlass Light Mode" width="100%" />
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <b>Extension Popup Controller (Dark &amp; Light Parity)</b><br/>
      <img src="assets/readme/popup.png" alt="VelvetGlass Extension Popup" width="380" />
    </td>
  </tr>
</table>

---

## Core Capabilities
- **Dark &amp; Light Frosted Themes**: Neutral Obsidian (Dark) and Porcelain (Light) modes with 8 adaptive color presets (*Neutral*, *Slate*, *Ocean*, *Violet*, *Emerald*, *Amber*, *Rose*, *Mono*) that work in both Dark and Light.
- **Zero Native Controls**: Custom pointer-drag sliders (4 styles: *Minimal*, *Pill*, *Segmented*, *Glow*), custom popover dropdowns, custom pill switches, and custom scrollbars (*Minimal*, *Pill*, *Edge*, *Hidden*).
- **Zero-Clutter Hover Sidebar**: Topbar-free canvas with a left-edge hover-reveal rail for *Studio*, *Dark/Light*, *Add Card*, *Zen Mode*, *Stream-Safe*, *Panic Veil*, and *About &amp; Health*.
- **Full Card &amp; Layout Freedom**: Remove any built-in or custom card, add unlimited **Notes**, **Counter/Goal**, and **Quick Link** cards, switch between **Grid** (drag-to-reorder) and **Freeform** (move anywhere) layouts, or save 3 **Workspace Profile Slots** (*Focus*, *Stream*, *Chill*).
- **Typography &amp; Motion Studio**: 5 font families (*System Sans*, *Inter*, *Space Grotesk*, *JetBrains Mono*, *Editorial Serif*), font weight, letter spacing, card entrance animations (*Fade*, *Spring*, *Slide*, *None*), and 60fps canvas FX (*Starfield*, *Glass Rain*, *Grid Pulse*, *Aurora Wave*).
- **Live Video, Custom Cursor &amp; PiP**:
  - Loop `.mp4`/`.webm` video wallpapers with playback speed (`0.5x`, `1.0x`, `1.25x`), dim, and blur controls.
  - **Custom Cursor Engine** (*Precision Dot*, *Minimal Ring*, *Crosshair*, *Custom Image URL*) with per-page scope (`All Websites`, `Custom Pages Only`, `New Tab Only`) and Click FX.
  - **Picture-in-Picture (PiP)** toggle via Command Palette (`Alt+Space` / `Alt+Shift+K`) for any playing video.
- **YouTube &amp; Platform Customization**: Granular YouTube toggles (*Hide Shorts*, *Hide Home Feed*, *Hide Comments*, *Hide Related Sidebar*, *Minimal Glass Header*), platform skins for **Twitch**, **YouTube**, **Discord Web**, and **Kick**, plus per-site Custom CSS.
- **Live Privacy &amp; Link Shield**:
  - Instant **Panic Veil** (`Escape` on New Tab / `Alt+Shift+P` globally) + **Stream-Safe Auto-Panic** (`Insert` on New Tab).
  - Auto-blur for emails, IPv4 addresses, API keys/JWTs, Discord Web DMs, and custom user keywords.
  - Phishing &amp; lookalike domain scanner for chat and web links.
- **Opt-In Backend Auto-Updater**: Disabled by default. When enabled in **Studio**, `background.js` checks `api.github.com/repos/p4inz-code/velvetglass/releases/latest` using explicit `optional_host_permissions`.

## Keybinds

| Scope | Action | Keybind |
| :--- | :--- | :--- |
| **Global (Any Tab)** | Toggle Panic Veil | `Alt+Shift+P` |
| **Global (Any Tab)** | Command Palette, Tab Switcher &amp; PiP | `Alt+Space` or `Alt+Shift+K` |
| **New Tab** | Open / Close Studio | `Home` *(configurable: `F2`, `` ` ``, `F4`)* |
| **New Tab** | Toggle Panic Veil / Close Modal | `Escape` *(configurable: `F9`, `Pause`)* |
| **New Tab** | Toggle Stream-Safe Auto-Panic | `Insert` *(configurable: `F8`, `F10`)* |

## Architecture
- `extension/` — Manifest V3 extension (New Tab Studio, custom controls, Side Panel, Command Palette, content scripts, and opt-in updater).
- `chrome-theme/` — Minimal Obsidian Chrome theme for the native frame, tab strip, omnibox, and bookmarks bar.
- `tests/audit.py` — Automated manifest, syntax, security/CSP hygiene, DOM integrity, license, and release packaging suite.

## Installation
1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select `extension/`.
3. *(Optional)* Click **Load unpacked** again and select `chrome-theme/` to theme Chrome's native tab bar and toolbar.

## Audit &amp; Packaging
```bash
python tests/audit.py
python tests/audit.py --package
```

## License &amp; Copyright
Copyright (C) 2026 **Atharva Patil | P4inz** (**P4inz Interactive Labs**, `p4inz-code`) · [atharvapatil.tech](https://atharvapatil.tech)  
Licensed under the **GNU General Public License v3.0** — see [LICENSE](LICENSE) and [NOTICE](NOTICE).
