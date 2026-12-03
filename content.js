/* =====================================================================
   Windrad Flow – page helper (Unified Theme Frosted Glass)
   Shows the command bar, glass toast messages & space-switch cards.
   ===================================================================== */
(() => {
  "use strict";
  if (window.__windradFlow) return;
  window.__windradFlow = true;

  let frame = null, oldOverflow = "", cachedS = null;
  const loadTheme = async () => { if (!flowContextAlive()) return null; cachedS = await flowLoad(); return cachedS; };
  loadTheme();
  browser.storage.onChanged.addListener((c) => {
    if (c.theme || c.customThemes || c.color1 || c.color2) loadTheme();
  });

  function close() {
    if (!frame) return;
    frame.remove();
    frame = null;
    document.documentElement.style.overflow = oldOverflow;
  }
  function open(tabId) {
    if (frame) { close(); return; }
    frame = document.createElement("iframe");
    frame.src = browser.runtime.getURL(`palette.html?ctx=frame&tab=${tabId}`);
    frame.setAttribute("allowtransparency", "true");
    frame.style.cssText = "all: initial; position: fixed; inset: 0; width: 100vw; height: 100vh; border: 0;"
      + "z-index: 2147483647; background: transparent; color-scheme: normal;";
    oldOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.documentElement.append(frame);
    frame.focus();
  }

  /* small glass message (link copied, archived …) */
  let toastHost = null;
  async function toast(text, color) {
    const S = cachedS || await loadTheme();
    const T = flowThemeTokens(S);
    toastHost?.remove();
    const h = document.createElement("windrad-flow-toast");
    const root = h.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    const c = /^#[0-9a-f]{3,6}$/i.test(color || "") ? color : T.accent;
    style.textContent = `
      :host { all: initial; }
      .t {
        position: fixed; left: 50%; top: 18px; translate: -50% 0; z-index: 2147483647;
        display: inline-flex; align-items: center; gap: 9px;
        padding: 10px 18px; border-radius: 16px; max-width: min(420px, calc(100vw - 32px));
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        font: 600 13.5px/1.3 "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif;
        color: ${T.text};
        background:
          linear-gradient(180deg, rgba(255, 255, 255, ${T.light ? 0.45 : 0.06}), transparent 44%),
          ${T.glassSolid};
        backdrop-filter: blur(22px) saturate(1.45);
        border: 1px solid color-mix(in oklab, ${c} 32%, ${T.lineStrong});
        box-shadow: ${T.shine}, ${T.shadow};
        animation: in 280ms cubic-bezier(.16, 1, .3, 1) both, out 240ms ease 1350ms forwards;
      }
      .dot {
        width: 8px; height: 8px; border-radius: 50%; flex: none;
        background: linear-gradient(135deg, ${c}, ${T.second});
        box-shadow: 0 0 10px ${c};
      }
      @keyframes in { from { opacity: 0; transform: translateY(-10px) scale(0.95); } }
      @keyframes out { to { opacity: 0; transform: translateY(-8px) scale(0.97); } }
      @media (prefers-reduced-motion: reduce) { .t { animation: out 1ms linear 1500ms forwards; } }
      @media (forced-colors: active) { .t { border: 1px solid CanvasText; background: Canvas; color: CanvasText; } }`;
    const box = document.createElement("div");
    box.className = "t";
    box.setAttribute("role", "status");
    const dot = document.createElement("span"); dot.className = "dot"; dot.setAttribute("aria-hidden", "true");
    const msg = document.createElement("span"); msg.textContent = text;
    box.append(dot, msg);
    root.append(style, box);
    document.documentElement.append(h);
    toastHost = h;
    setTimeout(() => { h.remove(); if (toastHost === h) toastHost = null; }, 1750);
  }

  /* space switch: glass card with emoji, name and position dots */
  let spaceHost = null;
  async function spaceSwitch(m) {
    const S = cachedS || await loadTheme();
    const T = flowThemeTokens(S);
    spaceHost?.remove();
    const sp = m.space || {};
    const c = /^#[0-9a-f]{3,6}$/i.test(sp.color || "") ? sp.color : T.accent;
    const d = m.dir < 0 ? -1 : 1;
    const h = document.createElement("windrad-flow-space");
    const root = h.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = `
      :host { all: initial; }
      .w {
        position: fixed; inset: 0; z-index: 2147483647; pointer-events: none; display: grid; place-items: center;
        font: 500 15px/1.3 "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif; color: ${T.text};
      }
      .dim { position: absolute; inset: 0; background: ${T.scrim}; animation: dim 1150ms ease both; }
      .sweep {
        position: absolute; top: 0; bottom: 0; width: 70vw; left: 0;
        background: linear-gradient(90deg, transparent, color-mix(in oklab, ${c} 24%, transparent), transparent);
        animation: sweep 900ms cubic-bezier(.45, 0, .2, 1) both;
      }
      .card {
        position: relative; min-width: 224px; padding: 22px 34px 18px; border-radius: 22px; text-align: center;
        background:
          linear-gradient(180deg, rgba(255, 255, 255, ${T.light ? 0.45 : 0.06}), transparent 42%),
          ${T.glassSolid};
        backdrop-filter: blur(24px) saturate(1.45);
        border: 1px solid color-mix(in oklab, ${c} 34%, ${T.lineStrong});
        box-shadow: ${T.shine}, ${T.shadow};
        animation: card 1150ms cubic-bezier(.16, 1, .3, 1) both;
      }
      .e { font-size: 44px; line-height: 1.1; display: block; animation: pop 600ms 80ms cubic-bezier(.2, 1.4, .4, 1) both; }
      .n { margin-top: 6px; font-size: 20px; font-weight: 600; }
      .dots { display: flex; gap: 7px; justify-content: center; margin-top: 12px; }
      .dots i { width: 7px; height: 7px; border-radius: 99px; background: ${T.track}; transition: width 300ms ease, background 300ms ease; }
      .dots i.on { width: 20px; background: ${c}; box-shadow: 0 0 8px ${c}; }
      @keyframes dim { 0% { opacity: 0; } 20%, 70% { opacity: 1; } 100% { opacity: 0; } }
      @keyframes sweep { from { transform: translateX(${d > 0 ? "-80vw" : "110vw"}); } to { transform: translateX(${d > 0 ? "110vw" : "-80vw"}); } }
      @keyframes card {
        0%   { opacity: 0; transform: translateX(${d * 60}px) scale(0.92); filter: blur(4px); }
        22%  { opacity: 1; transform: none; filter: none; }
        72%  { opacity: 1; transform: none; }
        100% { opacity: 0; transform: translateX(${-d * 40}px) scale(0.97); }
      }
      @keyframes pop { from { transform: scale(0.4) rotate(${d * -12}deg); opacity: 0; } }
      @media (prefers-reduced-motion: reduce) { .sweep { display: none; } .card, .e, .dim { animation-duration: 1ms; animation-delay: 900ms; } }`;
    const dots = document.createElement("div");
    dots.className = "dots";
    for (let i = 0; i < (m.count || 1); i++) {
      const dot = document.createElement("i");
      if (i === m.index) dot.className = "on";
      dots.append(dot);
    }
    const e = document.createElement("span"); e.className = "e"; e.textContent = sp.emoji || "✦";
    const n = document.createElement("div"); n.className = "n"; n.textContent = sp.name || "";
    const card = document.createElement("div"); card.className = "card"; card.setAttribute("role", "status");
    card.append(e, n, dots);
    const w = document.createElement("div"); w.className = "w";
    const dim = document.createElement("div"); dim.className = "dim";
    const sweep = document.createElement("div"); sweep.className = "sweep";
    w.append(dim, sweep, card);
    root.append(style, w);
    document.documentElement.append(h);
    spaceHost = h;
    setTimeout(() => { h.remove(); if (spaceHost === h) spaceHost = null; }, 1250);
  }

  /* ====================================================================
     Pinned-tab zero-reload link guard (Layer 1)
     When this tab is pinned and host-locked, clicking an external link
     opens a fresh tab immediately without reloading the pinned tab.
     (Ctrl+L / omnibox / JS redirects are handled by pinned-bg.js.)
     ==================================================================== */
  const PIN_TWO_PART_TLDS = new Set([
    "co.uk", "org.uk", "ac.uk", "gov.uk", "me.uk",
    "com.au", "net.au", "org.au", "co.nz", "co.jp", "ne.jp", "or.jp",
    "co.za", "com.br", "com.mx", "co.kr", "com.tr", "co.in", "com.sg",
    "com.hk", "com.tw", "co.il", "com.ar", "com.pl", "gv.at", "co.at", "or.at",
  ]);
  const PIN_AUTH_HOST_RE = /^(accounts|login|signin|sign-in|auth|oauth|sso|id|identity|passport|keycloak|okta|auth0)\./i;
  const PIN_AUTH_DOMAIN_RE = /(^|\.)(accounts\.google\.com|accounts\.youtube\.com|login\.microsoftonline\.com|login\.live\.com|appleid\.apple\.com|idmsa\.apple\.com|id\.twitch\.tv|auth0\.com|okta\.com|onelogin\.com|duosecurity\.com)$/i;
  const PIN_AUTH_PATH_RE = /\/(oauth\d?|oidc|saml|sso|authorize|consent|signin|login|auth)\b/i;
  const PIN_AUTH_QUERY_RE = /[?&](redirect_uri|return_to|returnUrl|continue|next|service|client_id|state)=/i;

  let pinState = { active: false, homeHost: "", mode: "host", allowAuth: true };

  function pinNormHost(raw) {
    try {
      const u = new URL(raw, location.href);
      if (u.protocol !== "http:" && u.protocol !== "https:") return "";
      return u.hostname.toLowerCase().replace(/^www\./, "");
    } catch { return ""; }
  }
  function pinRegDomain(host) {
    if (!host) return "";
    if (/^(\d{1,3}\.){3}\d{1,3}$/.test(host) || host.includes(":") || !host.includes(".")) return host;
    const parts = host.split(".");
    if (parts.length <= 2) return host;
    const tail2 = parts.slice(-2).join(".");
    if (PIN_TWO_PART_TLDS.has(tail2) && parts.length >= 3) return parts.slice(-3).join(".");
    return tail2;
  }
  function pinUnwrapShim(raw) {
    try {
      const u = new URL(raw, location.href);
      const h = u.hostname.toLowerCase();
      if ((h === "l.facebook.com" || h === "lm.facebook.com" || h === "l.instagram.com") && u.searchParams.has("u")) {
        const d = u.searchParams.get("u");
        if (/^https?:\/\//i.test(d)) return d;
      }
      if ((h === "www.youtube.com" || h === "youtube.com" || h === "m.youtube.com") && u.pathname === "/redirect" && u.searchParams.has("q")) {
        const d = u.searchParams.get("q");
        if (/^https?:\/\//i.test(d)) return d;
      }
      if (h === "out.reddit.com" && u.searchParams.has("url")) {
        const d = u.searchParams.get("url");
        if (/^https?:\/\//i.test(d)) return d;
      }
    } catch {}
    return null;
  }
  function pinIsAuth(raw) {
    try {
      const u = new URL(raw);
      const h = u.hostname.toLowerCase();
      if (PIN_AUTH_HOST_RE.test(h) || PIN_AUTH_DOMAIN_RE.test(h)) return true;
      if (PIN_AUTH_PATH_RE.test(u.pathname) && PIN_AUTH_QUERY_RE.test(u.search)) return true;
    } catch {}
    return false;
  }
  function pinSameScope(targetUrl) {
    if (!pinState.homeHost) return true;
    const unwrapped = pinUnwrapShim(targetUrl);
    const h = pinNormHost(unwrapped || targetUrl);
    if (!h) return true;
    if (pinState.mode === "domain") return pinRegDomain(h) === pinRegDomain(pinState.homeHost);
    return h === pinState.homeHost;
  }

  function refreshPinnedState() {
    if (window.top !== window || !flowContextAlive()) return;
    browser.runtime.sendMessage({ type: "flow-pinned-info" }).then((st) => {
      if (st && typeof st === "object") {
        pinState = {
          active: !!st.active,
          homeHost: st.homeHost || "",
          mode: st.mode || "host",
          allowAuth: st.allowAuth !== false,
        };
      }
    }).catch(() => {});
  }
  refreshPinnedState();

  if (window.top === window) {
    document.addEventListener("click", (e) => {
      if (!pinState.active || !pinState.homeHost) return;
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const path = e.composedPath ? e.composedPath() : [e.target];
      let anchor = null;
      for (const n of path) {
        if (n && n.tagName === "A" && n.hasAttribute("href")) { anchor = n; break; }
      }
      if (!anchor || anchor.hasAttribute("download")) return;
      const rawHref = (anchor.getAttribute("href") || "").trim();
      if (!rawHref || rawHref.startsWith("#") || /^(javascript|mailto|tel|blob|data):/i.test(rawHref)) return;
      const tgt = (anchor.getAttribute("target") || "").toLowerCase();
      if (tgt === "_blank") return;                       // browser already opens in a new tab

      let resolved = "";
      try { resolved = new URL(rawHref, location.href).href; } catch { return; }
      if (!/^https?:\/\//i.test(resolved)) return;
      if (pinSameScope(resolved)) return;
      const dest = pinUnwrapShim(resolved) || resolved;
      if (pinState.allowAuth && pinIsAuth(dest)) return;

      e.preventDefault();
      e.stopImmediatePropagation();
      browser.runtime.sendMessage({ type: "flow-pinned-open-new", url: dest }).catch(() => {});
    }, true);
  }

  browser.runtime.onMessage.addListener((m) => {
    if (m && m.type === "flow-space") spaceSwitch(m);
    if (m && m.type === "flow-toast") toast(m.text, m.color);
    if (m && m.type === "flow-palette") open(m.tabId);
    if (m && m.type === "flow-palette-close") close();
    if (m && m.type === "flow-pinned-state") {
      pinState = {
        active: !!m.active,
        homeHost: m.homeHost || "",
        mode: m.mode || "host",
        allowAuth: m.allowAuth !== false,
      };
    }
  });
  window.addEventListener("message", (e) => {
    if (frame && e.source === frame.contentWindow && e.data && e.data.flow === "close") close();
  });
})();
