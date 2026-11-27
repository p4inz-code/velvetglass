(() => {
  const EMAIL_RE = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;
  const IPV4_RE = /\b(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}\b/g;
  const TOKEN_RE = /\b(?:sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})\b/g;

  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "SELECT", "CODE", "PRE"]);
  let observer = null;
  let scanTimer = null;

  function escapeRe(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function buildRegex(privacy) {
    const parts = [];
    if (privacy.blurEmails) parts.push(EMAIL_RE.source);
    if (privacy.blurIps) parts.push(IPV4_RE.source);
    if (privacy.blurTokens) parts.push(TOKEN_RE.source);

    const kws = Array.isArray(privacy.customKeywords) ? privacy.customKeywords : [];
    kws.forEach((kw) => {
      const clean = String(kw || "").trim();
      if (clean.length >= 2) parts.push(escapeRe(clean));
    });

    return parts.length ? new RegExp(parts.join("|"), "gi") : null;
  }

  function clearBlurs() {
    document.querySelectorAll("span.vg-blur").forEach((span) => {
      span.replaceWith(document.createTextNode(span.textContent || ""));
    });
  }

  function scanNode(root, regex) {
    if (!root || !regex) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || SKIP_TAGS.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
        if (parent.closest(".vg-blur, .vg-widget, #vg-panic-overlay")) return NodeFilter.FILTER_REJECT;
        if (!node.nodeValue || !regex.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
        regex.lastIndex = 0;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    const matches = [];
    let current;
    while ((current = walker.nextNode())) matches.push(current);

    for (const textNode of matches) {
      const text = textNode.nodeValue;
      regex.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let lastIndex = 0;
      let match;

      while ((match = regex.exec(text)) !== null) {
        if (match.index > lastIndex) {
          frag.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
        }
        const span = document.createElement("span");
        span.className = "vg-blur";
        span.title = "Protected by VelvetGlass Privacy Blur";
        span.textContent = match[0];
        frag.appendChild(span);
        lastIndex = regex.lastIndex;
      }
      if (lastIndex < text.length) {
        frag.appendChild(document.createTextNode(text.slice(lastIndex)));
      }
      textNode.parentNode?.replaceChild(frag, textNode);
    }
  }

  function sync(state) {
    const enabled = Boolean(state?.modules?.privacyBlur);
    const privacy = state?.privacy || {};
    const isDiscord = location.hostname.includes("discord.com");

    document.documentElement.classList.toggle(
      "vg-blur-discord-dms",
      enabled && isDiscord && Boolean(privacy.blurDiscordDms)
    );

    if (observer) {
      observer.disconnect();
      observer = null;
    }

    if (!enabled) {
      clearBlurs();
      return;
    }

    const regex = buildRegex(privacy);
    clearBlurs();
    if (!regex || !document.body) return;

    scanNode(document.body, regex);

    observer = new MutationObserver(() => {
      if (scanTimer) return;
      scanTimer = setTimeout(() => {
        scanTimer = null;
        if (document.body) scanNode(document.body, regex);
      }, 250);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  window.VelvetGlass.onStateChange(sync);
})();
