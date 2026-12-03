(() => {
  // Privacy Blur — uses the CSS Custom Highlight API, so the page DOM is NEVER modified.
  // (The previous implementation wrapped text nodes in <span>s, which can desync
  // framework-managed UIs such as YouTube / Discord / React.)
  const EMAIL_RE = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;
  const IPV4_RE = /\b(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}\b/g;
  const TOKEN_RE = /\b(?:sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})\b/g;

  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "SELECT", "CODE", "PRE"]);
  const HL_NAME = "vg-blur";
  const supported = typeof CSS !== "undefined" && CSS.highlights && typeof Highlight === "function";

  let observer = null;
  let scanTimer = null;
  let regex = null;
  let highlight = null;
  let rangeCount = 0;
  let peeking = false;
  let altToPeek = false;
  const pending = new Set();

  function escapeRe(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function buildRegex(privacy) {
    const parts = [];
    if (privacy.blurEmails) parts.push(EMAIL_RE.source);
    if (privacy.blurIps) parts.push(IPV4_RE.source);
    if (privacy.blurTokens) parts.push(TOKEN_RE.source);
    (Array.isArray(privacy.customKeywords) ? privacy.customKeywords : []).forEach((kw) => {
      const clean = String(kw || "").trim();
      if (clean.length >= 2) parts.push(escapeRe(clean));
    });
    return parts.length ? new RegExp(parts.join("|"), "gi") : null;
  }

  function publish() {
    if (!supported) return;
    if (peeking || !highlight || rangeCount === 0) CSS.highlights.delete(HL_NAME);
    else CSS.highlights.set(HL_NAME, highlight);
  }

  function reset() {
    highlight = supported ? new Highlight() : null;
    rangeCount = 0;
    pending.clear();
    if (supported) CSS.highlights.delete(HL_NAME);
  }

  function scanRoot(root) {
    if (!root || !regex || !highlight) return;
    const base = root.nodeType === Node.TEXT_NODE ? root.parentNode : root;
    if (!base || base.nodeType !== Node.ELEMENT_NODE && base.nodeType !== Node.DOCUMENT_NODE) return;
    const walker = document.createTreeWalker(root.nodeType === Node.TEXT_NODE ? root.parentNode : root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || SKIP_TAGS.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
        if (parent.closest(".vg-widget, #vg-panic-overlay, #vg-palette-backdrop")) return NodeFilter.FILTER_REJECT;
        return node.nodeValue && node.nodeValue.length > 3 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });

    let node;
    while ((node = walker.nextNode())) {
      const text = node.nodeValue;
      regex.lastIndex = 0;
      let m;
      while ((m = regex.exec(text)) !== null) {
        if (m[0].length === 0) { regex.lastIndex++; continue; }
        const range = new Range();
        range.setStart(node, m.index);
        range.setEnd(node, m.index + m[0].length);
        highlight.add(range);
        rangeCount++;
      }
    }
  }

  function flush() {
    scanTimer = null;
    if (!document.body || !regex) return;
    // Periodically rebuild so ranges on detached nodes don't pile up.
    if (rangeCount > 1500) {
      reset();
      scanRoot(document.body);
    } else {
      pending.forEach((n) => { if (n.isConnected) scanRoot(n); });
      pending.clear();
    }
    publish();
  }

  function sync(state) {
    const enabled = Boolean(state?.modules?.privacyBlur);
    const privacy = state?.privacy || {};
    const isDiscord = location.hostname.includes("discord.com");
    altToPeek = Boolean(privacy.altToPeek);

    document.documentElement.classList.toggle(
      "vg-blur-discord-dms",
      enabled && isDiscord && Boolean(privacy.blurDiscordDms)
    );

    if (observer) { observer.disconnect(); observer = null; }
    reset();
    regex = null;
    if (!enabled || !supported) return;

    regex = buildRegex(privacy);
    if (!regex || !document.body) return;

    scanRoot(document.body);
    publish();

    observer = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === "characterData") pending.add(r.target);
        else r.addedNodes.forEach((n) => {
          if (n.nodeType === Node.ELEMENT_NODE || n.nodeType === Node.TEXT_NODE) pending.add(n);
        });
      }
      if (pending.size && !scanTimer) scanTimer = setTimeout(flush, 400);
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "Alt" && altToPeek && !peeking) { peeking = true; publish(); }
  });
  window.addEventListener("keyup", (e) => {
    if (e.key === "Alt" && peeking) { peeking = false; publish(); }
  });
  window.addEventListener("blur", () => { if (peeking) { peeking = false; publish(); } });

  window.VelvetGlass.onStateChange(sync);
})();
