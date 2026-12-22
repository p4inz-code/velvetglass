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
- **23 Aesthetic Presets & Theme Builder**: 15 color palettes, 9 structural Looks (*Classic*, *Pearl Pill*, *Soft Widgets*, *Dark Academia*, *Rainy Window*, *Y2K Chrome*, *Terminal*, *Gamer HUD*, *Scrapbook*), 7 glass types (*Clear*, *Frosted*, *Smoked*, *Liquid*, *Acrylic*, *Prism*, *Milk*), 12 pure-CSS surface textures, and 10 backdrop scenes — all supporting Dark & Light modes.
- **CardKit Per-Card Studio (v1.6+)**: Resize any card via `S`/`M`/`L`/`Wide`/`Tall` presets or the bottom-right drag handle (`◢`), and customize per-card Hue, Glass Opacity, Blur, Corner Radius, Neon Glow, and Texture override from each card's `⚙` popover.
- **Zero Native Controls & Zero-FOUC Paint**: Custom pointer-drag & keyboard-accessible sliders (`role="slider"`), popover dropdowns (`role="combobox"`), pill switches, and synchronous `prepaint.js` caching for instant first-frame rendering.
- **Zero-Clutter Hover Sidebar & Onboarding**: Topbar-free canvas with a left-edge hover-reveal rail (*Studio*, *Dark/Light*, *Add Card*, *Zen Mode*, *Stream-Safe*, *Panic Veil*, *About*) plus a 3-step Welcome Wizard for new installs.
- **1-Click Sharing & Snapshot Export (v1.7+)**: Copy/paste `vg1:` setup share codes, export/import `.json` profiles, sync lightweight settings via `chrome.storage.sync`, or download a 1280×720 **Flex My Setup** showcase PNG (never exposing private notes or emails).
- **Daily-Driver Productivity (v1.7+)**:
  - **Smart Omnibox**: CSP-safe arithmetic evaluator (`=18*42` click-to-copy), `!yt` / `!gh` / `!r` / `!gpt` / `!npm` / `!mdn` / `!tw` bang shortcuts, and `/` quick-focus keybind.
  - **Tab Session Saver**: Save and restore named open-tab workspaces in 1 click from the Side Panel.
  - **Daily Focus Pill**: Toggleable 1-line focus goal with daily streak counter.
- **Typography, Motion & Media Studio**: 9 font families, font weight, letter spacing, card entrance animations, 60fps canvas FX (*Starfield*, *Glass Rain*, *Grid Pulse*, *Aurora Wave*, *Starry Night*) with automatic `visibilitychange` idle pause, plus IndexedDB-backed local PC `.mp4`/`.webm` video wallpapers & music playback.
- **Live Video, Custom Cursor & PiP**: Custom cursor engine with per-page scope, Click FX, and Picture-in-Picture (PiP) via Command Palette (`Alt+Shift+K`).
- **9 Opt-In Platform Skins & YouTube Modules** *(every toggle is opt-in and never disables the site)*: Platform skins for **Twitch**, **YouTube**, **Discord Web**, **Kick**, **ChatGPT**, **Claude**, **GitHub**, **Reddit**, and **Spotify Web**, plus 7 YouTube modules (*Hide Shorts*, *Hide Home Feed*, *Hide Comments*, *Hide Related Sidebar*, *Minimal Glass Header*, *Hide Endscreens*, *Cinema Dim Mode*) and per-site Custom CSS.
- **Live Privacy & Link Shield**: Instant **Panic Veil** (`Escape` / `Alt+Shift+P`), **Stream-Safe Auto-Panic** (`Insert`), auto-blur for emails/IPs/tokens/Discord DMs/custom keywords, and phishing domain warnings.
- **Opt-In Backend Auto-Updater**: Disabled by default. When enabled in **Studio**, `background.js` checks `api.github.com/repos/p4inz-code/velvetglass/releases/latest` using explicit `optional_host_permissions`.

## Looks (new in 1.4)
Presets now change *structure*, not just paint — informed by recurring Pinterest desktop/start-page aesthetics: **Pearl Pill**, **Soft Widgets**, **Dark Academia** (gold double frames, serif, collage tilt), **Rainy Window** (pane mullions over night bokeh), **Y2K Chrome** (title-bar windows, chrome clock) and **Terminal** (mono, scanlines). New installs start **minimal** (clock · search · dock); widgets are opt-in.

## Theme Builder (new in 1.5) — everything mixes with everything
Researched from Pinterest boards (BTS/borahae, gaming HUDs, coquette/pink, dark violet, rainy windows, Y2K, academia). Six independent layers: **Palette** (15 colour sets: *Pink Girly*, *Coquette Blush*, *Bubblegum*, *Borahae Lilac (BTS)*, *ARMY Night*, *Royal Violet*, *Darkest Violet*, *Neon Gamer*, *Toxic*, *Crimson*, …) · **Look** (9 structures incl. *Gamer HUD* and *Scrapbook*) · **Glass** (7) · **Texture** (12) · **Scene** (10, incl. *Starry Night*) · **Type** (9 fonts incl. script, rounded, display, retro). Fine controls: secondary hue, colour intensity, depth (deep → pale), neon glow and an animated **RGB hue cycle**. 23 one-click theme packs combine them.

## Hardened auto-updater (opt-in)
ETag conditional requests, exponential backoff, GitHub rate-limit awareness, draft/pre-release filtering, repo-pinned release/asset URLs, a **NEW** toolbar badge, release-notes tooltip, direct download link and *Skip this version*. Chrome cannot self-update unpacked builds, so it downloads and tells you to replace the folder and reload.

## Safe on YouTube, Discord & Twitch
VelvetGlass never rewrites the DOM of sites it enhances: Privacy Blur uses the CSS Custom Highlight API (no wrapped text nodes), the global reskin skips platform sites, no `backdrop-filter` is applied to structural elements, the custom cursor steps aside in fullscreen video, and *Hide Platform Clutter* is off by default (upgrading from ≤1.2 resets it once). `tests/audit.py` enforces these guards.

## Keybinds

| Scope | Action | Keybind |
| :--- | :--- | :--- |
| **Global (Any Tab)** | Toggle Panic Veil | `Alt+Shift+P` |
| **Global (Any Tab)** | Command Palette, Tab Switcher &amp; PiP | `Alt+Space` or `Alt+Shift+K` |
| **New Tab** | Focus Search | `/` |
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

## More from P4INZ

- [Kanvaz](https://atharvapatil.tech/kanvaz/): Your references, connected.
- [BeamDrop](https://atharvapatil.tech/beamdrop/): Send files to your phone over your own Wi-Fi.
- [MINK](https://atharvapatil.tech/projects/mink/): A programming language that compiles to one native Windows .exe.
- [Project Ascent](https://atharvapatil.tech/ascent/): A climber, a rotten tower, and levels that re-roll every time you die.
- [Painz Browser](https://atharvapatil.tech/painz-browser/): A browser that keeps quiet.

All projects are on [atharvapatil.tech/work](https://atharvapatil.tech/work/), the portfolio is [atharvapatil.tech](https://atharvapatil.tech/), the code is at [github.com/p4inz-code](https://github.com/p4inz-code) and email is [atharva.patil.cg@gmail.com](mailto:atharva.patil.cg@gmail.com).
