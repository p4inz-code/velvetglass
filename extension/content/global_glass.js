(() => {
  const SKIN_CLASSES = ["vg-skin-twitch", "vg-skin-youtube", "vg-skin-discord", "vg-skin-kick"];

  function sync(state) {
    const root = document.documentElement;
    const glass = state?.glass || {};
    const mods = state?.modules || {};
    const host = location.hostname.toLowerCase();
    const excluded = Array.isArray(glass.excludedHosts) && glass.excludedHosts.includes(host);

    root.classList.toggle("vg-scrollbars", Boolean(mods.glassScrollbars));
    root.classList.toggle("vg-global-reskin", Boolean(glass.globalReskin) && !excluded);
    root.classList.toggle("vg-hide-clutter", Boolean(glass.hideClutter) && !excluded);

    SKIN_CLASSES.forEach((c) => root.classList.remove(c));
    const skins = glass.siteSkins || {};
    if (!excluded) {
      if (host.includes("twitch.tv") && skins.twitch) root.classList.add("vg-skin-twitch");
      else if (host.includes("youtube.com") && skins.youtube) root.classList.add("vg-skin-youtube");
      else if (host.includes("discord.com") && skins.discord) root.classList.add("vg-skin-discord");
      else if (host.includes("kick.com") && skins.kick) root.classList.add("vg-skin-kick");
    }

    // Per-site + global custom CSS
    const perSite = glass.perSiteCss || {};
    const cssText = [perSite["*"] || "", perSite[host] || ""].filter(Boolean).join("\n");
    let styleEl = document.getElementById("vg-site-css");
    if (cssText.trim() && !excluded) {
      if (!styleEl) {
        styleEl = document.createElement("style");
        styleEl.id = "vg-site-css";
        document.head?.appendChild(styleEl);
      }
      styleEl.textContent = cssText;
    } else if (styleEl) {
      styleEl.remove();
    }
  }

  window.VelvetGlass.onStateChange(sync);
})();
