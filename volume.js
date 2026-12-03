/* =====================================================================
   Windrad Flow – volume control per tab (0 – 600 %, hybrid mode)
   - Fast DOM Web Audio path (GainNode + optional soft limiter) for
     same-origin/CORS media and YouTube / YouTube Music mouse-wheel control
   - Seamless handoff to Chromium's tabCapture Offscreen Booster whenever
     DRM, cross-origin, iframe or Web-Audio sites block direct routing,
     preventing double amplification at all times.
   ===================================================================== */
(() => {
  "use strict";
  if (window.top !== window || window.__windradFlowVolume) return;
  window.__windradFlowVolume = true;

  const host = location.hostname.replace(/^www\./, "");
  let pct = 100, on = false, remember = true, limiterOn = true, maxPct = 600;
  let ctx = null, limiterNode = null, pending = false;
  let tabCaptured = false;          // true while Chromium offscreen tabCapture owns this tab's gain
  const gains = new WeakMap();
  const routedSet = new Set();      // WeakRef list not needed; media elements cleared on unload

  function getMedia() {
    const els = [...document.querySelectorAll("video, audio")];
    if (window.__windradPipVideo && !els.includes(window.__windradPipVideo)) els.unshift(window.__windradPipVideo);
    return els;
  }

  // Can this video/audio be routed through page Web Audio without going silent?
  function canRoute(m) {
    if (m.mediaKeys) return false;                                  // DRM (EME)
    const src = m.currentSrc || m.src || "";
    if (!src || /^(blob|data):/.test(src)) return true;
    try { return new URL(src, location.href).origin === location.origin || m.crossOrigin !== null; } catch { return false; }
  }

  function ensureContext() {
    if (ctx) return ctx;
    ctx = new AudioContext();
    limiterNode = ctx.createDynamicsCompressor();
    limiterNode.threshold.setValueAtTime(-1.5, ctx.currentTime);
    limiterNode.knee.setValueAtTime(6, ctx.currentTime);
    limiterNode.ratio.setValueAtTime(16, ctx.currentTime);
    limiterNode.attack.setValueAtTime(0.003, ctx.currentTime);
    limiterNode.release.setValueAtTime(0.12, ctx.currentTime);
    limiterNode.connect(ctx.destination);
    return ctx;
  }

  function wireGain(g) {
    try { g.disconnect(); } catch {}
    if (limiterOn && limiterNode) g.connect(limiterNode);
    else g.connect(ctx.destination);
  }

  function route(m) {
    if (gains.has(m)) return gains.get(m);
    if (!canRoute(m)) return null;
    // Wait for page user activation before creating page AudioContext
    if (!navigator.userActivation || !navigator.userActivation.hasBeenActive) { waitForActivation(); return null; }
    try {
      ensureContext();
      const g = ctx.createGain();
      ctx.createMediaElementSource(m).connect(g);
      wireGain(g);
      gains.set(m, g);
      routedSet.add(m);
      return g;
    } catch { return null; }
  }

  function waitForActivation() {
    if (pending) return;
    pending = true;
    const go = () => { pending = false; if (!tabCaptured) applyAll(); };
    window.addEventListener("pointerdown", go, { once: true, capture: true });
    window.addEventListener("keydown", go, { once: true, capture: true });
  }

  function applyTo(m) {
    if (!on) return false;
    if (tabCaptured) {
      // Offscreen tabCapture owns volume: keep DOM gain strictly neutral (1.0)
      if (gains.has(m) && ctx) gains.get(m).gain.setTargetAtTime(1, ctx.currentTime, 0.02);
      return true;
    }
    if (pct === 100 && !gains.has(m)) return true;
    const g = route(m);
    if (g) {
      g.gain.setTargetAtTime(pct / 100, ctx.currentTime, 0.025);
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return true;
    }
    if (pct <= 100) { m.volume = pct / 100; return true; }
    return false;
  }

  function applyAll() {
    const els = getMedia();
    let anyRouted = false;
    for (const m of els) if (applyTo(m)) anyRouted = true;
    return { count: els.length, routed: els.length > 0 && anyRouted };
  }

  function rewireAll() {
    if (!ctx) return;
    for (const m of routedSet) {
      const g = gains.get(m);
      if (g) wireGain(g);
    }
  }

  function neutraliseDom() {
    if (ctx) {
      for (const m of routedSet) {
        const g = gains.get(m);
        if (g) g.gain.setTargetAtTime(1, ctx.currentTime, 0.02);
      }
    }
  }

  document.addEventListener("play", (e) => {
    if (e.target instanceof HTMLMediaElement && !tabCaptured) applyTo(e.target);
  }, true);

  async function saveHostVolume(v) {
    if (!remember || !flowContextAlive()) return;
    try {
      const { volumes = {} } = await browser.storage.local.get("volumes");
      if (v === 100) delete volumes[host]; else volumes[host] = v;
      await browser.storage.local.set({ volumes });
    } catch {}
  }

  async function setPct(v, store = true) {
    pct = Math.max(0, Math.min(maxPct, Math.round(v)));
    if (tabCaptured) {
      // Forward to offscreen tabCapture smoothly (e.g. from YouTube right-click + wheel)
      await browser.runtime.sendMessage({ type: "flow-vol-set", pct, fromPage: true }).catch(() => {});
      if (store) await saveHostVolume(pct);
      return state();
    }
    const res = applyAll();
    browser.runtime.sendMessage({ type: "flow-vol-badge", pct }).catch(() => {});
    if (store) await saveHostVolume(pct);
    return { ...state(), routed: res.routed };
  }

  const state = () => {
    const els = getMedia();
    const limited = els.some((m) => !canRoute(m));
    const userActive = !!(navigator.userActivation && navigator.userActivation.hasBeenActive);
    const hasRouted = els.some((m) => gains.has(m));
    const canDomRoute = els.length > 0 && !limited && (hasRouted || userActive);
    return {
      pct,
      max: maxPct,
      media: els.length > 0,
      limited,
      canDomRoute,
      activeDom: hasRouted,
      tabCaptured,
      limiter: limiterOn,
    };
  };

  async function load() {
    if (!flowContextAlive()) return;
    const { modules = {}, volumes = {}, volumeOpts = {} } =
      await flowStorageGet(["modules", "volumes", "volumeOpts"]);
    on = !!modules.volume;
    remember = volumeOpts.remember !== false;
    const nextLimiter = volumeOpts.limiter !== false;
    maxPct = [200, 400, 600].includes(+volumeOpts.max) ? +volumeOpts.max : 600;
    if (nextLimiter !== limiterOn) { limiterOn = nextLimiter; rewireAll(); }
    if (!on) { pct = 100; neutraliseDom(); return; }
    if (!tabCaptured && remember && volumes[host] !== undefined) {
      pct = Math.max(0, Math.min(maxPct, Math.round(volumes[host])));
      applyAll();
      if (pct !== 100) browser.runtime.sendMessage({ type: "flow-vol-badge", pct }).catch(() => {});
    }
  }
  load();
  browser.storage.onChanged.addListener((c) => { if (c.modules || c.volumeOpts) load(); });

  browser.runtime.onMessage.addListener((m) => {
    if (!m || typeof m.type !== "string" || !m.type.startsWith("flow-volume-")) return;
    if (m.type === "flow-volume-get") return Promise.resolve(on ? state() : null);
    if (!on) return;
    if (m.type === "flow-volume-set") return setPct(m.pct, m.store !== false);
    if (m.type === "flow-volume-bypass") {
      tabCaptured = !!m.active;
      if (tabCaptured) {
        if (typeof m.pct === "number") pct = m.pct;
        neutraliseDom();
      } else {
        pct = typeof m.pct === "number" ? m.pct : 100;
        applyAll();
      }
      return Promise.resolve({ ok: true });
    }
  });

  // For the YouTube & YouTube Music module (right-click + wheel above 100 %)
  window.__flowVolume = {
    get: () => pct,
    max: () => maxPct,
    set: (v, store = true) => setPct(v, store),
    enabled: () => on,
    captured: () => tabCaptured,
  };
})();
