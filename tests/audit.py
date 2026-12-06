"""VelvetGlass automated audit & packaging suite."""

import argparse
import json
import os
import re
import subprocess
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXT_DIR = os.path.join(ROOT, "extension")
THEME_DIR = os.path.join(ROOT, "chrome-theme")


def check_manifests():
    with open(os.path.join(THEME_DIR, "manifest.json"), "r", encoding="utf-8") as f:
        theme = json.load(f)
    assert theme.get("manifest_version") == 3, "chrome-theme must be MV3"
    assert "theme" in theme and "colors" in theme["theme"], "chrome-theme missing colors"

    with open(os.path.join(EXT_DIR, "manifest.json"), "r", encoding="utf-8") as f:
        ext = json.load(f)
    assert ext.get("manifest_version") == 3, "extension must be MV3"
    assert "host_permissions" not in ext, "extension must not request unconditional host_permissions"
    assert ext.get("optional_host_permissions") == ["https://api.github.com/*"], "opt-in updater host mismatch"

    refs = [
        ext["background"]["service_worker"],
        ext["action"]["default_popup"],
        ext["chrome_url_overrides"]["newtab"],
        ext["side_panel"]["default_path"],
    ] + list(ext["icons"].values())

    for cs in ext["content_scripts"]:
        refs += cs.get("css", []) + cs.get("js", [])

    for rel in refs:
        p = os.path.join(EXT_DIR, rel)
        assert os.path.isfile(p), f"Missing referenced asset: {rel}"

    print(f"[PASS] Manifests & {len(refs)} referenced assets verified.")


def check_js_syntax():
    js_files = [
        os.path.join(r, fn)
        for r, _, fns in os.walk(EXT_DIR)
        for fn in fns
        if fn.endswith(".js")
    ]
    for jf in js_files:
        subprocess.run(["node", "--check", jf], check=True)
    print(f"[PASS] JS syntax verified ({len(js_files)} files).")


def check_security_hygiene():
    banned = [
        (re.compile(r"\beval\s*\("), "eval()"),
        (re.compile(r"\bnew\s+Function\s*\("), "new Function()"),
        (re.compile(r"document\.write\s*\("), "document.write()"),
        (re.compile(r'<script[^>]+src=["\']https?://', re.I), "remote script tag"),
    ]
    for r, _, fns in os.walk(EXT_DIR):
        for fn in fns:
            if not fn.endswith((".js", ".html")):
                continue
            path = os.path.join(r, fn)
            with open(path, "r", encoding="utf-8") as f:
                content = f.read()
            for pat, label in banned:
                assert not pat.search(content), f"Security violation ({label}) in {path}"

    with open(os.path.join(EXT_DIR, "background.js"), "r", encoding="utf-8") as f:
        bg = f.read()
    assert re.search(r"updater:\s*\{[^}]*enabled:\s*false", bg, re.S), "Updater must be opt-in (enabled: false)"
    print("[PASS] Security, CSP hygiene & opt-in updater defaults verified.")


def check_dom_ids():
    pairs = [
        ("newtab/newtab.html", "newtab/newtab.js"),
        ("popup/popup.html", "popup/popup.js"),
        ("sidepanel/sidepanel.html", "sidepanel/sidepanel.js"),
    ]
    total_ids = 0
    for html_rel, js_rel in pairs:
        with open(os.path.join(EXT_DIR, html_rel), "r", encoding="utf-8") as f:
            html = f.read()
        with open(os.path.join(EXT_DIR, js_rel), "r", encoding="utf-8") as f:
            js = f.read()
        html_ids = set(re.findall(r'id=["\']([^"\']+)["\']', html))
        used_ids = set(re.findall(r'getElementById\(["\']([^"\']+)["\']\)', js))
        missing = used_ids - html_ids
        assert not missing, f"{js_rel} references missing HTML IDs: {sorted(missing)}"
        total_ids += len(used_ids)
    print(f"[PASS] DOM ID integrity verified ({total_ids} bindings across New Tab, Popup & Side Panel).")


