(() => {
  // Platforms that ship their own dark mode and dense SPA UIs: never force-reskin the page body there
  // (they get their own opt-in skin instead).
  const PLATFORM_HOSTS = ["youtube.com", "twitch.tv", "discord.com", "kick.com"];
  const SKIN_CLASSES = ["vg-skin-twitch", "vg-skin-youtube", "vg-skin-discord", "vg-skin-kick"];

  function sync(state) {
    const root = document.documentElement;
    const glass = state?.glass || {};
    const mods = state?.modules || {};
    const host = location.hostname.toLowerCase();
    const excluded = Array.isArray(glass.excludedHosts) && glass.excludedHosts.includes(host);

    root.classList.toggle("vg-scrollbars", Boolean(mods.glassScrollbars));
    const onPlatform = PLATFORM_HOSTS.some((h) => host === h || host.endsWith("." + h));
    root.classList.toggle("vg-global-reskin", Boolean(glass.globalReskin) && !excluded && !onPlatform);
    root.classList.toggle("vg-hide-clutter", Boolean(glass.hideClutter) && !excluded);
    root.classList.toggle("vg-smooth-anim", glass.smoothAnimations !== false);

    const yt = glass.youtube || {};
    const onYt = (host === "youtube.com" || host.endsWith(".youtube.com")) && !excluded;
    root.classList.toggle("vg-yt-no-shorts", onYt && Boolean(yt.hideShorts));
    root.classList.toggle("vg-yt-no-home", onYt && Boolean(yt.hideHomeFeed));
    root.classList.toggle("vg-yt-no-comments", onYt && Boolean(yt.hideComments));
    root.classList.toggle("vg-yt-no-related", onYt && Boolean(yt.hideRelated));
    root.classList.toggle("vg-yt-min-header", onYt && Boolean(yt.minimalHeader));
    root.classList.toggle("vg-yt-no-endscreens", onYt && Boolean(yt.hideEndscreens));
    root.classList.toggle("vg-yt-cinema-dim", onYt && Boolean(yt.cinemaDim));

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
