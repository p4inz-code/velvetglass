/* VelvetGlass — Zero-FOUC Pre-Paint (runs synchronously before body renders) */
(() => {
  try {
    const raw = localStorage.getItem("vg_prepaint");
    if (!raw) return;
    const p = JSON.parse(raw);
    const root = document.documentElement;
    if (p.theme) root.setAttribute("data-theme", p.theme);
    if (p.attrs) Object.entries(p.attrs).forEach(([k, v]) => v && root.setAttribute(k, v));
    if (p.vars) Object.entries(p.vars).forEach(([k, v]) => v != null && root.style.setProperty(k, String(v)));
  } catch {}
})();
