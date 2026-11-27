(() => {
  const SHORTENERS = new Set([
    "bit.ly", "tinyurl.com", "t.co", "rb.gy", "is.gd", "cutt.ly", "ow.ly", "shorturl.at"
  ]);

  const LOOKALIKE_PATTERNS = [
    /dlscord/i, /discorcl/i, /steancommunity/i, /steamcornmunity/i,
    /tw1tch/i, /tvvitch/i, /paypa1/i, /arnazon/i, /^xn--/i
  ];

  const DANGER_EXT_RE = /\.(exe|scr|bat|cmd|msi|ps1|vbs)(\?|#|$)/i;
  const IP_HOST_RE = /^\d{1,3}(?:\.\d{1,3}){3}$/;

  let observer = null;
  let scanTimer = null;

  function assessUrl(href) {
    try {
      const url = new URL(href, location.href);
      if (url.protocol !== "http:" && url.protocol !== "https:") return null;
      const host = url.hostname.toLowerCase();

      if (DANGER_EXT_RE.test(url.pathname)) {
        return { level: "high", label: "Executable", reason: "Direct executable download link" };
      }
      if (IP_HOST_RE.test(host)) {
        return { level: "high", label: "Raw IP", reason: "Direct IP address URL instead of domain" };
      }
      if (LOOKALIKE_PATTERNS.some((re) => re.test(host))) {
        return { level: "high", label: "Lookalike", reason: `Suspicious domain: ${host}` };
      }
      if (SHORTENERS.has(host)) {
        return { level: "med", label: "Shortener", reason: `Shortened URL (${host}) hides destination` };
      }
    } catch {
      return null;
    }
    return null;
  }

  function clearBadges() {
    document.querySelectorAll(".vg-link-warn").forEach((el) => el.remove());
    document.querySelectorAll("a[data-vg-checked]").forEach((a) => {
      delete a.dataset.vgChecked;
    });
  }

  function scanLinks(root) {
    if (!root) return;
    root.querySelectorAll("a[href]:not([data-vg-checked])").forEach((a) => {
      a.dataset.vgChecked = "1";
      if (a.closest(".vg-widget, #vg-panic-overlay")) return;
      const risk = assessUrl(a.href);
      if (!risk) return;

      const badge = document.createElement("span");
      badge.className = `vg-link-warn vg-risk-${risk.level}`;
      badge.textContent = risk.label;
      badge.title = `VelvetGlass Link Shield: ${risk.reason}`;
      a.insertAdjacentElement("afterend", badge);

      if (risk.level === "high") {
        a.addEventListener(
          "click",
          (e) => {
            if (!confirm(`VelvetGlass Link Shield Warning:\n${risk.reason}\n\nOpen ${a.href} anyway?`)) {
              e.preventDefault();
            }
          },
          { capture: true }
        );
      }
    });
  }

  function sync(state) {
    const enabled = Boolean(state?.modules?.linkShield);
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (!enabled) {
      clearBadges();
      return;
    }
    if (!document.body) return;
    scanLinks(document.body);

    observer = new MutationObserver(() => {
      if (scanTimer) return;
      scanTimer = setTimeout(() => {
        scanTimer = null;
        if (document.body) scanLinks(document.body);
      }, 350);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  window.VelvetGlass.onStateChange(sync);
})();
