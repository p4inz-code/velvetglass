/* VelvetGlass — Preset, Glass-Type, Texture & Scene catalog (single source of truth for all extension pages). */
window.VGPresets = (() => {
  // Glass types: physical behaviour of the surface (blur / opacity / saturation / rim light).
  const GLASS_TYPES = {
    clear:   { label: "Clear Glass",     blur: 10, opacity: 0.34, saturation: 175, rim: 34 },
    frosted: { label: "Frosted Glass",   blur: 28, opacity: 0.62, saturation: 140, rim: 16 },
    smoked:  { label: "Smoked Glass",    blur: 16, opacity: 0.82, saturation: 110, rim: 10 },
    liquid:  { label: "Liquid Glass",    blur: 24, opacity: 0.46, saturation: 200, rim: 30 },
    acrylic: { label: "Acrylic",         blur: 34, opacity: 0.70, saturation: 160, rim: 18 },
    prism:   { label: "Prism (Iridescent)", blur: 20, opacity: 0.40, saturation: 210, rim: 36 },
    milk:    { label: "Milk Glass",      blur: 22, opacity: 0.84, saturation: 120, rim: 22 }
  };

  // Surface textures (pure CSS / inline SVG — rendered in liquid-glass.css).
  const TEXTURES = {
    none:    "No Texture",
    grain:   "Film Grain",
    frost:   "Frost Crystals",
    rain:    "Rain on Glass",
    dew:     "Morning Dew",
    cloth:   "Woven Cloth",
    suede:   "Soft Suede",
    carbon:  "Carbon Fiber",
    brushed: "Brushed Metal",
    paper:   "Paper Fibre",
    crystal: "Crystal Facets",
    silk:    "Silk Sheen",
    mesh:    "Fine Mesh Grid"
  };

  // Backdrop scenes shown behind the cards on the New Tab when no wallpaper is set.
  const SCENES = {
    flat:      "Clean Flat",
    bokeh:     "Night Bokeh",
    aurora:    "Aurora Glow",
    dusk:      "Dusk Gradient",
    mesh:      "Mesh Blobs",
    spotlight: "Top Spotlight",
    horizon:   "Horizon Band",
    bloom:     "Soft Bloom",
    noir:      "Noir Vignette"
  };

  // Looks change STRUCTURE (type, clock, card shape, framing) — not just colour. Implemented in newtab/looks.css.
  const LOOKS = {
    classic:  "Classic Glass",
    pearl:    "Pearl Pill (airy, thin type)",
    soft:     "Soft Widgets (tactile, rounded)",
    academia: "Dark Academia (gold frames, serif)",
    window:   "Rainy Window (pane frames)",
    y2k:      "Y2K Chrome (title-bar windows)",
    terminal: "Terminal (mono, scanlines)"
  };

  const base = { tint: 30, radius: 16, font: "system", fontWeight: "500", canvasPreset: "none" };

  // 14 curated aesthetics. Every preset owns a hue, a glass type, a texture and a backdrop scene.
  const PRESETS = {
    obsidian: { name: "Neutral Obsidian", hue: 220, ...base, tint: 8,  radius: 16, glassType: "frosted", texture: "grain",   textureOpacity: 30, scene: "spotlight", look: "classic" },
    slate:    { name: "Slate Mist",       hue: 214, ...base, tint: 24, radius: 14, glassType: "milk",    texture: "frost",   textureOpacity: 45, scene: "horizon", look: "pearl" },
    ocean:    { name: "Ocean Dew",        hue: 198, ...base, tint: 46, radius: 20, glassType: "clear",   texture: "dew",     textureOpacity: 55, scene: "aurora", look: "pearl" },
    violet:   { name: "Violet Dream",     hue: 272, ...base, tint: 48, radius: 22, glassType: "liquid",  texture: "silk",    textureOpacity: 40, scene: "dusk", look: "pearl" },
    emerald:  { name: "Emerald Moss",     hue: 156, ...base, tint: 40, radius: 16, glassType: "smoked",  texture: "suede",   textureOpacity: 60, scene: "noir", look: "classic" },
    amber:    { name: "Amber Linen",      hue: 34,  ...base, tint: 46, radius: 12, glassType: "acrylic", texture: "cloth",   textureOpacity: 55, scene: "horizon", look: "soft" },
    rose:     { name: "Rose Quartz",      hue: 342, ...base, tint: 44, radius: 24, glassType: "prism",   texture: "crystal", textureOpacity: 50, scene: "bloom", look: "soft" },
    mono:     { name: "Mono Carbon",      hue: 0,   ...base, tint: 0,  radius: 8,  glassType: "smoked",  texture: "carbon",  textureOpacity: 45, scene: "noir", look: "terminal" },
    rainy:    { name: "Rainy Window",     hue: 208, ...base, tint: 22, radius: 18, glassType: "clear",   texture: "rain",    textureOpacity: 70, scene: "bokeh",     canvasPreset: "rain", look: "window" },
    academia: { name: "Dark Academia",    hue: 28,  ...base, tint: 30, radius: 6,  glassType: "smoked",  texture: "paper",   textureOpacity: 55, scene: "spotlight", font: "serif", look: "academia" },
    vapor:    { name: "Vapor Y2K",        hue: 300, ...base, tint: 60, radius: 26, glassType: "prism",   texture: "mesh",    textureOpacity: 50, scene: "mesh", look: "y2k" },
    steel:    { name: "Brushed Steel",    hue: 210, ...base, tint: 10, radius: 10, glassType: "acrylic", texture: "brushed", textureOpacity: 60, scene: "horizon", look: "classic" },
    cyber:    { name: "Neon Cyber",       hue: 168, ...base, tint: 70, radius: 4,  glassType: "smoked",  texture: "mesh",    textureOpacity: 55, scene: "mesh",     canvasPreset: "grid", font: "mono", look: "terminal" },
    sakura:   { name: "Sakura Milk",      hue: 335, ...base, tint: 40, radius: 28, glassType: "milk",    texture: "paper",   textureOpacity: 40, scene: "bloom", look: "soft", appearance: "light" },
    aurora:   { name: "Aurora Veil",      hue: 172, ...base, tint: 55, radius: 22, glassType: "liquid",  texture: "grain",   textureOpacity: 40, scene: "aurora",   canvasPreset: "aurora", look: "pearl" }
  };

  /** Build the glass-state patch produced by picking a preset. */
  function presetPatch(key) {
    const p = PRESETS[key];
    if (!p) return null;
    const g = GLASS_TYPES[p.glassType] || GLASS_TYPES.frosted;
    return {
      presetName: key,
      hue: p.hue, tint: p.tint, radius: p.radius,
      blur: g.blur, opacity: g.opacity, saturation: g.saturation, rim: g.rim,
      glassType: p.glassType, texture: p.texture, textureOpacity: p.textureOpacity, scene: p.scene,
      canvasPreset: p.canvasPreset, font: p.font, fontWeight: p.fontWeight, look: p.look || "classic",
      ...(p.appearance ? { appearance: p.appearance } : {})
    };
  }

  /** Patch produced by picking only a glass type (keeps the rest of the look). */
  function glassPatch(key) {
    const g = GLASS_TYPES[key];
    if (!g) return null;
    return { presetName: "custom", glassType: key, blur: g.blur, opacity: g.opacity, saturation: g.saturation, rim: g.rim };
  }

  /** Set the data-* attributes + CSS vars that drive texture/glass/scene rendering. */
  function applyAttrs(glass, el = document.documentElement) {
    el.setAttribute("data-vg-glass", GLASS_TYPES[glass?.glassType] ? glass.glassType : "frosted");
    el.setAttribute("data-vg-texture", TEXTURES[glass?.texture] ? glass.texture : "none");
    el.setAttribute("data-vg-look", LOOKS[glass?.look] ? glass.look : "classic");
    el.setAttribute("data-vg-scene", SCENES[glass?.scene] ? glass.scene : "flat");
    el.style.setProperty("--vg-tex-op", String(Math.max(0, Math.min(100, Number(glass?.textureOpacity ?? 30))) / 100));
  }

  return { GLASS_TYPES, TEXTURES, SCENES, LOOKS, PRESETS, presetPatch, glassPatch, applyAttrs };
})();