def check_presets_and_textures():
    """Every preset must own a glass type, a texture and a scene — and the CSS must implement each."""
    out = subprocess.run(
        ["node", "-e", "global.window={};require(process.argv[1]);console.log(JSON.stringify(window.VGPresets))",
         os.path.join(EXT_DIR, "styles", "presets.js")],
        check=True, capture_output=True, text=True,
    ).stdout
    cat = json.loads(out)
    presets, glass, tex, scenes = cat["PRESETS"], cat["GLASS_TYPES"], cat["TEXTURES"], cat["SCENES"]
    assert len(presets) >= 10, "need at least 10 presets"
    assert len(tex) - 1 >= 10, "need at least 10 real textures"
    for key, p in presets.items():
        assert p["glassType"] in glass, f"preset {key}: unknown glass type"
        assert p["texture"] in tex and p["texture"] != "none", f"preset {key}: needs a real texture"
        assert p["scene"] in scenes, f"preset {key}: unknown scene"
        assert p["name"], f"preset {key}: missing name"
    assert len({p["texture"] for p in presets.values()}) >= 8, "presets should showcase >= 8 distinct textures"
    with open(os.path.join(EXT_DIR, "styles", "liquid-glass.css"), "r", encoding="utf-8") as f:
        css = f.read()
    for kind, keys in (("texture", tex), ("glass", glass), ("scene", scenes)):
        for k in keys:
            if kind == "scene" and k == "flat":
                continue
            assert f'data-vg-{kind}="{k}"' in css, f"liquid-glass.css missing data-vg-{kind}=\"{k}\""
    pals = cat["PALETTES"]
    assert len(pals) >= 12, "need a broad palette range (pink girly .. darkest violet .. neon gamer)"
    for k, pal in pals.items():
        assert all(x in pal for x in ("hue", "hue2", "tint", "depth", "glow", "appearance")), f"palette {k} incomplete"
    for key, p in presets.items():
        assert not p.get("palette") or p["palette"] in pals, f"preset {key}: unknown palette"
    looks = cat["LOOKS"]
    with open(os.path.join(EXT_DIR, "newtab", "looks.css"), "r", encoding="utf-8") as f:
        looks_css = f.read()
    for k in looks:
        if k != "classic":
            assert f'data-vg-look="{k}"' in looks_css, f"looks.css missing look {k}"
    for key, p in presets.items():
        assert p.get("look") in looks, f"preset {key}: needs a look"
    assert len({p["look"] for p in presets.values()}) >= 5, "presets should span >= 5 structural looks"
    print(f"[PASS] {len(presets)} presets / {len(glass)} glass types / {len(tex)-1} textures / {len(scenes)} scenes implemented in CSS.")


def check_youtube_safety():
    """Regression guards so no setting can silently disable YouTube (or other SPAs)."""
    read = lambda rel: open(os.path.join(EXT_DIR, rel), "r", encoding="utf-8").read()
    bg, css, gg = read("background.js"), read("content/content.css"), read("content/global_glass.js")
    blur, fx = read("content/privacy_blur.js"), read("content/fx.js")

    assert re.search(r"hideClutter:\s*false", bg), "hideClutter must default to false (it hides the YouTube home feed)"
    assert not re.search(r"vg-global-reskin\s+(header|nav|aside)", css), "global reskin must not backdrop-filter header/nav/aside"
    assert "PLATFORM_HOSTS" in gg, "global reskin must skip platform hosts (YouTube/Twitch/Discord/Kick)"
    assert "createElement(\"span\")" not in blur and "replaceChild" not in blur, "privacy blur must not mutate page DOM"
    assert "CSS.highlights" in blur, "privacy blur must use the CSS Custom Highlight API"
    assert "fullscreenchange" in fx and "vg-fs" in fx, "custom cursor must yield to fullscreen video"
    assert re.search(r"vg-custom-cursor:not\(\.vg-fs\)", css), "native cursor may only be hidden outside fullscreen"
    assert not re.search(r"vg-yt-cinema-dim[^{]*\{[^}]*opacity:\s*0\.2", css), "cinema dim must stay readable"
    assert "backdrop-filter" not in "".join(re.findall(r"#masthead-container[^{]*\{[^}]*\}", css)), "never backdrop-filter the YouTube masthead"

    html = read("newtab/newtab.html")
    assert "cardkit.js" in html and "VGCardKit" in read("newtab/newtab.js"), "card kit must be loaded and applied on render"
    assert "cardStyle" in bg, "cardStyle default missing"

    # every YouTube popup toggle must map to a default, a class and a CSS rule
    popup = read("popup/popup.html")
    keys = re.findall(r'data-yt="(\w+)"', popup)
    class_map = {"hideShorts": "no-shorts", "hideHomeFeed": "no-home", "hideComments": "no-comments",
                 "hideRelated": "no-related", "minimalHeader": "min-header", "hideEndscreens": "no-endscreens",
                 "cinemaDim": "cinema-dim"}
    for k in keys:
        assert re.search(rf"{k}:\s*false", bg), f"youtube.{k} missing default"
        assert f"vg-yt-{class_map[k]}" in gg and f"vg-yt-{class_map[k]}" in css, f"youtube.{k} not wired to CSS"
    print(f"[PASS] YouTube-safety guards verified ({len(keys)} YouTube toggles wired, all default OFF).")


