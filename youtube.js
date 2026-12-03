/* =====================================================================
   Windrad Flow – YouTube & YouTube Music modules (independent)
   - YouTube (www.youtube.com): controlled by modules.youtube + `yt`
   - YouTube Music (music.youtube.com): controlled by modules.ytmusic + `ytm`
   - BeatUp-style frosted glassmorphism, seam-free YT Music backdrop,
     unified Theme-Glass Volume HUD (up to 600 % with right-click + wheel),
     quality lock, start volume, Document Picture-in-Picture
   ===================================================================== */
(() => {
  "use strict";
  const CHAT = /^\/live_chat/.test(location.pathname);
  const EMBED = /^\/embed\//.test(location.pathname);
  const MUSIC = location.hostname === "music.youtube.com";
  if ((window.top !== window && !CHAT && !EMBED) || window.__windradFlowYT) return;
  window.__windradFlowYT = true;

  /* ======================================================================
     Mini window (opened by the Flow player's ▣ button)
     ====================================================================== */
  const MINI = !CHAT && !MUSIC && (new URLSearchParams(location.search).has("windrad_mini") || sessionStorage.getItem("windradMini") === "1");
  if (MINI) {
    sessionStorage.setItem("windradMini", "1");
    const ms = document.createElement("style");
    ms.id = "windrad-flow-mini";
    ms.textContent = `
      html, body { overflow: hidden !important; background: #000 !important; }
      #masthead-container, ytd-masthead, tp-yt-app-drawer, ytd-mini-guide-renderer, #guide,
      #secondary, #below, ytd-watch-metadata, #comments, #related, ytd-merch-shelf-renderer,
      ytd-popup-container > :not(tp-yt-iron-dropdown):not(ytd-menu-popup-renderer) { display: none !important; }
      ytd-app { --ytd-masthead-height: 0px !important; }
      #page-manager { margin-top: 0 !important; }
      ytd-watch-flexy, ytd-watch-flexy #columns, ytd-watch-flexy #primary, ytd-watch-flexy #primary-inner {
        margin: 0 !important; padding: 0 !important; max-width: none !important; min-width: 0 !important; }
      ytd-watch-flexy #full-bleed-container, ytd-watch-flexy #player-full-bleed-container,
      ytd-watch-flexy #player, ytd-watch-flexy #player-container-outer, ytd-watch-flexy #player-container-inner,
      ytd-watch-flexy #player-container, ytd-watch-flexy #ytd-player, ytd-watch-flexy #container.ytd-player,
      #movie_player, #movie_player .html5-video-container {
        position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important;
        max-width: none !important; max-height: none !important; min-height: 0 !important; padding: 0 !important; margin: 0 !important; }
      #player-container-inner { padding-top: 0 !important; }
      #movie_player video.html5-main-video {
        width: 100vw !important; height: 100vh !important; left: 0 !important; top: 0 !important; object-fit: contain !important; }
      #movie_player .ytp-chrome-bottom { width: calc(100vw - 24px) !important; left: 12px !important; }`;
    (document.head || document.documentElement).append(ms);
    document.addEventListener("DOMContentLoaded", () => { if (!ms.isConnected) document.head.append(ms); });
    const nudge = () => window.dispatchEvent(new Event("resize"));
    window.addEventListener("load", () => { nudge(); setTimeout(nudge, 800); });
    window.addEventListener("yt-navigate-finish", () => setTimeout(nudge, 300));
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "hidden") return;
      const v = document.querySelector("video.html5-main-video") || document.querySelector("video");
      browser.runtime.sendMessage({
        type: "flow-player-mini", hidden: true,
        time: v ? v.currentTime : 0, paused: v ? v.paused : true,
      }).catch(() => {});
    });
    setInterval(() => {
      const v = document.querySelector("video.html5-main-video") || document.querySelector("video");
      if (!v) return;
      browser.runtime.sendMessage({
        type: "flow-player-mini", time: v.currentTime, paused: v.paused,
        box: { x: window.screenX, y: window.screenY, w: window.outerWidth, h: window.outerHeight },
      }).catch(() => {});
    }, 1000);
  }

  let S = null, Y = null, on = false;
  const style = document.createElement("style");
  style.id = "windrad-flow-youtube";

  const HIDE = {
    shorts: `
      ytd-reel-shelf-renderer, ytd-rich-shelf-renderer[is-shorts],
      ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts]),
      ytd-rich-section-renderer:has(ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2),
      grid-shelf-view-model:has(ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2),
      ytd-rich-item-renderer:has(ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2, a[href^="/shorts/"]),
      ytd-video-renderer:has(a[href^="/shorts/"]), ytd-grid-video-renderer:has(a[href^="/shorts/"]),
      ytd-compact-video-renderer:has(a[href^="/shorts/"]),
      ytd-guide-entry-renderer:has(a[title="Shorts"]), ytd-mini-guide-entry-renderer[aria-label="Shorts"],
      ytd-mini-guide-entry-renderer:has(a[title="Shorts"]),
      yt-tab-shape[tab-title="Shorts"], tp-yt-paper-tab:has(> div[title="Shorts"]),
      yt-chip-cloud-chip-renderer:has(yt-formatted-string[title="Shorts"])`,
    comments: `ytd-comments#comments, #comments`,
    related: `ytd-watch-flexy #secondary #related, ytd-watch-next-secondary-results-renderer`,
    home: `ytd-browse[page-subtype="home"] ytd-rich-grid-renderer`,
    chips: `ytd-feed-filter-chip-bar-renderer, #chips-wrapper, yt-related-chip-cloud-renderer`,
    endcards: `.ytp-ce-element, .ytp-endscreen-content, .ytp-cards-teaser, .ytp-cards-button, .iv-branding`,
    merch: `ytd-merch-shelf-renderer, ytd-ticket-shelf-renderer, ytd-product-list-renderer`,
    chat: `ytd-live-chat-frame#chat, #chat-container`,
  };

  // Resolve overlay theme tokens: use YouTube custom palette if colors are enabled,
  // otherwise always match the active Windrad Flow theme!
  function overlayPalette() {
    if (Y && Y.colors && Y.preset === "custom" && Y.custom) {
      const c = Y.custom;
      return {
        stops: [c.bg, flowMix(c.bg, c.bg2, 0.45), c.bg2, flowMix(c.bg2, c.accent, 0.08)],
        accent: c.accent,
        second: (S && S.color2) || flowMix(c.accent, c.text, 0.35),
        text: c.text,
        panel: c.bg2,
      };
    }
    if (Y && Y.colors && Y.preset && Y.preset !== "theme") return flowPaletteFor(Y.preset);
    return null;
  }
  function overlayTokens() {
    return flowThemeTokens(S, overlayPalette());
  }

  function activeColors() {
    if (Y.preset === "custom") return Y.custom;
    if (Y.preset === "theme" && S) {
      const base = flowYtColors("theme");
      return { ...base, accent: S.color1 || base.accent };
    }
    return flowYtColors(Y.preset);
  }

  // Live chat frame colors
  function chatCss() {
    if (!Y.colors) return "";
    const c = activeColors();
    const a = (hex, pct) => `color-mix(in oklab, ${hex} ${pct}%, transparent)`;
    const bg = Y.gradient || Y.glass ? a(c.bg, 72) : c.bg;
    return `
      html, html[dark], yt-live-chat-app, yt-live-chat-renderer {
        --yt-live-chat-background-color: ${bg} !important;
        --yt-live-chat-header-background-color: ${a(c.bg2, 85)} !important;
        --yt-live-chat-action-panel-background-color: ${a(c.bg2, 85)} !important;
        --yt-live-chat-vem-background-color: ${a(c.bg2, 85)} !important;
        --yt-live-chat-primary-text-color: ${c.text} !important;
        --yt-live-chat-secondary-text-color: ${c.text2} !important;
        --yt-live-chat-tertiary-text-color: ${c.text2} !important;
        --yt-live-chat-text-input-field-inactive-underline-color: ${a(c.text, 25)} !important;
        --yt-live-chat-text-input-field-active-underline-color: ${c.accent} !important;
        --yt-spec-base-background: ${bg} !important;
        --yt-spec-raised-background: ${a(c.bg2, 85)} !important;
        --yt-spec-menu-background: ${c.bg2} !important;
        --yt-spec-text-primary: ${c.text} !important;
        --yt-spec-text-secondary: ${c.text2} !important;
        --yt-spec-10-percent-layer: ${a(c.hover, 60)} !important;
        --yt-spec-call-to-action: ${c.accent} !important;
      }
      html, body { background: ${bg} !important; scrollbar-color: ${a(c.accent, 65)} transparent; }`;
  }

  // YouTube Music (music.youtube.com) – dedicated seam-free BeatUp Glassmorphism
  function musicCss() {
    if (!Y.colors) return "";
    const c = activeColors();
    const P = Y.preset === "custom" ? null : flowPaletteFor(Y.preset);
    const T = overlayTokens();
    const a = (hex, pct) => `color-mix(in oklab, ${hex} ${pct}%, transparent)`;
    const blur = Math.max(8, Math.min(36, Math.round(Number(Y.blur) || 20)));
    const chipBlur = Math.max(8, Math.round(blur * 0.7));
    const heavyBlur = Math.min(36, blur + 4);
    const light = flowIsLight(c.bg);
    const edgeLine = light ? a(c.text, 12) : a(c.text, 10);
    const edgeAccent = a(c.accent, light ? 28 : 24);
    const out = [`
      html, html[dark], html:not([dark]), body, ytmusic-app, ytmusic-app-layout,
      ytmusic-browse-response, ytmusic-player-bar, ytmusic-nav-bar,
      ytmusic-player-page, ytmusic-popup-container, [dark] {
        --ytmusic-background: ${Y.gradient ? "transparent" : c.bg} !important;
        --ytmusic-nav-bar: ${Y.glass ? a(c.bg, 72) : c.bg} !important;
        --ytmusic-guide-divider: ${edgeLine} !important;
        --ytmusic-divider: ${edgeLine} !important;
        --ytmusic-player-page-background: ${Y.glass ? a(c.bg, 86) : c.bg} !important;
        --ytmusic-color-black1: ${c.bg2} !important;
        --ytmusic-color-black2: ${c.bg2} !important;
        --ytmusic-color-black3: ${c.bg} !important;
        --ytmusic-color-black4: ${c.bg} !important;
        --ytmusic-color-blackpure: ${c.bg} !important;
        --ytmusic-color-white1: ${c.text} !important;
        --ytmusic-color-white1-alpha70: ${c.text2} !important;
        --ytmusic-color-white1-alpha50: ${a(c.text, 58)} !important;
        --ytmusic-color-white1-alpha30: ${a(c.text, 32)} !important;
        --ytmusic-color-white1-alpha20: ${a(c.text, 20)} !important;
        --ytmusic-color-white1-alpha15: ${a(c.text, 15)} !important;
        --ytmusic-color-white1-alpha10: ${a(c.text, 10)} !important;
        --ytmusic-text-primary: ${c.text} !important;
        --ytmusic-text-secondary: ${c.text2} !important;
        --ytmusic-brand-background-solid: ${c.bg} !important;
        --ytmusic-general-background-a: ${Y.gradient ? "transparent" : c.bg} !important;
        --ytmusic-general-background-b: ${c.bg} !important;
        --ytmusic-general-background-c: ${c.bg2} !important;
        --ytmusic-nav-bar-background: ${Y.glass ? a(c.bg, 72) : c.bg} !important;
        --ytmusic-player-bar-background: ${Y.glass ? a(c.bg2, 80) : c.bg2} !important;
        --yt-spec-base-background: ${Y.gradient ? "transparent" : c.bg} !important;
        --yt-spec-raised-background: ${Y.glass ? a(c.bg2, 82) : c.bg2} !important;
        --yt-spec-menu-background: ${Y.glass ? a(c.bg2, 88) : c.bg2} !important;
        --yt-spec-text-primary: ${c.text} !important;
        --yt-spec-text-secondary: ${c.text2} !important;
        --yt-spec-text-primary-inverse: ${c.bg} !important;
        --yt-spec-icon-active-other: ${c.text} !important;
        --yt-spec-icon-inactive: ${c.text2} !important;
        --yt-spec-call-to-action: ${c.accent} !important;
        --yt-spec-static-brand-red: ${c.accent} !important;
        --yt-spec-brand-button-background: ${c.accent} !important;
        --paper-slider-active-color: ${c.accent} !important;
        --paper-slider-knob-color: ${c.accent} !important;
        --paper-slider-container-color: ${a(c.text, 18)} !important;
        --paper-slider-secondary-color: ${a(c.text, 28)} !important;
        color-scheme: ${light ? "light" : "dark"};
      }
      html { background-color: ${c.bg} !important; }
      body, ytmusic-app, ytmusic-app-layout, ytmusic-browse-response,
      ytmusic-browse-response #contents, ytmusic-section-list-renderer, #browse-page {
        background: transparent !important;
      }
      /* IMPORTANT: .background-gradient.ytmusic-browse-response WRAPS the page content!
         Strip ONLY its background-image so content stays at opacity: 1 and fully clickable. */
      ytmusic-browse-response .background-gradient.ytmusic-browse-response,
      ytmusic-browse-response[has-background]:not([disable-gradient]) .background-gradient.ytmusic-browse-response,
      .background-gradient.ytmusic-immersive-carousel-shelf-renderer {
        background: transparent !important;
        background-image: none !important;
        opacity: 1 !important;
        pointer-events: auto !important;
      }
      /* Softly dissolve the 49vh immersive hero backdrop before its bottom edge (eliminates the horizontal seam) */
      .immersive-background.ytmusic-browse-response ytmusic-fullbleed-thumbnail-renderer.ytmusic-browse-response {
        opacity: 0.42 !important;
        pointer-events: none !important;
        contain: layout paint !important;
        -webkit-mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.85) 0%, rgba(0, 0, 0, 0.35) 55%, transparent 96%) !important;
        mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.85) 0%, rgba(0, 0, 0, 0.35) 55%, transparent 96%) !important;
      }
      /* Crisp full-contrast shelf headings & links */
      ytmusic-carousel-shelf-basic-header-renderer .title,
      ytmusic-carousel-shelf-basic-header-renderer .title a,
      ytmusic-shelf-renderer .title,
      ytmusic-header-renderer .title {
        color: ${c.text} !important;
        opacity: 1 !important;
      }
      ytmusic-carousel-shelf-basic-header-renderer .strapline,
      ytmusic-shelf-renderer .strapline {
        color: ${c.text2} !important;
      }
      /* BeatUp left-edge accent bar on active sidebar entries */
      ytmusic-guide-entry-renderer tp-yt-paper-item {
        position: relative !important;
        border-radius: 10px !important;
        margin: 1px 6px !important;
        transition: background-color 140ms cubic-bezier(0.2, 0.8, 0.2, 1), color 140ms ease !important;
      }
      ytmusic-guide-entry-renderer tp-yt-paper-item:hover {
        background: ${a(c.text, light ? 6 : 8)} !important;
      }
      ytmusic-guide-entry-renderer[active] tp-yt-paper-item {
        background: ${a(c.accent, 15)} !important;
      }
      ytmusic-guide-entry-renderer[active] tp-yt-paper-item::before {
        content: "";
        position: absolute;
        left: 0;
        top: 22%;
        bottom: 22%;
        width: 3px;
        border-radius: 99px;
        background: linear-gradient(180deg, ${c.accent}, ${T.second});
      }
      /* Progress & volume sliders in theme accent gradient */
      ytmusic-player-bar #progress-bar #primaryProgress,
      ytmusic-player-bar #volume-slider #primaryProgress,
      ytmusic-player-bar #expand-volume-slider #primaryProgress {
        background: linear-gradient(90deg, ${c.accent}, ${T.second}) !important;
      }
      ytmusic-player-bar #progress-bar #sliderKnobInner,
      ytmusic-player-bar #volume-slider #sliderKnobInner,
      ytmusic-player-bar #expand-volume-slider #sliderKnobInner {
        background: ${c.accent} !important;
        border-color: ${c.accent} !important;
        box-shadow: 0 0 10px ${a(c.accent, 48)} !important;
      }
      /* BeatUp frosted search bar + calm focus ring */
      ytmusic-search-box .search-box {
        background: ${a(c.bg2, 74)} !important;
        border: 1px solid ${edgeLine} !important;
        border-radius: 12px !important;
        transition: border-color 150ms ease, box-shadow 150ms ease, background-color 150ms ease !important;
        ${Y.glass ? `backdrop-filter: blur(${chipBlur}px) saturate(1.4) !important;` : ""}
      }
      ytmusic-search-box[opened] .search-box,
      ytmusic-search-box[has-query] .search-box {
        background: ${a(c.bg2, 86)} !important;
        border-color: ${a(c.accent, 52)} !important;
        box-shadow: 0 0 0 3px ${a(c.accent, 18)}, 0 12px 32px ${c.shadow} !important;
      }
      ytmusic-search-box #suggestion-list {
        background: ${a(c.bg2, 90)} !important;
        border: 1px solid ${edgeAccent} !important;
        border-radius: 0 0 14px 14px !important;
        box-shadow: ${T.shine}, 0 16px 40px ${c.shadow} !important;
        ${Y.glass ? `backdrop-filter: blur(${blur}px) saturate(1.45) !important;` : ""}
      }
      /* Unified BeatUp glass menus, dropdowns, dialogs & popups */
      ytmusic-popup-container tp-yt-iron-dropdown,
      ytmusic-popup-container tp-yt-paper-dialog,
      ytmusic-menu-popup-renderer,
      ytmusic-multi-page-menu-renderer,
      tp-yt-paper-listbox.ytmusic-menu-popup-renderer {
        background: ${Y.glass ? a(c.bg2, 84) : c.bg2} !important;
        ${Y.glass ? `backdrop-filter: blur(${heavyBlur}px) saturate(1.45) !important;` : ""}
        border: 1px solid ${edgeAccent} !important;
        border-radius: 16px !important;
        box-shadow: ${T.shine}, 0 18px 44px ${c.shadow} !important;
      }
      ::selection { background: ${a(c.accent, 34)}; }
      /* Never use wildcard * { scrollbar-color } — it overrides hidden carousel/grid scrollbars and traps vertical scroll */
      html, body, ytmusic-app-layout > #content {
        scrollbar-color: ${a(c.accent, 55)} transparent;
      }
      #items.ytmusic-carousel,
      .ytmusicGridCarouselShelfContents {
        scrollbar-width: none !important;
        overscroll-behavior-y: auto !important;
      }
    `];
    if (Y.gradient) {
      const stops = P ? P.stops : [c.bg, flowMix(c.bg, c.bg2, 0.5), c.bg2, flowMix(c.bg2, c.accent, 0.08)];
      out.push(`
        :root { --flow-oklab: ; }
        @supports (background: linear-gradient(in oklab, white, black)) {
          :root { --flow-oklab: in oklab; }
        }
        html {
          background-color: ${c.bg} !important;
          background-image: none !important;
        }
        html::before {
          content: "" !important;
          position: fixed !important;
          inset: 0 !important;
          z-index: -999 !important;
          pointer-events: none !important;
          contain: strict !important;
          will-change: transform !important;
          transform: translateZ(0) !important;
          background-color: ${c.bg} !important;
          background-image:
            radial-gradient(ellipse 48% 58% at 96% 0% var(--flow-oklab), ${a(c.accent, 8)}, transparent 70%),
            radial-gradient(ellipse 44% 52% at 4% 100% var(--flow-oklab), ${a(T.second, 6)}, transparent 72%),
            linear-gradient(125deg var(--flow-oklab), ${stops[0]} 0%, ${stops[1]} 40%, ${stops[2]} 70%, ${stops[3]} 100%) !important;
          background-repeat: no-repeat !important;
          background-size: 100% 100% !important;
        }`);
    }
    if (Y.glass) {
      out.push(`
        /* Single-layer BeatUp frosted chrome (GPU-contained for smooth 60/120fps scrolling) */
        ytmusic-nav-bar {
          background: transparent !important;
          backdrop-filter: none !important;
        }
        #nav-bar-background.ytmusic-app-layout {
          background: ${a(c.bg, 72)} !important;
          opacity: 1 !important;
          backdrop-filter: blur(${blur}px) saturate(1.4) !important;
          border-bottom: 1px solid ${edgeLine} !important;
          box-shadow: inset 0 -1px 0 ${a(c.text, 4)} !important;
        }
        ytmusic-guide-renderer, ytmusic-guide-section-renderer,
        #mini-guide-background.ytmusic-app-layout {
          background: transparent !important;
          backdrop-filter: none !important;
          border: 0 !important;
        }
        /* Static left sidebar sits over the fixed gradient only: translucent glass tint without wasteful per-frame blur */
        ytmusic-app #guide-wrapper.ytmusic-app,
        ytmusic-app #mini-guide.ytmusic-app {
          background: ${a(c.bg, 76)} !important;
          backdrop-filter: none !important;
          border-right: 1px solid ${edgeLine} !important;
        }
        tp-yt-app-drawer#guide #contentContainer {
          background: ${a(c.bg, 78)} !important;
          backdrop-filter: blur(${blur}px) saturate(1.4) !important;
          border-right: 1px solid ${edgeLine} !important;
        }
        ytmusic-player-bar {
          background: transparent !important;
          backdrop-filter: none !important;
        }
        #player-bar-background.ytmusic-app-layout {
          background: ${a(c.bg2, 82)} !important;
          backdrop-filter: blur(${heavyBlur}px) saturate(1.45) !important;
          border-top: 1px solid ${edgeAccent} !important;
          box-shadow: ${T.shine}, 0 -10px 30px ${c.shadow} !important;
        }
        /* Scope full player-page glass to ytmusic-app-layout[player-page-open] */
        ytmusic-app-layout[player-page-open] ytmusic-player-page#player-page {
          background: ${a(c.bg, 84)} !important;
          backdrop-filter: blur(${heavyBlur}px) saturate(1.45) !important;
        }
        ytmusic-app-layout[player-page-open] ytmusic-player-page#player-page #side-panel {
          background: ${a(c.bg2, 54)} !important;
          border: 1px solid ${edgeLine} !important;
          border-radius: 16px !important;
          padding: 8px 12px !important;
          box-shadow: ${T.shine} !important;
        }`);
    }
    if (Y.cards !== false) {
      out.push(`
        /* BeatUp frosted category chips (translucent glass tint without per-chip GPU readback) */
        ytmusic-chip-cloud-chip-renderer a.ytmusic-chip-cloud-chip-renderer {
          background: ${a(c.bg2, 70)} !important;
          border: 1px solid ${edgeLine} !important;
          border-radius: 10px !important;
          color: ${c.text} !important;
          box-shadow: ${T.shine} !important;
          transition: background-color 150ms ease, border-color 150ms ease, transform 140ms ease !important;
        }
        ytmusic-chip-cloud-chip-renderer a.ytmusic-chip-cloud-chip-renderer:hover {
          background: ${a(c.bg2, 84)} !important;
          border-color: ${a(c.accent, 38)} !important;
          transform: translateY(-1px);
        }
        ytmusic-chip-cloud-chip-renderer[is-selected] a.ytmusic-chip-cloud-chip-renderer {
          background: ${a(c.accent, 22)} !important;
          border-color: ${a(c.accent, 52)} !important;
          color: ${c.text} !important;
          box-shadow: ${T.shine} !important;
        }
        /* Zero-reflow BeatUp glass hover cards on albums, playlists & track rows (no border box-size change) */
        ytmusic-two-row-item-renderer {
          border-radius: 12px !important;
          transition: background-color 160ms ease, box-shadow 160ms ease !important;
        }
        ytmusic-two-row-item-renderer:hover {
          background: ${a(c.bg2, 58)} !important;
          box-shadow: inset 0 0 0 1px ${edgeAccent}, ${T.shine} !important;
        }
        ytmusic-two-row-item-renderer .image-wrapper {
          border-radius: 10px !important;
          overflow: hidden !important;
        }
        ytmusic-responsive-list-item-renderer {
          border-radius: 10px !important;
          transition: background-color 140ms ease, box-shadow 140ms ease !important;
        }
        ytmusic-responsive-list-item-renderer:hover {
          background: ${a(c.bg2, 56)} !important;
          box-shadow: inset 0 0 0 1px ${edgeLine} !important;
        }`);
    }
    return out.join("\n");
  }

  function buildCss() {
    if (CHAT) return chatCss();
    if (EMBED) return "";
    if (MUSIC) return musicCss();
    const out = [];
    const sels = Object.keys(HIDE).filter((k) => Y.hide[k]).map((k) => HIDE[k]);
    if (sels.length) out.push(`${sels.join(",\n")} { display: none !important; }`);
    if (Y.colors) {
      const c = activeColors();
      const P = Y.preset === "custom" ? null : flowPaletteFor(Y.preset);
      const T = overlayTokens();
      const a = (hex, pct) => `color-mix(in oklab, ${hex} ${pct}%, transparent)`;
      out.push(`
        html, html[dark], html:not([dark]), body, ytd-app, ytd-watch-flexy,
        ytd-masthead, ytd-popup-container, tp-yt-app-drawer, [dark] {
          --yt-spec-base-background: ${Y.gradient ? "transparent" : c.bg} !important;
          --yt-spec-raised-background: ${Y.glass ? a(c.bg2, 80) : c.bg2} !important;
          --yt-spec-menu-background: ${Y.glass ? a(c.bg2, 88) : c.bg2} !important;
          --yt-spec-general-background-a: ${Y.gradient ? "transparent" : c.bg} !important;
          --yt-spec-general-background-b: ${c.bg} !important;
          --yt-spec-general-background-c: ${c.bg2} !important;
          --yt-spec-brand-background-solid: ${c.bg} !important;
          --yt-spec-brand-background-primary: ${a(c.bg, 92)} !important;
          --yt-spec-brand-background-secondary: ${a(c.bg2, 92)} !important;
          --yt-spec-10-percent-layer: ${a(c.hover, 60)} !important;
          --yt-spec-additive-background: ${a(c.hover, 70)} !important;
          --yt-spec-badge-chip-background: ${a(c.hover, 80)} !important;
          --yt-spec-button-chip-background-hover: ${c.hover} !important;
          --yt-spec-touch-response: ${a(c.accent, 25)} !important;
          --yt-spec-outline: ${a(c.text, 12)} !important;
          --yt-spec-text-primary: ${c.text} !important;
          --yt-spec-text-primary-inverse: ${c.bg} !important;
          --yt-spec-text-secondary: ${c.text2} !important;
          --yt-spec-text-disabled: ${a(c.text2, 60)} !important;
          --yt-spec-icon-active-other: ${c.text} !important;
          --yt-spec-icon-inactive: ${c.text2} !important;
          --yt-spec-call-to-action: ${c.accent} !important;
          --yt-spec-static-brand-red: ${c.accent} !important;
          --yt-spec-brand-button-background: ${c.accent} !important;
          --yt-spec-themed-blue: ${c.accent} !important;
          --yt-spec-suggested-action: ${a(c.accent, 18)} !important;
          --yt-spec-shadow: ${c.shadow} !important;
          --yt-spec-inverted-background: ${c.text} !important;
          color-scheme: ${flowIsLight(c.bg) ? "light" : "dark"};
        }
        html { background-color: ${c.bg} !important; }
        body, ytd-app, #page-manager, ytd-browse, ytd-watch-flexy, ytd-search { background: transparent !important; }
        /* player: progress bar, scrubber, volume in theme gradient */
        .ytp-play-progress, .ytp-swatch-background-color, .ytp-volume-slider-handle,
        .ytp-volume-slider-handle::before, .ytp-settings-button.ytp-hd-quality-badge::after,
        .ytProgressBarLineProgressBarPlayed, .YtProgressBarLineProgressBarPlayed {
          background: linear-gradient(90deg, ${c.accent}, ${T.second}) !important; }
        .ytp-scrubber-button.ytp-swatch-background-color { background: ${c.accent} !important; box-shadow: 0 0 10px ${c.accent} !important; }
        .ytProgressBarPlayheadProgressBarPlayheadDot { background: ${c.accent} !important; }
        /* subscribe button */
        .yt-spec-button-shape-next--mono.yt-spec-button-shape-next--filled {
          background: ${c.accent} !important; color: ${T.accentFg} !important; }
        /* menus, popups & video player settings menu */
        tp-yt-iron-dropdown, ytd-popup-container tp-yt-paper-dialog {
          box-shadow: 0 18px 46px ${c.shadow} !important; border-radius: 16px !important; }
        .ytp-popup.ytp-settings-menu, .ytp-popup.ytp-contextmenu {
          background: ${Y.glass ? a(c.bg2, 84) : c.bg2} !important;
          ${Y.glass ? "backdrop-filter: blur(22px) saturate(1.45) !important;" : ""}
          border: 1px solid ${a(c.accent, 22)} !important;
          border-radius: 14px !important;
          box-shadow: ${T.shine}, 0 16px 40px ${c.shadow} !important; }
        /* search bar + suggestions */
        ytd-searchbox, yt-searchbox {
          --ytd-searchbox-background: ${a(c.bg2, 70)} !important;
          --ytd-searchbox-text-color: ${c.text} !important;
          --ytd-searchbox-legacy-border-color: ${a(c.text, 12)} !important;
          --ytd-searchbox-legacy-border-shadow-color: transparent !important;
          --ytd-searchbox-legacy-button-color: ${a(c.hover, 80)} !important;
          --ytd-searchbox-legacy-button-border-color: ${a(c.text, 12)} !important;
          --ytd-searchbox-legacy-button-focus-color: ${a(c.hover, 95)} !important;
          --ytd-searchbox-legacy-button-hover-color: ${a(c.hover, 95)} !important;
          --ytd-searchbox-legacy-button-hover-border-color: ${a(c.accent, 36)} !important;
        }
        ytd-searchbox #container.ytd-searchbox, .ytSearchboxComponentInputBox {
          background: ${a(c.bg2, 72)} !important; border-color: ${a(c.text, 12)} !important; color: ${c.text} !important;
          ${Y.glass ? "backdrop-filter: blur(16px) saturate(1.4);" : ""} transition: border-color 150ms ease, box-shadow 150ms ease; }
        ytd-searchbox[has-focus] #container.ytd-searchbox, .ytSearchboxComponentInputBoxHasFocus {
          border-color: ${a(c.accent, 55)} !important; box-shadow: 0 0 0 3px ${a(c.accent, 18)} !important; }
        ytd-searchbox input, .ytSearchboxComponentInput { color: ${c.text} !important; background: transparent !important; }
        ytd-searchbox input::placeholder, .ytSearchboxComponentInput::placeholder { color: ${c.text2} !important; }
        #search-icon-legacy.ytd-searchbox, .ytSearchboxComponentSearchButton {
          background: ${a(c.hover, 80)} !important; border-color: ${a(c.text, 12)} !important; color: ${c.text} !important; }
        #search-icon-legacy.ytd-searchbox:hover, .ytSearchboxComponentSearchButton:hover { background: ${a(c.accent, 26)} !important; }
        #voice-search-button button, #voice-search-button .yt-spec-button-shape-next {
          background: ${a(c.hover, 80)} !important; color: ${c.text} !important; }
        .sbdd_b, .ytSearchboxComponentSuggestionsContainer, .gstl_50.sbdd_a .sbdd_b {
          background: ${a(c.bg2, 88)} !important; ${Y.glass ? "backdrop-filter: blur(22px) saturate(1.45);" : ""}
          border: 1px solid ${a(c.accent, 22)} !important; border-radius: 16px !important; box-shadow: ${T.shine}, 0 18px 44px ${c.shadow} !important; }
        .sbsb_c, .ytSuggestionComponentSuggestion { color: ${c.text} !important; }
        .sbsb_d, .ytSuggestionComponentHighlighted, .ytSuggestionComponentSuggestion:hover { background: ${a(c.hover, 80)} !important; }
        .sbpqs_a, .sbqs_c, .ytSuggestionComponentText { color: ${c.text} !important; }
        ::selection { background: ${a(c.accent, 34)}; }
        html, body { scrollbar-color: ${a(c.accent, 58)} transparent; }`);
      if (Y.gradient) {
        const stops = P ? P.stops : [c.bg, flowMix(c.bg, c.bg2, 0.5), c.bg2, flowMix(c.bg2, c.accent, 0.08)];
        out.push(`
          :root { --flow-oklab: ; }
          @supports (background: linear-gradient(in oklab, white, black)) {
            :root { --flow-oklab: in oklab; }
          }
          html {
            background-color: ${c.bg} !important;
            background-image: none !important;
          }
          html::before {
            content: "" !important;
            position: fixed !important;
            inset: 0 !important;
            z-index: -999 !important;
            pointer-events: none !important;
            contain: strict !important;
            transform: translateZ(0) !important;
            background-color: ${c.bg} !important;
            background-image:
              radial-gradient(ellipse 46% 60% at 95% 0% var(--flow-oklab), ${a(c.accent, 8)}, transparent 70%),
              linear-gradient(120deg var(--flow-oklab), ${stops[0]} 0%, ${stops[1]} 40%, ${stops[2]} 70%, ${stops[3]} 100%) !important;
            background-repeat: no-repeat !important;
            background-size: 100% 100% !important;
          }`);
      }
      if (Y.glass) {
        out.push(`
          #masthead-container #background, ytd-masthead #background, #frosted-glass {
            background: ${a(c.bg, 68)} !important; backdrop-filter: blur(22px) saturate(1.45) !important;
            border-bottom: 1px solid ${a(c.text, 10)} !important; }
          tp-yt-app-drawer #contentContainer, ytd-mini-guide-renderer {
            background: ${a(c.bg, 64)} !important; backdrop-filter: blur(20px) saturate(1.45) !important; }
          ytd-menu-popup-renderer, ytd-multi-page-menu-renderer, yt-sheet-view-model, ytd-unified-share-panel-renderer {
            background: ${a(c.bg2, 84)} !important; backdrop-filter: blur(22px) saturate(1.45) !important;
            border: 1px solid ${a(c.accent, 22)} !important; border-radius: 16px !important;
            box-shadow: ${T.shine}, 0 18px 44px ${c.shadow} !important; }`);
      }
    }
    return out.join("\n");
  }

  let headObserver = null, headRaf = 0;
  function mountStyle() {
    const parent = document.head || document.documentElement;
    if (!parent) return;
    if (style.textContent) {
      if (style.parentNode !== parent || parent.lastElementChild !== style) parent.append(style);
    } else if (style.isConnected) {
      style.remove();
    }
    // Keep our stylesheet at the end of <head> even after YouTube appends late Polymer styles
    if (document.head && !headObserver) {
      headObserver = new MutationObserver(() => {
        if (!style.textContent || !document.head || document.head.lastElementChild === style) return;
        if (headRaf) return;
        headRaf = requestAnimationFrame(() => {
          headRaf = 0;
          if (style.textContent && document.head && document.head.lastElementChild !== style) {
            document.head.append(style);
          }
        });
      });
      headObserver.observe(document.head, { childList: true });
    }
  }

  function apply() {
    const css = on && Y ? buildCss() : "";
    style.textContent = css;
    mountStyle();
    if (on && Y && Y.colors) document.documentElement.dataset.windradDark = "1";
    else delete document.documentElement.dataset.windradDark;
    if (!CHAT && !EMBED && !MUSIC) { redirectShorts(); scheduleTheater(); }
  }

  async function load() {
    if (!flowContextAlive()) return;
    S = await flowLoad();
    if (!flowContextAlive()) return;
    if (MUSIC) {
      const { ytm = {} } = await flowStorageGet("ytm");
      on = !!S.modules.ytmusic;
      Y = {
        ...FLOW_YTM_DEFAULTS, ...ytm,
        custom: { ...FLOW_YTM_DEFAULTS.custom, ...(ytm.custom || {}) },
      };
    } else {
      const { yt = {} } = await flowStorageGet("yt");
      on = !!S.modules.youtube;
      Y = {
        ...FLOW_YT_DEFAULTS, ...yt,
        hide: { ...FLOW_YT_DEFAULTS.hide, ...(yt.hide || {}) },
        custom: { ...FLOW_YT_DEFAULTS.custom, ...(yt.custom || {}) },
      };
    }
    apply();
    if (on && Y) {
      scheduleQuality();
      scheduleStartVolume();
    }
    if (typeof flowResetVolumeHud === "function") flowResetVolumeHud();
  }

  let theaterDoneFor = "", theaterTimer = null;
  function scheduleTheater() {
    clearInterval(theaterTimer);
    if (!on || !Y || !Y.hide.chat || !Y.hide.chatTheater) return;
    let tries = 0;
    theaterTimer = setInterval(() => {
      const id = new URLSearchParams(location.search).get("v") || "";
      const flexy = document.querySelector("ytd-watch-flexy");
      const live = document.querySelector("ytd-live-chat-frame, #chat-container ytd-live-chat-frame") || (flexy && flexy.hasAttribute("live-chat-present"));
      if (++tries > 25 || !id || id === theaterDoneFor) { clearInterval(theaterTimer); return; }
      if (!flexy || !live) return;
      theaterDoneFor = id;
      clearInterval(theaterTimer);
      if (!flexy.hasAttribute("theater")) document.querySelector(".ytp-size-button")?.click();
    }, 600);
  }
  window.addEventListener("yt-navigate-finish", () => { if (!CHAT && !MUSIC) scheduleTheater(); });

  function redirectShorts() {
    if (!on || !Y || !Y.hide.shorts || !Y.hide.redirect) return;
    const m = location.pathname.match(/^\/shorts\/([\w-]{6,})/);
    if (m) location.replace(`/watch?v=${m[1]}`);
  }
  window.addEventListener("yt-navigate-start", redirectShorts);
  window.addEventListener("yt-navigate-finish", () => { redirectShorts(); mountStyle(); });
  document.addEventListener("DOMContentLoaded", () => { mountStyle(); if (!S || !Y) load().catch(() => {}); });
  window.addEventListener("load", () => { mountStyle(); if (!S || !Y) load().catch(() => {}); });
  window.addEventListener("pageshow", () => { load().catch(() => {}); });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      mountStyle();
      if (!S || !Y || (on && Y.colors && !style.isConnected)) load().catch(() => {});
    }
  });
  browser.runtime.onMessage.addListener((m) => {
    if (m && m.type === "flow-reapply") { load().catch(() => {}); return true; }
  });

  /* ======================================================================
     Volume: hold RIGHT mouse button + wheel (YouTube & YouTube Music)
     0 – 100 % moves YouTube / YT Music's own slider; above 100 % Flow's
     volume booster takes over up to 600 % (both DOM & Tab-Boost modes).
     ====================================================================== */
  const BRIDGE_METHODS = [
    "getVolume", "setVolume", "isMuted", "unMute", "syncMusicSlider",
    "getAvailableQualityLevels", "setPlaybackQualityRange", "setPlaybackQuality",
  ];
  function bridgeCall(method, args) {
    window.dispatchEvent(new CustomEvent("windrad-yt-call", { detail: JSON.stringify({ method, args }) }));
    const raw = document.documentElement.getAttribute("data-windrad-yt-result");
    document.documentElement.removeAttribute("data-windrad-yt-result");
    try { return raw === null ? undefined : JSON.parse(raw); } catch { return undefined; }
  }
  const player = () => {
    const p = document.getElementById("movie_player");
    if (!p) return null;
    if (p.wrappedJSObject) return p.wrappedJSObject;
    if (typeof p.getVolume === "function") return p;
    const proxy = {};
    for (const m of BRIDGE_METHODS) proxy[m] = (...args) => bridgeCall(m, args);
    return proxy;
  };

  let rightDown = false, wheelUsed = false, wheelBound = false;
  const onRightWheel = (e) => {
    if (CHAT || !rightDown || !on || !Y || !Y.wheel) return;
    e.preventDefault(); e.stopImmediatePropagation();
    wheelUsed = true;
    changeVolume(e.deltaY < 0 ? Y.step : -Y.step);
  };
  const setWheelBound = (active) => {
    if (active === wheelBound) return;
    wheelBound = active;
    if (active) window.addEventListener("wheel", onRightWheel, { capture: true, passive: false });
    else window.removeEventListener("wheel", onRightWheel, { capture: true });
  };
  window.addEventListener("mousedown", (e) => {
    if (e.button === 2) {
      rightDown = true; wheelUsed = false;
      if (!CHAT && on && Y && Y.wheel) setWheelBound(true);
    }
  }, true);
  window.addEventListener("mouseup", (e) => {
    if (e.button === 2) { setWheelBound(false); setTimeout(() => { rightDown = false; }, 0); }
  }, true);
  window.addEventListener("blur", () => { rightDown = false; setWheelBound(false); });
  window.addEventListener("contextmenu", (e) => {
    if (wheelUsed) { e.preventDefault(); e.stopImmediatePropagation(); wheelUsed = false; }
  }, true);

  function changeVolume(delta) {
    const p = player();
    const boost = window.__flowVolume && window.__flowVolume.enabled() ? window.__flowVolume : null;
    const maxVol = boost ? (boost.max ? boost.max() : 600) : 100;
    const video = document.querySelector("video");
    let base = 100;
    try { base = p && p.getVolume ? p.getVolume() : Math.round((video ? video.volume : 1) * 100); } catch {}
    const extra = boost && base >= 100 ? boost.get() : 100;
    const total = Math.max(0, Math.min(maxVol, (base < 100 ? base : extra) + delta));
    const clamped = Math.min(100, total);
    try {
      if (p && p.setVolume) {
        if (p.isMuted && p.isMuted() && total > 0) p.unMute();
        p.setVolume(clamped);
        if (MUSIC) bridgeCall("syncMusicSlider", [clamped]);
      } else if (video) {
        video.muted = false;
        video.volume = clamped / 100;
      }
    } catch {}
    if (boost) Promise.resolve(boost.set(total > 100 ? total : 100)).catch(() => {});
    showVolume(total, maxVol);
  }

  /* ---- Unified Theme Frosted Glass Volume HUD (shared helper) ---- */
  function showVolume(v, maxVol) {
    const boostOn = !!(window.__flowVolume && window.__flowVolume.enabled());
    const max = maxVol || (boostOn ? (window.__flowVolume.max ? window.__flowVolume.max() : 600) : 100);
    flowShowVolumeHud(v, max, S, overlayPalette());
  }

  /* ======================================================================
     Quality & start volume
     ====================================================================== */
  const Q = { 4320: "highres", 2160: "hd2160", 1440: "hd1440", 1080: "hd1080", 720: "hd720", 480: "large", 360: "medium" };
  const ORDER = ["highres", "hd2880", "hd2160", "hd1440", "hd1080", "hd720", "large", "medium", "small", "tiny"];
  function setQuality() {
    if (CHAT || MUSIC || !on || !Y || !Y.quality || Y.quality === "auto") return true;
    const p = player();
    if (!p || !p.getAvailableQualityLevels) return false;
    let levels = [];
    try { levels = Array.from(p.getAvailableQualityLevels()).filter((l) => l !== "auto"); } catch {}
    if (!levels.length) return false;
    const want = ORDER.indexOf(Q[Y.quality]);
    const pick = levels.find((l) => ORDER.indexOf(l) >= want) || levels[levels.length - 1];
    try {
      p.setPlaybackQualityRange(pick, pick);
      if (p.setPlaybackQuality) p.setPlaybackQuality(pick);
    } catch { return false; }
    return true;
  }

  let startVolDoneFor = "", startVolTimer = null;
  function scheduleStartVolume() {
    clearInterval(startVolTimer);
    if (CHAT || EMBED || !on || !Y || !Y.startVolume) return;
    let tries = 0;
    startVolTimer = setInterval(() => {
      const id = new URLSearchParams(location.search).get("v") || location.pathname;
      if (++tries > 20 || id === startVolDoneFor) { clearInterval(startVolTimer); return; }
      const p = player();
      if (!p || !p.setVolume || !document.querySelector("video")) return;
      try {
        const v = Math.max(0, Math.min(100, Math.round(Y.startVolumeValue)));
        if (v > 0 && p.isMuted && p.isMuted()) p.unMute();
        p.setVolume(v);
        if (MUSIC) bridgeCall("syncMusicSlider", [v]);
        startVolDoneFor = id;
        clearInterval(startVolTimer);
      } catch {}
    }, 500);
  }
  window.addEventListener("yt-navigate-finish", scheduleStartVolume);
  document.addEventListener("loadeddata", (e) => { if (e.target instanceof HTMLVideoElement) scheduleStartVolume(); }, true);

  let qTimer = null;
  function scheduleQuality() {
    clearInterval(qTimer);
    let tries = 0;
    qTimer = setInterval(() => { if (setQuality() || ++tries > 20) clearInterval(qTimer); }, 700);
  }
  window.addEventListener("yt-navigate-finish", scheduleQuality);
  window.addEventListener("load", scheduleQuality);
  document.addEventListener("loadeddata", (e) => { if (e.target instanceof HTMLVideoElement) scheduleQuality(); }, true);

  /* ======================================================================
     Picture-in-picture (Document PiP)
     ====================================================================== */
  const MAIN = !CHAT && !EMBED && !MINI && !MUSIC;
  let pipWin = null, pipSize = null;
  if (flowContextAlive()) {
    browser.storage.local.get("pipSize").then((r) => { pipSize = r.pipSize || null; }).catch(() => {});
  }

  async function enterPip(returnTab) {
    const api = window.documentPictureInPicture;
    if (!MAIN || !api || !api.requestWindow) return false;
    if (pipWin) { pipWin.focus(); return true; }
    const v = document.querySelector("#movie_player video.html5-main-video") || document.querySelector("video");
    if (!v) return false;
    let win;
    try { win = await api.requestWindow({ width: (pipSize && pipSize.w) || 480, height: (pipSize && pipSize.h) || 270 }); }
    catch { return false; }
    const parent = v.parentNode, next = v.nextSibling, wasPlaying = !v.paused;
    const old = { style: v.getAttribute("style"), controls: v.controls };
    const d = win.document;
    const st = d.createElement("style");
    st.textContent = `html, body { margin: 0; height: 100%; background: #000; overflow: hidden; }
      video { position: fixed; inset: 0; width: 100% !important; height: 100% !important; object-fit: contain; background: #000; }`;
    d.head.append(st);
    d.title = document.title.replace(/ - YouTube$/, "");
    v.removeAttribute("style");
    v.controls = true;
    d.body.append(v);
    window.__windradPipVideo = v;
    if (wasPlaying) v.play().catch(() => {});
    pipWin = win;
    win.addEventListener("pagehide", () => {
      const playing = !v.paused;
      browser.storage.local.set({ pipSize: { w: win.innerWidth, h: win.innerHeight } }).catch(() => {});
      v.controls = old.controls;
      if (old.style !== null) v.setAttribute("style", old.style);
      if (next && next.parentNode === parent) parent.insertBefore(v, next); else parent.append(v);
      window.__windradPipVideo = null;
      pipWin = null;
      if (playing) v.play().catch(() => {});
      window.dispatchEvent(new Event("resize"));
    });
    browser.runtime.sendMessage({ type: "flow-player-pipopen", returnTab }).catch(() => {});
    return true;
  }

  function pipPrompt(returnTab) {
    document.querySelector("windrad-flow-pip-prompt")?.remove();
    const h = document.createElement("windrad-flow-pip-prompt");
    const root = h.attachShadow({ mode: "closed" });
    const T = overlayTokens();
    const st = document.createElement("style");
    st.textContent = `
      :host { all: initial; }
      .w {
        position: fixed; inset: 0; z-index: 2147483647; display: grid; place-items: center;
        background: ${T.scrim}; backdrop-filter: blur(8px);
        animation: f 200ms ease both;
        font: 600 15px "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif;
      }
      button {
        all: unset; font: inherit; cursor: pointer; display: flex; align-items: center; gap: 12px;
        padding: 16px 26px; border-radius: 18px; color: ${T.text};
        background: ${T.glassSolid}; backdrop-filter: blur(24px) saturate(1.4);
        border: 1px solid ${T.borderAccent};
        box-shadow: ${T.shine}, ${T.shadow}, 0 0 34px ${T.glow};
        animation: p 280ms cubic-bezier(.16, 1, .3, 1) both; transition: transform 120ms ease;
      }
      button:hover { transform: scale(1.03); }
      button:active { transform: scale(0.97); }
      button:focus-visible { outline: 2px solid ${T.accent}; outline-offset: 3px; }
      svg { width: 22px; height: 22px; color: ${T.accent}; }
      small { display: block; margin-top: 10px; text-align: center; color: ${T.muted}; font-weight: 400; font-size: 12px; }
      @keyframes f { from { opacity: 0; } }
      @keyframes p { from { opacity: 0; transform: scale(0.92); } }`;
    const isDe = (S && S.lang === "de") || /^de/.test(navigator.language);
    const b = document.createElement("button");
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg"); svg.setAttribute("viewBox", "0 0 24 24");
    const pth = document.createElementNS(ns, "path"); pth.setAttribute("fill", "currentColor");
    pth.setAttribute("d", "M3 5h18v14H3zm2 2v10h14V7zm7 2h5v4h-5z"); svg.append(pth);
    const label = document.createElement("span");
    label.textContent = isDe ? "Bild-im-Bild starten" : "Start picture-in-picture";
    b.append(svg, label);
    const hint = document.createElement("small");
    hint.textContent = isDe ? "Esc oder Klick daneben: abbrechen" : "Esc or click outside: cancel";
    const box = document.createElement("div"); box.append(b, hint);
    const w = document.createElement("div"); w.className = "w"; w.append(box);
    root.append(st, w);
    document.documentElement.append(h);
    const close = () => { h.remove(); window.removeEventListener("keydown", esc, true); };
    const esc = (e) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", esc, true);
    w.addEventListener("click", (e) => { if (e.target === w) close(); });
    b.addEventListener("click", async () => { close(); await enterPip(returnTab); });
    b.focus();
  }

  function addPipButton() {
    if (!MAIN || !window.documentPictureInPicture) return;
    const bar = document.querySelector("#movie_player .ytp-right-controls");
    if (!bar || bar.querySelector(".windrad-pip-btn")) return;
    const b = document.createElement("button");
    b.className = "ytp-button windrad-pip-btn";
    b.title = /^de/.test(navigator.language) ? "Bild-im-Bild (Windrad Flow)" : "Picture-in-picture (Windrad Flow)";
    b.setAttribute("aria-label", b.title);
    b.style.cssText = "display:inline-flex;align-items:center;justify-content:center;";
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg"); svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "60%"); svg.setAttribute("height", "60%");
    const pth = document.createElementNS(ns, "path"); pth.setAttribute("fill", "#fff");
    pth.setAttribute("d", "M3 5h18v14H3zm2 2v10h14V7zm7 2h5v4h-5z"); svg.append(pth);
    b.append(svg);
    b.addEventListener("click", (e) => { e.stopPropagation(); enterPip(null); });
    bar.prepend(b);
  }
  if (MAIN) {
    window.addEventListener("yt-navigate-finish", () => setTimeout(addPipButton, 500));
    setInterval(addPipButton, 2000);
    browser.runtime.onMessage.addListener((m) => { if (m && m.type === "flow-yt-pip-prompt") pipPrompt(m.returnTab); });
  }

  load().catch(() => {});
  browser.storage.onChanged.addListener((c) => {
    const keyChanged = MUSIC ? c.ytm : c.yt;
    if (keyChanged || c.modules || c.theme || c.customThemes || c.color1 || c.color2 || c.lang) {
      load().then(scheduleQuality).catch(() => {});
    }
  });
  window.addEventListener("load", scheduleStartVolume);
})();
