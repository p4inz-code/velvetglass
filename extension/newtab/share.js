/* VelvetGlass — Share Codes (vg1:...), Flex-My-Setup PNG Exporter & Safe Math Parser */
window.VGShare = (() => {
  const GLASS_KEYS = [
    "appearance", "presetName", "glassType", "texture", "textureOpacity",
    "scene", "look", "palette", "hue", "hue2", "tint", "depth", "hueCycle",
    "blur", "opacity", "rim", "radius", "saturation", "glow", "font",
    "fontWeight", "letterSpacing"
  ];
  const NUM_BOUNDS = {
    hue: [0, 360], hue2: [0, 360], tint: [0, 100], depth: [0, 100],
    hueCycle: [0, 100], textureOpacity: [0, 100], blur: [0, 44],
    opacity: [0.15, 0.98], rim: [0, 50], radius: [0, 44],
    saturation: [80, 220], glow: [0, 100]
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function encode(glass = {}, cardStyle = {}) {
    const g = {};
    GLASS_KEYS.forEach((k) => { if (glass[k] !== undefined) g[k] = glass[k]; });
    const payload = { v: 1, g };
    if (cardStyle && Object.keys(cardStyle).length) payload.c = cardStyle;
    const bytes = new TextEncoder().encode(JSON.stringify(payload));
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return "vg1:" + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decode(raw) {
    const s = String(raw || "").trim();
    if (!s.startsWith("vg1:")) return null;
    const b64 = s.slice(4).replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed || parsed.v !== 1 || typeof parsed.g !== "object") return null;

    const glass = {};
    for (const k of GLASS_KEYS) {
      const val = parsed.g[k];
      if (val === undefined) continue;
      if (NUM_BOUNDS[k]) {
        const n = Number(val);
        if (Number.isFinite(n)) glass[k] = clamp(n, NUM_BOUNDS[k][0], NUM_BOUNDS[k][1]);
      } else if (typeof val === "string" && /^[a-z0-9_-]{1,32}$/i.test(val)) {
        glass[k] = val;
      }
    }

    const cardStyle = {};
    if (parsed.c && typeof parsed.c === "object") {
      for (const [id, cfg] of Object.entries(parsed.c)) {
        if (!/^[a-z0-9_-]{1,32}$/i.test(id) || !cfg || typeof cfg !== "object") continue;
        const clean = {};
        if (Number.isFinite(cfg.span)) clean.span = clamp(Math.round(cfg.span), 1, 4);
        if (Number.isFinite(cfg.h)) clean.h = clamp(Math.round(cfg.h), 100, 900);
        if (Number.isFinite(cfg.w)) clean.w = clamp(Math.round(cfg.w), 200, 1400);
        if (Number.isFinite(cfg.hue)) clean.hue = clamp(Math.round(cfg.hue), 0, 360);
        if (Number.isFinite(cfg.opacity)) clean.opacity = clamp(Math.round(cfg.opacity), 20, 95);
        if (Number.isFinite(cfg.blur)) clean.blur = clamp(Math.round(cfg.blur), 0, 44);
        if (Number.isFinite(cfg.radius)) clean.radius = clamp(Math.round(cfg.radius), 0, 44);
        if (Number.isFinite(cfg.glow)) clean.glow = clamp(Math.round(cfg.glow), 0, 100);
        if (typeof cfg.tex === "string" && /^[a-z0-9_-]{1,24}$/i.test(cfg.tex)) clean.tex = cfg.tex;
        if (Object.keys(clean).length) cardStyle[id] = clean;
      }
    }
    return { glass, cardStyle };
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function exportSnapshot(state) {
    const g = state?.glass || {};
    const nt = state?.newtab || {};
    const light = g.appearance === "light";
    const hue = Number(g.hue ?? 220);
    const hue2 = Number(g.hue2 ?? (hue + 50) % 360);

    const c = document.createElement("canvas");
    c.width = 1280;
    c.height = 720;
    const ctx = c.getContext("2d");

    // Backdrop gradient matching user's hues
    const grad = ctx.createLinearGradient(0, 0, 1280, 720);
    if (light) {
      grad.addColorStop(0, `hsl(${hue}, 38%, 94%)`);
      grad.addColorStop(1, `hsl(${hue2}, 34%, 88%)`);
    } else {
      grad.addColorStop(0, `hsl(${hue}, 32%, 8%)`);
      grad.addColorStop(0.55, `hsl(${hue2}, 28%, 12%)`);
      grad.addColorStop(1, `hsl(${hue}, 26%, 6%)`);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1280, 720);

    // Ambient spotlight orbs
    const orb1 = ctx.createRadialGradient(280, 180, 20, 280, 180, 420);
    orb1.addColorStop(0, `hsla(${hue}, 85%, 60%, ${light ? 0.22 : 0.28})`);
    orb1.addColorStop(1, "transparent");
    ctx.fillStyle = orb1;
    ctx.fillRect(0, 0, 1280, 720);

    const orb2 = ctx.createRadialGradient(980, 520, 20, 980, 520, 420);
    orb2.addColorStop(0, `hsla(${hue2}, 85%, 60%, ${light ? 0.18 : 0.24})`);
    orb2.addColorStop(1, "transparent");
    ctx.fillStyle = orb2;
    ctx.fillRect(0, 0, 1280, 720);

    // Center frosted showcase card (no personal notes/emails)
    const r = Math.min(36, Math.max(12, Number(g.radius ?? 18)));
    roundRect(ctx, 180, 110, 920, 500, r);
    ctx.fillStyle = light ? "rgba(255,255,255,0.72)" : "rgba(18,20,28,0.68)";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = light ? "rgba(255,255,255,0.9)" : `hsla(${hue}, 70%, 75%, 0.28)`;
    ctx.stroke();

    // Clock preview
    const now = new Date();
    const clockStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: !nt.clock24h });
    ctx.fillStyle = light ? "#111827" : "#f9fafb";
    ctx.font = "700 92px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(clockStr, 640, 275);

    ctx.fillStyle = light ? "rgba(17,24,39,0.62)" : "rgba(249,250,251,0.65)";
    ctx.font = "600 18px system-ui, -apple-system, sans-serif";
    ctx.fillText("MY VELVETGLASS WORKSPACE", 640, 322);

    // Spec pills (safe public metadata only)
    const pills = [
      `Preset: ${g.presetName || "custom"}`,
      `Glass: ${g.glassType || "frosted"}`,
      `Texture: ${g.texture || "grain"}`,
      `Look: ${g.look || "classic"}`,
      `Dock: ${(nt.shortcuts || []).length} apps`
    ];
    ctx.font = "600 15px system-ui, -apple-system, sans-serif";
    const totalW = pills.reduce((acc, t) => acc + ctx.measureText(t).width + 36, 0) + (pills.length - 1) * 10;
    let px = 640 - totalW / 2;
    pills.forEach((t) => {
      const pw = ctx.measureText(t).width + 36;
      roundRect(ctx, px, 368, pw, 36, 18);
      ctx.fillStyle = light ? "rgba(17,24,39,0.08)" : "rgba(255,255,255,0.1)";
      ctx.fill();
      ctx.fillStyle = light ? "#1f2937" : "#f3f4f6";
      ctx.fillText(t, px + pw / 2, 391);
      px += pw + 10;
    });

    // Share code preview + watermark
    const code = encode(g, nt.cardStyle).slice(0, 44) + "...";
    ctx.fillStyle = light ? "rgba(17,24,39,0.5)" : "rgba(255,255,255,0.5)";
    ctx.font = "500 14px ui-monospace, monospace";
    ctx.fillText(code, 640, 468);

    ctx.fillStyle = `hsl(${hue}, 80%, ${light ? 42 : 76}%)`;
    ctx.font = "700 16px system-ui, -apple-system, sans-serif";
    ctx.fillText("VelvetGlass v1.7.0 · github.com/p4inz-code/velvetglass", 640, 562);

    const fname = `velvetglass-${g.presetName || "setup"}.png`;
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = fname;
    a.click();
    return fname;
  }

  // Pure recursive-descent math parser (no eval / Function — 100% MV3 CSP-safe)
  function evalMath(raw) {
    const s = String(raw || "").trim().replace(/^=/, "").replace(/\s+/g, "");
    if (!s || !/^[0-9+\-*/%^().]+$/.test(s) || !/[+\-*/%^]/.test(s)) return null;
    let i = 0;
    const peek = () => s[i];
    const eat = () => s[i++];

    function parseExpr() {
      let v = parseTerm();
      while (peek() === "+" || peek() === "-") {
        const op = eat();
        v = op === "+" ? v + parseTerm() : v - parseTerm();
      }
      return v;
    }
    function parseTerm() {
      let v = parsePow();
      while (peek() === "*" || peek() === "/" || peek() === "%") {
        const op = eat();
        const r = parsePow();
        if (op === "*") v *= r;
        else if (op === "/") v = r === 0 ? NaN : v / r;
        else v %= r;
      }
      return v;
    }
    function parsePow() {
      let v = parseFactor();
      if (peek() === "^") { eat(); v = Math.pow(v, parsePow()); }
      return v;
    }
    function parseFactor() {
      if (peek() === "+") { eat(); return parseFactor(); }
      if (peek() === "-") { eat(); return -parseFactor(); }
      if (peek() === "(") {
        eat();
        const v = parseExpr();
        if (eat() !== ")") throw new Error("paren");
        return v;
      }
      const start = i;
      while (/[0-9.]/.test(peek() || "")) eat();
      if (i === start) throw new Error("num");
      const n = Number(s.slice(start, i));
      if (!Number.isFinite(n)) throw new Error("nan");
      return n;
    }

    try {
      const res = parseExpr();
      if (i !== s.length || !Number.isFinite(res)) return null;
      return Math.round(res * 1e6) / 1e6;
    } catch {
      return null;
    }
  }

  return { encode, decode, exportSnapshot, evalMath };
})();
