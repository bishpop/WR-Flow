/* =====================================================================
   Windrad Flow – Instagram Timeline + Permanent Reels Volume Control
   Runs on instagram.com, facebook.com & fb.watch:
   1. Right-click + mouse wheel adjusts volume smoothly on Instagram Reels,
      Facebook Reels and feed videos (0 – 100 % native, up to 600 % with
      Flow Volume Control) with the unified Theme-Glass Volume HUD.
   2. Permanent sound lock: persists your chosen volume per site in
      storage.local and actively keeps Reels unmuted at your level across
      loops/replays, next Reels and reloads (while still respecting
      explicit clicks on the site's own mute button).
   3. Clean 2-tier Theme-Glass Instagram Timeline: full-width precision
      scrubber on top, uncluttered controls below, slim passive hairline
      at rest so captions stay unobstructed.
   ===================================================================== */
(() => {
  "use strict";
  if (window.top !== window || window.__windradFlowReels) return;
  window.__windradFlowReels = true;

  const IS_IG = /(^|\.)instagram\.com$/i.test(location.hostname);
  const IS_FB = /(^|\.)(facebook\.com|fb\.watch)$/i.test(location.hostname);
  if (!IS_IG && !IS_FB) return;

  const SITE_KEY = IS_IG ? "instagram.com" : "facebook.com";

  let S = null;
  let igOn = true;
  let igOpts = { showBar: "hover", speed: true, seekKeys: true };
  let volOpts = { ...FLOW_VOL_DEFAULTS };

  // Permanent per-site volume (0 – 600). null = user hasn't set a preference yet.
  let savedVol = null;
  let lastNonZeroVol = 60;
  let applyingVol = false;
  let observedUnmuted = false;
  let pendingUnmute = false;
  let saveVolTimer = null;
  let guardWin = 0, guardHits = 0;

  // Track genuine user clicks on Instagram/Facebook's own small mute button
  // so automatic replay/loop re-mutes are blocked while manual mute clicks still work.
  let lastSiteMuteClickAt = 0;

  const SPEEDS = [1, 1.25, 1.5, 2, 0.5];
  let currentSpeed = 1;

  function loadSessionFallback() {
    try {
      const v = sessionStorage.getItem("windradReelsVol");
      if (v !== null && !Number.isNaN(+v)) {
        savedVol = Math.max(0, Math.min(600, Math.round(+v)));
        if (savedVol > 0) lastNonZeroVol = savedVol;
      }
    } catch {}
  }
  loadSessionFallback();

  function persistSavedVol(val) {
    savedVol = Math.max(0, Math.min(600, Math.round(val)));
    if (savedVol > 0) lastNonZeroVol = savedVol;
    try { sessionStorage.setItem("windradReelsVol", String(savedVol)); } catch {}
    clearTimeout(saveVolTimer);
    saveVolTimer = setTimeout(async () => {
      if (!flowContextAlive()) return;
      try {
        const { reelsVol = {} } = await browser.storage.local.get("reelsVol");
        reelsVol[SITE_KEY] = savedVol;
        await browser.storage.local.set({ reelsVol });
      } catch {}
    }, 180);
  }

  /* ======================================================================
     Active video detection (handles preloaded prev/next Reels & modals)
     ====================================================================== */
  function findActiveVideo(px, py) {
    const videos = document.querySelectorAll("video");
    if (!videos.length) return null;
    const hasDialog = !!document.querySelector('[role="dialog"] video');
    const vw = window.innerWidth, vh = window.innerHeight;
    let best = null, bestScore = -Infinity;

    for (const v of videos) {
      const r = v.getBoundingClientRect();
      if (r.width < 120 || r.height < 120) continue;
      if (r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) continue;
      const cs = getComputedStyle(v);
      if (cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) continue;

      const visW = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
      const visH = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
      const visFrac = (visW * visH) / (r.width * r.height);
      if (visFrac < 0.25) continue;

      let score = visFrac * 400;
      if (hasDialog && v.closest('[role="dialog"]')) score += 5000;
      if (typeof px === "number" && typeof py === "number" &&
          px >= r.left && px <= r.right && py >= r.top && py <= r.bottom) {
        score += 10000;
      }
      if (!v.paused && !v.ended) score += 2200;
      if (v.readyState >= 1 && Number.isFinite(v.duration) && v.duration > 0) score += 500;
      const dist = Math.hypot((r.left + r.width / 2) - vw / 2, (r.top + r.height / 2) - vh / 2);
      score += Math.max(0, 1000 - dist);

      if (score > bestScore) { bestScore = score; best = v; }
    }
    return best;
  }

  /* ======================================================================
     Permanent Sound Lock (survives Reel loops, replays, scrolls & reloads)
     ====================================================================== */
  function canAutoUnmute() {
    if (navigator.userActivation && navigator.userActivation.hasBeenActive) return true;
    return observedUnmuted;
  }

  function applyTargetSound(v, targetVol, forceUnmute = false) {
    if (!(v instanceof HTMLVideoElement) || targetVol === null) return;
    const now = Date.now();
    if (now - guardWin > 500) { guardWin = now; guardHits = 0; }
    if (++guardHits > 16) return;

    const clamped = Math.min(100, Math.max(0, targetVol));
    const wantMuted = clamped === 0;
    const targetFloat = clamped / 100;

    // Never call v.muted = false before user activation (avoids Chromium autoplay pause + console warning)
    const allowedToUnmute = canAutoUnmute() || (forceUnmute && (!navigator.userActivation || navigator.userActivation.hasBeenActive));

    applyingVol = true;
    try {
      if (Math.abs(v.volume - targetFloat) > 0.005) v.volume = targetFloat;
      if (wantMuted) {
        if (!v.muted) v.muted = true;
        pendingUnmute = false;
      } else if (v.muted) {
        if (allowedToUnmute) {
          v.muted = false;
          pendingUnmute = false;
        } else {
          pendingUnmute = true;
        }
      }
    } catch {} finally {
      applyingVol = false;
    }

    // Keep Flow boost (> 100 %) synced on newly loaded/looped videos too
    const boost = window.__flowVolume && window.__flowVolume.enabled() ? window.__flowVolume : null;
    if (boost && targetVol > 100 && boost.get() !== targetVol) {
      boost.set(targetVol, false).catch(() => {});
    }
  }

  function applySavedSound(v, forceUnmute = false) {
    if (!(v instanceof HTMLVideoElement)) return;
    if (savedVol !== null) {
      applyTargetSound(v, savedVol, forceUnmute);
    } else if (v.__flowLastVol && v.__flowLastVol > 0 && v.muted) {
      applyTargetSound(v, v.__flowLastVol, forceUnmute);
    }
  }

  function applySpeed(v) {
    if (!(v instanceof HTMLVideoElement) || !IS_IG || currentSpeed === 1) return;
    try { if (v.playbackRate !== currentSpeed) v.playbackRate = currentSpeed; } catch {}
  }

  // Detect ONLY intentional clicks on Instagram/Facebook's own audio/mute button
  const MUTE_LABEL_RE = /(mute|unmute|audio|sound|volume|speaker|ton|stumm|lautst)/i;
  const NOT_MUTE_RE = /(like|gefällt|comment|komment|share|teilen|save|speicher|bookmark|more|mehr|follow|folgen|replay|nochmal|wiederhol)/i;
  window.addEventListener("pointerdown", (e) => {
    if (!e.isTrusted || e.button !== 0) return;
    // Ignore clicks inside our own timeline shadow host
    if (tlHost && e.composedPath && e.composedPath().includes(tlHost)) return;
    const btn = e.target && e.target.closest && e.target.closest('button, [role="button"]');
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    if (r.width > 76 || r.height > 76) return;
    const labels = [
      btn.getAttribute("aria-label"),
      btn.getAttribute("title"),
      btn.querySelector("svg[aria-label]")?.getAttribute("aria-label"),
      btn.querySelector("[aria-label]")?.getAttribute("aria-label"),
      btn.querySelector("svg title")?.textContent,
    ].filter(Boolean).join(" ");
    if (labels && MUTE_LABEL_RE.test(labels) && !NOT_MUTE_RE.test(labels)) {
      lastSiteMuteClickAt = Date.now();
    }
  }, true);

  // Unlock unmuting cleanly as soon as the browser registers real user activation
  function tryFlushPendingUnmute() {
    if (!canAutoUnmute()) return;
    window.removeEventListener("pointerup", tryFlushPendingUnmute, true);
    window.removeEventListener("click", tryFlushPendingUnmute, true);
    window.removeEventListener("keydown", tryFlushPendingUnmute, true);
    if (!pendingUnmute && (savedVol === null || savedVol === 0)) return;
    pendingUnmute = false;
    const v = activeVideo || findActiveVideo();
    if (v && savedVol !== null && savedVol > 0) applySavedSound(v, true);
  }
  window.addEventListener("pointerup", tryFlushPendingUnmute, true);
  window.addEventListener("click", tryFlushPendingUnmute, true);
  window.addEventListener("keydown", tryFlushPendingUnmute, true);

  // Guard against Instagram / Facebook re-muting or resetting volume on loop / replay / React re-render
  document.addEventListener("volumechange", (e) => {
    const v = e.target;
    if (!(v instanceof HTMLVideoElement) || applyingVol) return;

    // If user just explicitly clicked the site's own audio/mute icon, honour that click and persist it
    if (Date.now() - lastSiteMuteClickAt < 450) {
      lastSiteMuteClickAt = 0;
      if (v.muted || v.volume === 0) {
        v.__flowLastVol = 0;
        persistSavedVol(0);
      } else {
        observedUnmuted = true;
        const next = lastNonZeroVol > 0 && savedVol === 0
          ? lastNonZeroVol
          : (savedVol !== null && savedVol > 0 ? savedVol : Math.max(10, Math.round(v.volume * 100)));
        v.__flowLastVol = next;
        persistSavedVol(next);
        applyTargetSound(v, next, true);
      }
      if (IS_IG) syncTimelineNow();
      return;
    }

    const desired = savedVol !== null ? savedVol : (v.__flowLastVol > 0 ? v.__flowLastVol : null);
    if (desired === null) return;

    // Programmatic replay / loop / React reset -> immediately restore user's permanent volume
    const clamped = Math.min(100, Math.max(0, desired));
    const wantMuted = clamped === 0;
    const wrongMute = wantMuted ? !v.muted : (v.muted && canAutoUnmute());
    const wrongVol = Math.abs(v.volume - clamped / 100) > 0.015;
    if (wrongMute || wrongVol) {
      applyTargetSound(v, desired, false);
      requestAnimationFrame(() => applySavedSound(v, false));
    }
  }, true);

  for (const ev of ["play", "playing", "loadedmetadata", "loadeddata", "seeked", "ended"]) {
    document.addEventListener(ev, (e) => {
      const v = e.target;
      if (!(v instanceof HTMLVideoElement)) return;
      if (!v.paused && !v.muted && v.volume > 0) {
        observedUnmuted = true;
        if (savedVol === null) v.__flowLastVol = Math.round(v.volume * 100);
      }
      applySavedSound(v, false);
      applySpeed(v);
      if (ev === "playing" || ev === "seeked" || ev === "ended") {
        // Beat delayed React replay-mute effects right after loop wraparound
        requestAnimationFrame(() => applySavedSound(v, false));
        setTimeout(() => applySavedSound(v, false), 80);
        setTimeout(() => applySavedSound(v, false), 260);
      }
      if (IS_IG) scheduleTrack();
    }, true);
  }

  // Lightweight playback check: catches silent replay-mutes even if no seeked/ended fired
  document.addEventListener("timeupdate", (e) => {
    const v = e.target;
    if (!(v instanceof HTMLVideoElement) || v.paused || applyingVol) return;
    if (!v.muted && v.volume > 0) {
      observedUnmuted = true;
      if (savedVol === null) v.__flowLastVol = Math.round(v.volume * 100);
    }
    if (Date.now() - lastSiteMuteClickAt < 450) return;
    const desired = savedVol !== null ? savedVol : (v.__flowLastVol > 0 ? v.__flowLastVol : null);
    if (desired === null) return;
    const clamped = Math.min(100, Math.max(0, desired));
    const wantMuted = clamped === 0;
    if ((wantMuted && !v.muted) || (!wantMuted && v.muted && canAutoUnmute()) || Math.abs(v.volume - clamped / 100) > 0.02) {
      applyTargetSound(v, desired, false);
    }
  }, true);

  /* ======================================================================
     Right-click + mouse wheel volume control (Instagram & Facebook Reels)
     ====================================================================== */
  let rightDown = false, wheelUsed = false, wheelBound = false;
  const onRightWheel = (e) => {
    if (!rightDown || volOpts.reelsWheel === false) return;
    const v = findActiveVideo(e.clientX, e.clientY);
    if (!v) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    wheelUsed = true;
    const step = [2, 5, 10].includes(+volOpts.reelsStep) ? +volOpts.reelsStep : 5;
    adjustReelVolume(v, e.deltaY < 0 ? step : -step);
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
      if (volOpts.reelsWheel !== false) setWheelBound(true);
    }
  }, true);
  window.addEventListener("mouseup", (e) => {
    if (e.button === 2) { setWheelBound(false); setTimeout(() => { rightDown = false; }, 0); }
  }, true);
  window.addEventListener("blur", () => { rightDown = false; setWheelBound(false); });
  window.addEventListener("contextmenu", (e) => {
    if (wheelUsed) {
      e.preventDefault();
      e.stopImmediatePropagation();
      wheelUsed = false;
    }
  }, true);

  async function adjustReelVolume(v, delta) {
    const boost = window.__flowVolume && window.__flowVolume.enabled() ? window.__flowVolume : null;
    const maxVol = boost ? (boost.max ? boost.max() : 600) : 100;
    const base = v.muted ? 0 : Math.round(v.volume * 100);
    const extra = boost && base >= 100 ? boost.get() : 100;
    const cur = savedVol !== null ? Math.min(maxVol, savedVol) : (base < 100 ? base : extra);
    let total = Math.max(0, Math.min(maxVol, cur + delta));
    let hint = "";

    persistSavedVol(total);
    applySavedSound(v, true);

    if (boost) {
      if (total > 100) {
        const res = await boost.set(total).catch(() => null);
        if (res && !res.routed && !res.tabCaptured) {
          total = 100;
          persistSavedVol(100);
          hint = (S && S.lang === "de") ? "Für >100 % Tab-Boost im Menü nutzen" : "Use Tab Boost in menu for >100 %";
        }
      } else if (boost.get() > 100) {
        boost.set(100).catch(() => {});
      }
    }

    flowShowVolumeHud(total, maxVol, S, null, hint);
    if (IS_IG) syncTimelineNow();
  }

  /* ======================================================================
     Instagram Timeline (Sleek 2-Tier Floating Theme-Glass Player Bar)
     ====================================================================== */
  const fmt = (sec) => {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const r = String(s % 60).padStart(2, "0");
    return `${m}:${r}`;
  };

  const ICONS = {
    play: "M8 5.14v13.72a.75.75 0 0 0 1.14.64l11-6.86a.75.75 0 0 0 0-1.28l-11-6.86A.75.75 0 0 0 8 5.14",
    pause: "M7 5.5A1.5 1.5 0 0 1 8.5 4h1A1.5 1.5 0 0 1 11 5.5v13A1.5 1.5 0 0 1 9.5 20h-1A1.5 1.5 0 0 1 7 18.5zm6 0A1.5 1.5 0 0 1 14.5 4h1A1.5 1.5 0 0 1 17 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-1a1.5 1.5 0 0 1-1.5-1.5z",
    vol: "M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4",
    volHigh: "M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4M14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6",
    muted: "M3 9v6h4l5 5V4L7 9zm13.6 3 2.1-2.1-1.4-1.4-2.1 2.1-2.1-2.1-1.4 1.4 2.1 2.1-2.1 2.1 1.4 1.4 2.1-2.1 2.1 2.1 1.4-1.4z",
  };
  const SVG_NS = "http://www.w3.org/2000/svg";
  const mkIcon = (name) => {
    const s = document.createElementNS(SVG_NS, "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("aria-hidden", "true");
    const p = document.createElementNS(SVG_NS, "path");
    p.setAttribute("fill", "currentColor");
    p.setAttribute("d", ICONS[name] || ICONS.play);
    s.append(p);
    return s;
  };

  let tlHost = null, tlUi = null, activeVideo = null;
  let scrubbing = false, barHovered = false, bottomHovered = false;
  let revealTimer = null, trackRaf = 0, lastPointer = { x: -1, y: -1 };

  function timelineCss(T) {
    const calmBorder = `color-mix(in oklab, ${T.accent} 16%, ${T.lineStrong})`;
    const sheen = T.light
      ? "linear-gradient(180deg, rgba(255, 255, 255, 0.45), transparent 44%)"
      : "linear-gradient(180deg, rgba(255, 255, 255, 0.06), transparent 44%)";
    return `
      :host { all: initial; }
      .dock {
        position: fixed; z-index: 2147483640; pointer-events: none;
        display: flex; flex-direction: column; justify-content: flex-end; align-items: stretch;
        box-sizing: border-box;
        font: 500 12px/1.2 "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif;
        color: ${T.text};
        opacity: 0; transition: opacity 160ms ease;
      }
      .dock.vis { opacity: 1; }

      /* slim unobtrusive hairline when watching */
      .hair {
        position: absolute; left: 10px; right: 10px; bottom: 5px; height: 2.5px;
        border-radius: 99px;
        background: rgba(255, 255, 255, 0.24);
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.48);
        overflow: hidden; pointer-events: none;
        opacity: 0.92; transition: opacity 180ms ease;
      }
      .hair i {
        display: block; height: 100%; width: 0%; border-radius: 99px;
        background: linear-gradient(90deg, ${T.accent}, ${T.second});
      }
      .dock.expanded .hair { opacity: 0; }

      /* calm, spacious 2-tier frosted glass player capsule */
      .cap {
        position: relative;
        margin: 0 10px 10px;
        padding: 7px 12px 6px;
        display: flex; flex-direction: column; gap: 4px;
        border-radius: 14px;
        background: ${sheen}, color-mix(in oklab, ${T.panel} ${T.light ? 88 : 80}%, transparent);
        backdrop-filter: blur(24px) saturate(1.5);
        border: 1px solid ${calmBorder};
        box-shadow: ${T.shine}, 0 14px 34px rgba(0, 0, 0, ${T.light ? 0.16 : 0.44});
        opacity: 0; transform: translateY(6px) scale(0.985);
        pointer-events: none;
        transition: opacity 180ms ease, transform 210ms cubic-bezier(.16, 1, .3, 1);
      }
      .dock.vis.expanded .cap {
        opacity: 0.98; transform: none; pointer-events: auto;
      }
      .dock.vis.expanded .cap:hover { opacity: 1; }

      /* Row 1: full-width precision scrubber */
      .scrub-wrap {
        --slider-track-size: 4px;
        position: relative; width: 100%; height: 16px;
        display: flex; align-items: center;
      }
      .scrub-wrap:hover { --slider-track-size: 5px; }
      .buf {
        position: absolute; left: 0; right: 0; top: 50%; height: var(--slider-track-size);
        transform: translateY(-50%); border-radius: 99px; overflow: hidden;
        pointer-events: none; z-index: 0;
        transition: height 120ms ease;
      }
      .buf i {
        display: block; height: 100%; width: 0%;
        background: color-mix(in oklab, ${T.text} 20%, transparent);
      }
      .tip {
        position: absolute; bottom: 22px; left: 0; transform: translateX(-50%);
        padding: 3px 8px; border-radius: 8px;
        font-size: 11px; font-weight: 600; font-variant-numeric: tabular-nums;
        background: ${T.glassSolid}; backdrop-filter: blur(18px);
        border: 1px solid ${calmBorder};
        box-shadow: ${T.shine}, 0 8px 20px rgba(0, 0, 0, 0.36);
        color: ${T.text}; pointer-events: none;
        opacity: 0; transition: opacity 100ms ease;
      }
      .tip.show { opacity: 1; }

      input[type="range"] {
        --slider-thumb-size: 12px;
        --attr-min: 0;
        --attr-max: 1000;
        --control-value: 0;
        --slider-progress: calc(progress(var(--control-value), var(--attr-min), var(--attr-max)) * 100%);
        position: relative; z-index: 1;
        appearance: none; inline-size: 100%; block-size: 16px;
        margin: 0; padding: 0; border: 0; background: transparent; cursor: pointer;
      }
      @supports not (opacity: progress(1, 0, 100)) {
        input[type="range"] {
          --slider-progress: calc((var(--control-value) - var(--attr-min)) / (var(--attr-max) - var(--attr-min)) * 100%);
        }
      }
      input[type="range"]:focus-visible { outline: 2px solid ${T.accent}; outline-offset: 2px; border-radius: 8px; }
      input[type="range"]::-webkit-slider-runnable-track {
        block-size: var(--slider-track-size); border: 0; border-radius: 99px;
        background: linear-gradient(
          to right,
          ${T.accent} 0%,
          ${T.second} var(--slider-progress),
          ${T.track} var(--slider-progress)
        );
      }
      input[type="range"]::-webkit-slider-thumb {
        -webkit-appearance: none; appearance: none;
        inline-size: var(--slider-thumb-size); block-size: var(--slider-thumb-size);
        margin-block-start: calc((var(--slider-track-size) - var(--slider-thumb-size)) / 2);
        border: 0; border-radius: 50%;
        background: ${T.text};
        box-shadow: 0 0 0 2px ${T.accent}, 0 2px 6px rgba(0, 0, 0, 0.34);
        transform: scale(0); opacity: 0;
        transition: transform 130ms cubic-bezier(.16, 1, .3, 1), opacity 130ms ease;
      }
      .cap:hover input[type="range"]::-webkit-slider-thumb,
      input[type="range"]:focus-visible::-webkit-slider-thumb {
        transform: scale(0.86); opacity: 0.95;
      }
      .scrub-wrap:hover input[type="range"]::-webkit-slider-thumb,
      input[type="range"]:active::-webkit-slider-thumb {
        transform: scale(1.1); opacity: 1;
      }
      input[type="range"]::-moz-range-track { block-size: var(--slider-track-size); border: 0; border-radius: 99px; background: ${T.track}; }
      input[type="range"]::-moz-range-progress { block-size: var(--slider-track-size); border-radius: 99px; background: linear-gradient(to right, ${T.accent}, ${T.second}); }
      input[type="range"]::-moz-range-thumb {
        inline-size: var(--slider-thumb-size); block-size: var(--slider-thumb-size);
        border: 2px solid ${T.accent}; border-radius: 50%; background: ${T.text};
      }

      /* Row 2: clean, airy control strip */
      .row {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        height: 26px;
      }
      .grp { display: flex; align-items: center; gap: 6px; min-width: 0; }

      button {
        all: unset; font: inherit; color: inherit; cursor: pointer;
        display: grid; place-items: center; flex: none;
        border-radius: 8px; transition: background-color 130ms ease, color 130ms ease, transform 90ms ease;
      }
      button:hover { background: ${T.hover}; }
      button:active { transform: scale(0.92); }
      button:focus-visible { outline: 2px solid ${T.accent}; outline-offset: 2px; }

      .ib { width: 26px; height: 26px; color: ${T.text}; opacity: 0.9; }
      .ib:hover { opacity: 1; }
      .ib svg { width: 15px; height: 15px; }

      .time {
        font-size: 11px; font-weight: 500;
        font-variant-numeric: tabular-nums; color: ${T.muted};
        white-space: nowrap; user-select: none; letter-spacing: 0.01em;
      }
      .time b { color: ${T.text}; font-weight: 600; }

      .spd {
        height: 22px; padding: 0 7px; border-radius: 7px;
        font-size: 10.5px; font-weight: 600; font-variant-numeric: tabular-nums;
        color: ${T.muted}; background: transparent; border: 1px solid transparent;
      }
      .spd:hover { color: ${T.text}; background: ${T.hover}; }
      .spd.on {
        color: ${T.accent};
        border-color: color-mix(in oklab, ${T.accent} 32%, transparent);
        background: color-mix(in oklab, ${T.accent} 13%, transparent);
      }
      .spd.hidden { display: none; }

      .vol-wrap { display: inline-flex; align-items: center; gap: 4px; }
      .vol-pct {
        font-size: 10.5px; font-weight: 600; font-variant-numeric: tabular-nums;
        color: ${T.muted}; display: none;
      }
      .vol-pct.show { display: inline; }
      .vol-pct.over { color: ${T.accent}; font-weight: 700; }

      @media (prefers-reduced-motion: reduce) {
        .dock, .cap, .hair, .tip, .buf, input[type="range"]::-webkit-slider-thumb { transition: none !important; }
      }
      @media (forced-colors: active) {
        .cap, .tip { border: 1px solid CanvasText; background: Canvas; color: CanvasText; }
      }
    `;
  }

  function ensureTimeline() {
    if (tlHost && tlHost.isConnected) return tlUi;
    tlHost?.remove();
    tlHost = document.createElement("windrad-flow-ig-timeline");
    tlHost.style.cssText = "all: initial;";
    const root = tlHost.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = timelineCss(flowThemeTokens(S));

    const dock = document.createElement("div");
    dock.className = "dock";
    dock.setAttribute("role", "region");
    dock.setAttribute("aria-label", "Instagram Timeline");

    const hair = document.createElement("div");
    hair.className = "hair";
    const hairFill = document.createElement("i");
    hair.append(hairFill);

    const scrubWrap = document.createElement("div");
    scrubWrap.className = "scrub-wrap";
    const buf = document.createElement("div");
    buf.className = "buf";
    const bufFill = document.createElement("i");
    buf.append(bufFill);
    const tip = document.createElement("span");
    tip.className = "tip";
    const range = document.createElement("input");
    range.type = "range";
    range.min = "0";
    range.max = "1000";
    range.step = "1";
    range.value = "0";
    range.setAttribute("aria-label", "Video timeline");
    scrubWrap.append(buf, tip, range);

    const playBtn = document.createElement("button");
    playBtn.className = "ib";
    playBtn.type = "button";
    playBtn.setAttribute("aria-label", "Play / Pause");
    playBtn.append(mkIcon("pause"));

    const time = document.createElement("span");
    time.className = "time";
    const curEl = document.createElement("b");
    curEl.textContent = "0:00";
    const durEl = document.createElement("span");
    durEl.textContent = " / 0:00";
    time.append(curEl, durEl);

    const leftGrp = document.createElement("div");
    leftGrp.className = "grp";
    leftGrp.append(playBtn, time);

    const spdBtn = document.createElement("button");
    spdBtn.className = "spd";
    spdBtn.type = "button";
    spdBtn.textContent = "1×";
    spdBtn.title = (S && S.lang === "de") ? "Geschwindigkeit (Rechtsklick: 1×)" : "Playback speed (right-click: 1×)";

    const volBtn = document.createElement("button");
    volBtn.className = "ib";
    volBtn.type = "button";
    volBtn.setAttribute("aria-label", "Mute / Unmute");
    volBtn.append(mkIcon("vol"));
    const volPct = document.createElement("span");
    volPct.className = "vol-pct";
    const volWrap = document.createElement("span");
    volWrap.className = "vol-wrap";
    volWrap.append(volPct, volBtn);

    const rightGrp = document.createElement("div");
    rightGrp.className = "grp";
    rightGrp.append(spdBtn, volWrap);

    const row = document.createElement("div");
    row.className = "row";
    row.append(leftGrp, rightGrp);

    const cap = document.createElement("div");
    cap.className = "cap";
    cap.append(scrubWrap, row);

    for (const ev of ["click", "mousedown", "mouseup", "pointerdown", "pointerup", "dblclick"]) {
      cap.addEventListener(ev, (e) => e.stopPropagation());
    }
    cap.addEventListener("pointerenter", () => { barHovered = true; updateExpandState(); });
    cap.addEventListener("pointerleave", () => { barHovered = false; updateExpandState(); });

    playBtn.addEventListener("click", () => {
      if (!activeVideo) return;
      if (activeVideo.paused) activeVideo.play().catch(() => {});
      else activeVideo.pause();
      syncTimelineNow();
    });

    range.addEventListener("pointerdown", () => { scrubbing = true; });
    const endScrub = () => { if (scrubbing) { scrubbing = false; syncTimelineNow(); } };
    range.addEventListener("pointerup", endScrub);
    range.addEventListener("change", endScrub);
    range.addEventListener("input", () => {
      if (!activeVideo || !Number.isFinite(activeVideo.duration) || activeVideo.duration <= 0) return;
      const frac = +range.value / 1000;
      const target = frac * activeVideo.duration;
      activeVideo.currentTime = target;
      curEl.textContent = fmt(target);
      hairFill.style.width = `${frac * 100}%`;
      flowSyncSlider(range, () => fmt(target));
    });

    scrubWrap.addEventListener("pointermove", (e) => {
      if (!activeVideo || !Number.isFinite(activeVideo.duration) || activeVideo.duration <= 0) return;
      const r = scrubWrap.getBoundingClientRect();
      const frac = Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width)));
      tip.textContent = fmt(frac * activeVideo.duration);
      tip.style.left = `${frac * 100}%`;
      tip.classList.add("show");
    });
    scrubWrap.addEventListener("pointerleave", () => tip.classList.remove("show"));

    spdBtn.addEventListener("click", () => {
      if (!activeVideo) return;
      const idx = SPEEDS.indexOf(currentSpeed);
      currentSpeed = SPEEDS[(idx + 1) % SPEEDS.length];
      activeVideo.playbackRate = currentSpeed;
      syncTimelineNow();
    });
    spdBtn.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      e.stopPropagation();
      currentSpeed = 1;
      if (activeVideo) activeVideo.playbackRate = 1;
      syncTimelineNow();
    });

    volBtn.addEventListener("click", () => {
      if (!activeVideo) return;
      if (activeVideo.muted || activeVideo.volume === 0) {
        const next = lastNonZeroVol > 0 ? lastNonZeroVol : 60;
        persistSavedVol(next);
        applySavedSound(activeVideo, true);
      } else {
        persistSavedVol(0);
        applySavedSound(activeVideo, true);
      }
      syncTimelineNow();
    });

    dock.append(hair, cap);
    root.append(style, dock);
    document.documentElement.append(tlHost);
    tlUi = { style, dock, hairFill, bufFill, playBtn, range, curEl, durEl, spdBtn, volBtn, volPct };
    return tlUi;
  }

  let tempReveal = false;
  function flashTimeline() {
    tempReveal = true;
    updateExpandState();
    clearTimeout(revealTimer);
    revealTimer = setTimeout(() => { tempReveal = false; updateExpandState(); }, 1500);
  }

  function updateExpandState() {
    if (!tlUi) return;
    const expand = igOpts.showBar === "always" || barHovered || bottomHovered || scrubbing || tempReveal || (activeVideo && activeVideo.paused);
    tlUi.dock.classList.toggle("expanded", !!expand);
  }

  function hideTimeline() {
    barHovered = false;
    bottomHovered = false;
    if (tlUi) {
      tlUi.dock.classList.remove("vis", "expanded");
    }
  }

  function rectsOverlap(a, b, pad = 0) {
    return a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad;
  }

  // Hide the Instagram timeline whenever a Share dialog, menu, modal backdrop, or other UI covers the video
  function isVideoObscured(v, r) {
    const overlays = document.querySelectorAll('[role="dialog"], [aria-modal="true"], [role="menu"]');
    for (const ov of overlays) {
      if (ov.contains(v)) continue;
      const or = ov.getBoundingClientRect();
      if (or.width < 40 || or.height < 40) continue;
      const cs = getComputedStyle(ov);
      if (cs.visibility === "hidden" || cs.display === "none" || parseFloat(cs.opacity) === 0) continue;
      if (rectsOverlap(or, r, 4) || ov.getAttribute("aria-modal") === "true") return true;
    }

    if (typeof document.elementsFromPoint === "function") {
      const vw = window.innerWidth, vh = window.innerHeight;
      const cx = Math.max(1, Math.min(vw - 2, r.left + r.width / 2));
      const cy = Math.max(1, Math.min(vh - 2, r.top + r.height / 2));
      const by = Math.max(1, Math.min(vh - 2, r.bottom - 26));
      let sawVideo = false;

      for (const [x, y] of [[cx, by], [cx, cy]]) {
        const stack = document.elementsFromPoint(x, y);
        const vIdx = stack.indexOf(v);
        if (vIdx !== -1) sawVideo = true;
        const limit = vIdx === -1 ? stack.length : vIdx;
        for (let i = 0; i < limit; i++) {
          const el = stack[i];
          if (!el || el === tlHost) continue;
          const dlg = el.closest && el.closest('[role="dialog"], [aria-modal="true"], [role="menu"], [role="listbox"]');
          if (dlg && !dlg.contains(v)) return true;
          const cs = getComputedStyle(el);
          if (cs.position === "fixed" && !el.contains(v)) {
            const er = el.getBoundingClientRect();
            if (er.width >= vw * 0.7 && er.height >= vh * 0.7) {
              const m = (cs.backgroundColor || "").match(/rgba?\([^,]+,[^,]+,[^,]+(?:,\s*([\d.]+))?\)/i);
              const alpha = m ? (m[1] === undefined ? 1 : parseFloat(m[1])) : 0;
              if (alpha >= 0.15) return true;
            }
          }
        }
      }
      if (!sawVideo) return true;
    }
    return false;
  }

  function syncTimelineNow() {
    if (!IS_IG || !igOn || !activeVideo || !activeVideo.isConnected) { hideTimeline(); return; }
    const v = activeVideo;
    const dur = v.duration;
    if (!Number.isFinite(dur) || dur <= 0.5) { hideTimeline(); return; }

    const r = v.getBoundingClientRect();
    if (r.width < 180 || r.height < 140 || r.bottom <= 0 || r.top >= window.innerHeight) { hideTimeline(); return; }
    if (isVideoObscured(v, r)) { hideTimeline(); return; }

    const ui = ensureTimeline();
    const dockW = Math.max(200, Math.min(r.width, 560));
    const dockLeft = Math.max(8, Math.min(window.innerWidth - dockW - 8, r.left + (r.width - dockW) / 2));
    const dockBottom = Math.max(8, Math.min(window.innerHeight - 6, r.bottom));

    ui.dock.style.left = `${Math.round(dockLeft)}px`;
    ui.dock.style.top = `${Math.round(dockBottom - 76)}px`;
    ui.dock.style.width = `${Math.round(dockW)}px`;
    ui.dock.style.height = "76px";
    ui.dock.classList.add("vis");

    if (!scrubbing) {
      const frac = Math.max(0, Math.min(1, v.currentTime / dur));
      ui.range.value = String(Math.round(frac * 1000));
      flowSyncSlider(ui.range, () => fmt(v.currentTime));
      ui.hairFill.style.width = `${frac * 100}%`;
      ui.curEl.textContent = fmt(v.currentTime);
    }
    ui.durEl.textContent = ` / ${fmt(dur)}`;

    try {
      let bufEnd = 0;
      for (let i = 0; i < v.buffered.length; i++) {
        if (v.buffered.start(i) <= v.currentTime + 0.5) bufEnd = Math.max(bufEnd, v.buffered.end(i));
      }
      ui.bufFill.style.width = `${Math.min(100, (bufEnd / dur) * 100)}%`;
    } catch {}

    const wantedPlayIcon = v.paused ? "play" : "pause";
    if (ui.playBtn.dataset.icon !== wantedPlayIcon) {
      ui.playBtn.dataset.icon = wantedPlayIcon;
      ui.playBtn.replaceChildren(mkIcon(wantedPlayIcon));
    }

    ui.spdBtn.classList.toggle("hidden", igOpts.speed === false);
    const rate = Number(v.playbackRate) || 1;
    const rateLabel = `${Number.isInteger(rate) ? rate : rate.toString().replace(".", S && S.lang === "de" ? "," : ".")}×`;
    ui.spdBtn.textContent = rateLabel;
    ui.spdBtn.classList.toggle("on", rate !== 1);

    const boost = window.__flowVolume && window.__flowVolume.enabled() ? window.__flowVolume : null;
    const effVol = v.muted ? 0 : (boost && boost.get() > 100 ? boost.get() : Math.round(v.volume * 100));
    const wantedVolIcon = effVol === 0 ? "muted" : effVol > 100 ? "volHigh" : "vol";
    if (ui.volBtn.dataset.icon !== wantedVolIcon) {
      ui.volBtn.dataset.icon = wantedVolIcon;
      ui.volBtn.replaceChildren(mkIcon(wantedVolIcon));
    }
    const showPct = effVol > 100 || (savedVol !== null && effVol !== 100 && effVol > 0);
    ui.volPct.textContent = showPct ? `${effVol}%` : "";
    ui.volPct.classList.toggle("show", showPct);
    ui.volPct.classList.toggle("over", effVol > 100);

    // Only expand on hover over the lower zone of the video so captions stay clean while watching
    const zoneTop = Math.max(r.top, r.bottom - Math.min(130, r.height * 0.32));
    bottomHovered = lastPointer.x >= r.left && lastPointer.x <= r.right && lastPointer.y >= zoneTop && lastPointer.y <= r.bottom;
    updateExpandState();
  }

  function detachVideoListeners(v) {
    if (!v || !v.__windradTlBound) return;
    v.removeEventListener("timeupdate", syncTimelineNow);
    v.removeEventListener("play", syncTimelineNow);
    v.removeEventListener("pause", syncTimelineNow);
    v.removeEventListener("volumechange", syncTimelineNow);
    v.removeEventListener("loadedmetadata", syncTimelineNow);
    v.removeEventListener("ratechange", syncTimelineNow);
    v.__windradTlBound = false;
  }

  function setActiveVideo(next) {
    if (next === activeVideo) return;
    detachVideoListeners(activeVideo);
    activeVideo = next;
    if (activeVideo) {
      applySavedSound(activeVideo, false);
      applySpeed(activeVideo);
      if (!activeVideo.__windradTlBound) {
        activeVideo.addEventListener("timeupdate", syncTimelineNow);
        activeVideo.addEventListener("play", syncTimelineNow);
        activeVideo.addEventListener("pause", syncTimelineNow);
        activeVideo.addEventListener("volumechange", syncTimelineNow);
        activeVideo.addEventListener("loadedmetadata", syncTimelineNow);
        activeVideo.addEventListener("ratechange", syncTimelineNow);
        activeVideo.__windradTlBound = true;
      }
    }
  }

  function trackTick() {
    trackRaf = 0;
    if (!IS_IG || !igOn || document.hidden) { hideTimeline(); return; }
    const v = findActiveVideo(lastPointer.x >= 0 ? lastPointer.x : undefined, lastPointer.y >= 0 ? lastPointer.y : undefined);
    setActiveVideo(v);
    syncTimelineNow();
  }
  function scheduleTrack() {
    if (!IS_IG || trackRaf) return;
    trackRaf = requestAnimationFrame(trackTick);
  }

  if (IS_IG) {
    window.addEventListener("scroll", scheduleTrack, { capture: true, passive: true });
    window.addEventListener("resize", scheduleTrack, { passive: true });
    window.addEventListener("pointermove", (e) => {
      lastPointer.x = e.clientX;
      lastPointer.y = e.clientY;
      scheduleTrack();
    }, { passive: true });
    document.addEventListener("click", () => {
      scheduleTrack();
      setTimeout(scheduleTrack, 70);
      setTimeout(scheduleTrack, 220);
    }, true);
    setInterval(() => { if (!document.hidden && igOn) scheduleTrack(); }, 350);

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { scheduleTrack(); setTimeout(scheduleTrack, 80); return; }
      if (!igOn || igOpts.seekKeys === false) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
      const ae = document.activeElement;
      if (ae && ae.closest && ae.closest("input, textarea, select, [contenteditable='true'], [role='textbox']")) return;
      const v = activeVideo || findActiveVideo();
      if (!v || !Number.isFinite(v.duration) || v.duration <= 1) return;
      if (v.paused && !bottomHovered && !barHovered) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const delta = e.key === "ArrowRight" ? 5 : -5;
      v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + delta));
      setActiveVideo(v);
      syncTimelineNow();
      flashTimeline();
    }, true);
  }

  /* ======================================================================
     Load settings & permanent per-site Reels volume
     ====================================================================== */
  async function load() {
    if (!flowContextAlive()) return;
    S = await flowLoad();
    if (!flowContextAlive()) return;
    const { volumeOpts = {}, reelsVol = {} } = await flowStorageGet(["volumeOpts", "reelsVol"]);
    igOn = S.modules.instagram !== false;
    igOpts = { showBar: "hover", speed: true, seekKeys: true, ...(S.instagram || {}) };
    volOpts = { ...FLOW_VOL_DEFAULTS, ...volumeOpts };

    if (typeof reelsVol[SITE_KEY] === "number" && !Number.isNaN(reelsVol[SITE_KEY])) {
      savedVol = Math.max(0, Math.min(volOpts.max || 600, Math.round(reelsVol[SITE_KEY])));
      if (savedVol > 0) lastNonZeroVol = savedVol;
      const v = activeVideo || findActiveVideo();
      if (v) applySavedSound(v, false);
    }

    if (typeof flowResetVolumeHud === "function") flowResetVolumeHud();
    if (tlUi) {
      tlUi.style.textContent = timelineCss(flowThemeTokens(S));
      if (!igOn) hideTimeline();
      else syncTimelineNow();
    } else if (IS_IG && igOn) {
      scheduleTrack();
    }
  }

  load();
  window.addEventListener("pageshow", () => { load(); });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      const v = activeVideo || findActiveVideo();
      if (v) applySavedSound(v, false);
      if (IS_IG && igOn) scheduleTrack();
    }
  });
  browser.runtime.onMessage.addListener((m) => {
    if (m && m.type === "flow-reapply") load();
  });
  browser.storage.onChanged.addListener((c) => {
    if (c.modules || c.instagram || c.volumeOpts || c.theme || c.customThemes || c.color1 || c.color2 || c.lang) {
      load();
      return;
    }
    if (c.reelsVol && c.reelsVol.newValue && typeof c.reelsVol.newValue[SITE_KEY] === "number") {
      const next = Math.max(0, Math.min(volOpts.max || 600, Math.round(c.reelsVol.newValue[SITE_KEY])));
      if (next !== savedVol) {
        savedVol = next;
        if (savedVol > 0) lastNonZeroVol = savedVol;
        const v = activeVideo || findActiveVideo();
        if (v) applySavedSound(v, false);
        if (IS_IG) syncTimelineNow();
      }
    }
  });
})();
