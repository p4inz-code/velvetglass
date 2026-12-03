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
    starry:    "Starry Night (moon & stars)",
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
    terminal: "Terminal (mono, scanlines)",
    hud:      "Gamer HUD (corner brackets, neon edges)",
    scrapbook:"Scrapbook (stickers, tape, tilt)"
  };


  // Palettes: pure colour sets. They mix freely with any look / glass / texture / scene.
  // hue = primary, hue2 = secondary, tint = colour intensity, depth = background darkness (0 deep .. 100 pale), glow = neon edge.
  const PALETTES = {
    obsidian:  { label: "Neutral Obsidian",   hue: 220, hue2: 250, tint: 8,  depth: 35, glow: 0,  appearance: "dark" },
    girly:     { label: "Pink Girly",         hue: 328, hue2: 345, tint: 72, depth: 12, glow: 8,  appearance: "light" },
    coquette:  { label: "Coquette Blush",     hue: 346, hue2: 22,  tint: 55, depth: 8,  glow: 0,  appearance: "light" },
    bubblegum: { label: "Bubblegum Pop",      hue: 318, hue2: 190, tint: 80, depth: 14, glow: 12, appearance: "light" },
    borahae:   { label: "Borahae Lilac (BTS)",hue: 262, hue2: 286, tint: 58, depth: 10, glow: 6,  appearance: "light" },
    armynight: { label: "ARMY Night Purple",  hue: 266, hue2: 292, tint: 62, depth: 38, glow: 22, appearance: "dark" },
    violet:    { label: "Royal Violet",       hue: 272, hue2: 300, tint: 55, depth: 30, glow: 14, appearance: "dark" },
    darkviolet:{ label: "Darkest Violet",     hue: 276, hue2: 296, tint: 78, depth: 4,  glow: 18, appearance: "dark" },
    gamer:     { label: "Neon Gamer",         hue: 285, hue2: 185, tint: 85, depth: 8,  glow: 60, appearance: "dark" },
    toxic:     { label: "Toxic Green",        hue: 132, hue2: 168, tint: 75, depth: 8,  glow: 50, appearance: "dark" },
    crimson:   { label: "Crimson Ops",        hue: 352, hue2: 18,  tint: 70, depth: 8,  glow: 40, appearance: "dark" },
    ocean:     { label: "Deep Ocean",         hue: 200, hue2: 172, tint: 60, depth: 24, glow: 14, appearance: "dark" },
    sunset:    { label: "Sunset Peach",       hue: 18,  hue2: 330, tint: 70, depth: 14, glow: 6,  appearance: "light" },
    matcha:    { label: "Matcha Cream",       hue: 98,  hue2: 62,  tint: 40, depth: 12, glow: 0,  appearance: "light" },
    mono:      { label: "Mono Ink",           hue: 0,   hue2: 0,   tint: 0,  depth: 30, glow: 0,  appearance: "dark" }
  };

  function palettePatch(key) {
    const p = PALETTES[key];
    if (!p) return null;
    return { presetName: "custom", palette: key, hue: p.hue, hue2: p.hue2, tint: p.tint, depth: p.depth, glow: p.glow, appearance: p.appearance };
  }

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
    borahae:  { name: "Borahae Dream",    palette: "borahae",   ...base, radius: 26, glassType: "milk",    texture: "silk",    textureOpacity: 45, scene: "starry",    look: "scrapbook" },
    armynight:{ name: "ARMY Night",       palette: "armynight", ...base, radius: 20, glassType: "liquid",  texture: "grain",   textureOpacity: 35, scene: "starry",    look: "pearl" },
    girly:    { name: "Pink Girly",       palette: "girly",     ...base, radius: 28, glassType: "milk",    texture: "dew",     textureOpacity: 50, scene: "bloom",     look: "scrapbook" },
    coquette: { name: "Coquette Blush",   palette: "coquette",  ...base, radius: 26, glassType: "clear",   texture: "paper",   textureOpacity: 45, scene: "bloom",     look: "soft", font: "script" },
    darkviolet:{ name: "Darkest Violet",  palette: "darkviolet",...base, radius: 18, glassType: "smoked",  texture: "grain",   textureOpacity: 40, scene: "spotlight", look: "pearl" },
    gamer:    { name: "Neon Gamer HUD",   palette: "gamer",     ...base, radius: 4,  glassType: "smoked",  texture: "mesh",    textureOpacity: 50, scene: "mesh",      look: "hud", font: "grotesk", canvasPreset: "grid" },
    rgbflow:  { name: "RGB Flow",         palette: "gamer",     ...base, radius: 10, glassType: "prism",   texture: "carbon",  textureOpacity: 45, scene: "aurora",    look: "hud", font: "grotesk", hueCycle: 35 },
    toxic:    { name: "Toxic Ops",        palette: "toxic",     ...base, radius: 2,  glassType: "smoked",  texture: "carbon",  textureOpacity: 50, scene: "noir",      look: "hud", font: "mono" },
    aurora:   { name: "Aurora Veil",      hue: 172, ...base, tint: 55, radius: 22, glassType: "liquid",  texture: "grain",   textureOpacity: 40, scene: "aurora",   canvasPreset: "aurora", look: "pearl" }
  };

  /** Build the glass-state patch produced by picking a preset. */
  function presetPatch(key) {
    const p = PRESETS[key];
    if (!p) return null;
    const g = GLASS_TYPES[p.glassType] || GLASS_TYPES.frosted;
    const pal = p.palette ? PALETTES[p.palette] : null;
    return {
      presetName: key,
      palette: p.palette || "custom",
      hue: pal ? pal.hue : p.hue, hue2: pal ? pal.hue2 : (p.hue + 50) % 360,
      tint: pal ? pal.tint : p.tint, depth: pal ? pal.depth : 35, glow: pal ? pal.glow : 0,
      radius: p.radius,
      blur: g.blur, opacity: g.opacity, saturation: g.saturation, rim: g.rim,
      glassType: p.glassType, texture: p.texture, textureOpacity: p.textureOpacity, scene: p.scene,
      canvasPreset: p.canvasPreset || "none", font: p.font || "system", fontWeight: p.fontWeight || "500",
      look: p.look || "classic", hueCycle: p.hueCycle || 0,
      ...(pal ? { appearance: pal.appearance } : (p.appearance ? { appearance: p.appearance } : {}))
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
    const dark = glass?.appearance !== "light";
    const depth = Math.max(0, Math.min(100, Number(glass?.depth ?? 35)));
    el.style.setProperty("--vg-sb", dark ? `${(2 + depth * 0.12).toFixed(1)}%` : `${(99 - depth * 0.16).toFixed(1)}%`);
    el.style.setProperty("--vg-hue2", String(glass?.hue2 ?? (((glass?.hue ?? 220) + 50) % 360)));
    el.style.setProperty("--vg-glow", String(Math.max(0, Math.min(100, Number(glass?.glow ?? 0))) / 100));
    el.style.setProperty("--vg-tex-op", String(Math.max(0, Math.min(100, Number(glass?.textureOpacity ?? 30))) / 100));
  }

  return { GLASS_TYPES, TEXTURES, SCENES, LOOKS, PALETTES, palettePatch, PRESETS, presetPatch, glassPatch, applyAttrs };
})();