def _firefox_manifest(raw_manifest_bytes):
    m = json.loads(raw_manifest_bytes.decode("utf-8"))
    m["permissions"] = [p for p in m.get("permissions", []) if p != "sidePanel"]
    sp = m.pop("side_panel", None)
    if sp and "default_path" in sp:
        m["sidebar_action"] = {
            "default_panel": sp["default_path"],
            "default_title": m.get("name", "VelvetGlass"),
            "default_icon": m.get("icons", {}),
        }
    m["browser_specific_settings"] = {
        "gecko": {
            "id": "velvetglass@atharvapatil.tech",
            "strict_min_version": "121.0",
        }
    }
    return json.dumps(m, indent=2).encode("utf-8")


def package_zips():
    with open(os.path.join(EXT_DIR, "manifest.json"), "r", encoding="utf-8") as f:
        ver = json.load(f)["version"]
    dist = os.path.join(ROOT, "dist")
    os.makedirs(dist, exist_ok=True)
    targets = [
        (f"velvetglass-v{ver}-chromium.zip", EXT_DIR, False),
        (f"velvetglass-v{ver}-firefox-mv3.zip", EXT_DIR, True),
        (f"velvetglass-v{ver}-chrome-theme.zip", THEME_DIR, False),
    ]
    for name, src, is_firefox in targets:
        out = os.path.join(dist, name)
        with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as zf:
            for r, _, fns in os.walk(src):
                for fn in fns:
                    full = os.path.join(r, fn)
                    rel = os.path.relpath(full, src)
                    if is_firefox and rel == "manifest.json":
                        with open(full, "rb") as mf:
                            zf.writestr(rel, _firefox_manifest(mf.read()))
                    else:
                        zf.write(full, rel)
        print(f"[PACK] Built {out}")


def check_license_and_notice():
    with open(os.path.join(ROOT, "LICENSE"), "r", encoding="utf-8") as f:
        lic = f.read()
    assert lic.lstrip().startswith("GNU GENERAL PUBLIC LICENSE"), "LICENSE must start verbatim with GNU GENERAL PUBLIC LICENSE for SPDX GPL-3.0 detection"
    with open(os.path.join(ROOT, "NOTICE"), "r", encoding="utf-8") as f:
        notice = f.read()
    assert "P4inz Interactive Labs" in notice and "p4inz-code" in notice, "NOTICE missing author copyright"
    print("[PASS] Verbatim GPL-3.0 LICENSE & author NOTICE verified.")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--package", action="store_true", help="Build release zip archives in dist/")
    args = parser.parse_args()

    check_manifests()
    check_js_syntax()
    check_security_hygiene()
    check_dom_ids()
    check_presets_and_textures()
    check_youtube_safety()
    check_license_and_notice()
    if args.package:
        package_zips()


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"[FAIL] {exc}", file=sys.stderr)
        sys.exit(1)
