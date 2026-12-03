/* =====================================================================
   Windrad Flow – Boosts (Arc-style site customizations)
   Runs early on every page and applies the saved boost of that site:
   hidden elements, font, size, colors and your own CSS. The panel to
   change it opens from the command bar / menu ("Boost this site").
   ===================================================================== */
(() => {
  "use strict";
  if (window.top !== window || window.__windradFlowBoosts) return;
  window.__windradFlowBoosts = true;

  const host = location.hostname.replace(/^www\./, "");
  const FONTS = {
    original: "",
    system: '"Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif',
    serif: 'Georgia, "Times New Roman", serif',
    mono: '"Cascadia Code", Consolas, ui-monospace, monospace',
    rounded: '"Nunito", "Segoe UI", "Arial Rounded MT Bold", system-ui, sans-serif',
  };
  // dark: "auto" = follow "Dark mode on all websites", "on" / "off" = this site only
  const EMPTY = { enabled: true, zap: [], font: "original", zoom: 100, hue: 0, sat: 100, dark: "auto", css: "" };
  let boost = { ...EMPTY }, modulesOn = false, styleEl = null;
  let darkAll = false;          // global switch from the settings
  let darkOpts = { ...FLOW_DARK_DEFAULTS }, accent = "#ff7a95";
  let nativeDark = null;        // is the page dark by itself? null = not known yet

  /* --- is the page already dark? ------------------------------------------
     Looks at the real background of <body> / <html> (our filter doesn't
     change these values). The answer is remembered per site, so the next
     visit is dark right away without a white flash. */
  function luminance(rgb) {
    const m = (rgb || "").match(/\d+(\.\d+)?/g);
    if (!m || m.length < 3 || (m.length > 3 && +m[3] === 0)) return null;      // transparent
    const [r, g, b] = m.slice(0, 3).map((v) => { v = +v / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  // first real (non-transparent) background found going up from an element
  function bgLum(node) {
    for (let n = node; n && n.nodeType === 1; n = n.parentElement) {
      if (n.tagName.startsWith("WINDRAD-")) return null;
      const cs = getComputedStyle(n);
      if (cs.backgroundImage !== "none" && /url\(/.test(cs.backgroundImage)) continue;   // pictures say nothing
      const l = luminance(cs.backgroundColor);
      if (l !== null) return l;
    }
    return null;
  }
  function detectDark() {
    if (document.documentElement.dataset.windradDark) return true;   // e.g. YouTube with Flow colors
    if (!document.body) return null;
    // our own white canvas rule must not fool the check
    if (styleEl && styleEl.sheet) styleEl.sheet.disabled = true;
    try {
      // 1) the page says it is dark only
      const meta = document.querySelector('meta[name="color-scheme"]');
      const scheme = ((meta && meta.content) || getComputedStyle(document.documentElement).colorScheme || "").trim();
      if (/^(only\s+)?dark$/.test(scheme)) return true;
      // 2) look at what is really behind several points of the visible page
      let dark = 0, light = 0;
      const W = innerWidth, H = innerHeight;
      for (const [x, y] of [[.5, .5], [.25, .3], [.75, .3], [.25, .75], [.75, .75], [.5, .12], [.08, .5], [.92, .5]]) {
        const el = document.elementFromPoint(W * x, H * y);
        const l = el ? bgLum(el) : null;
        if (l === null) continue;
        if (l < 0.18) dark++; else if (l > 0.35) light++;
      }
      if (dark + light >= 3) return dark > light;
      // 3) the main backgrounds
      for (const node of [document.body, document.documentElement]) {
        const l = luminance(getComputedStyle(node).backgroundColor);
        if (l !== null) return l < 0.25;
      }
      // 4) nothing painted: light text on the default canvas means a dark design
      const txt = luminance(getComputedStyle(document.body).color);
      if (txt !== null && txt > 0.5) return true;
      return /dark/.test(scheme) && matchMedia("(prefers-color-scheme: dark)").matches;
    } finally {
      if (styleEl && styleEl.sheet) styleEl.sheet.disabled = false;
    }
  }
  async function checkDark() {
    if (!flowContextAlive()) return;
    const d = detectDark();
    if (d === null || d === nativeDark) return;
    nativeDark = d;
    apply();
    try {
      const { darkCache = {} } = await browser.storage.local.get("darkCache");
      if (darkCache[host] !== d) { darkCache[host] = d; await browser.storage.local.set({ darkCache }); }
    } catch {}
  }
  let recheckTimer = null;
  const recheck = () => { clearTimeout(recheckTimer); recheckTimer = setTimeout(checkDark, 250); };
  function watchTheme() {
    const opts = { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-color-mode", "data-windrad-dark", "dark", "theme"] };
    const mo = new MutationObserver(recheck);
    mo.observe(document.documentElement, opts);
    if (document.body) mo.observe(document.body, opts);
    matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", recheck);
  }
  function wantDark(b) {
    if (b.dark === "on" || b.dark === true) return true;
    if (b.dark === "off") return false;
    return darkAll && nativeDark === false;      // unknown -> wait for the check (no wrong flash)
  }

  /* --- turn a boost into CSS ------------------------------------------- */
  function buildCss(b) {
    const out = [];
    if (b.zap.length) out.push(`${b.zap.join(",\n")} { display: none !important; }`);
    if (FONTS[b.font]) out.push(`body, body :where(p, li, a, span, div, h1, h2, h3, h4, h5, h6, td, th, input, textarea, button, label, blockquote) { font-family: ${FONTS[b.font]} !important; }`);
    if (b.zoom && b.zoom !== 100) out.push(`html { zoom: ${b.zoom / 100} !important; }`);
    const f = [];
    const dark = wantDark(b);
    const D = flowDarkFilters(darkOpts);
    if (dark) f.push(D.page);
    if (b.hue) f.push(`hue-rotate(${b.hue}deg)`);
    if (b.sat !== 100) f.push(`saturate(${b.sat / 100})`);
    if (f.length) out.push(`html { filter: ${f.join(" ")} !important; }`);
    // dark mode: pictures and videos get the exact inverse -> they look normal
    if (dark) out.push(`img, picture, video, canvas, svg image, iframe, embed, object, [style*="background-image"]:not(html):not(body) { filter: ${D.media} !important; }
      html { background: #fff !important; }`);
    // text color: computed through the inverse of the filter so it shows exactly as chosen
    const want = flowDarkTextColor(darkOpts, accent);
    const TEXT = "body, body :where(p, span, li, td, th, dt, dd, h1, h2, h3, h4, h5, h6, blockquote, label, figcaption, article, section, main, div, strong, em, b, i, small)";
    if (want && dark) out.push(`${TEXT} { color: ${flowDarkSourceColor(darkOpts, want)} !important; }`);
    else if (want && !dark && darkOpts.textOnDark && nativeDark === true && darkAll && b.dark !== "off") out.push(`${TEXT} { color: ${want} !important; }`);
    if (f.length) out.push(`html { transition: filter 300ms ease; }`);
    if (b.css) out.push(b.css);
    return out.join("\n");
  }
  function apply() {
    const css = modulesOn && boost.enabled !== false ? buildCss(boost) : "";
    if (!styleEl) { styleEl = document.createElement("style"); styleEl.id = "windrad-flow-boost"; }
    styleEl.textContent = css;
    const parent = document.head || document.documentElement;
    if (css && parent && (styleEl.parentNode !== parent || parent.lastElementChild !== styleEl)) parent.append(styleEl);
    if (!css) styleEl.remove();
  }
  async function load() {
    if (!flowContextAlive()) return;
    const { modules = {}, boosts = {}, boostGlobal = {}, darkCache = {}, color1 } =
      await flowStorageGet(["modules", "boosts", "boostGlobal", "darkCache", "color1"]);
    modulesOn = !!modules.boosts;
    darkAll = !!boostGlobal.darkAll;
    darkOpts = { ...FLOW_DARK_DEFAULTS, ...(boostGlobal.dark || {}) };
    if (/^#[0-9a-f]{3,6}$/i.test(color1 || "")) accent = color1;
    boost = { ...EMPTY, ...(boosts[host] || {}) };
    if (boost.dark === true) boost.dark = "on";            // older versions stored true / false
    if (boost.dark === false) boost.dark = "auto";
    if (nativeDark === null && host in darkCache) nativeDark = darkCache[host];
    apply();
  }
  async function save() {
    const { boosts = {} } = await browser.storage.local.get("boosts");
    const isEmpty = !boost.zap.length && boost.font === "original" && boost.zoom === 100 && !boost.hue
                    && boost.sat === 100 && boost.dark === "auto" && !boost.css.trim();
    if (isEmpty) delete boosts[host]; else boosts[host] = { ...boost, updated: Date.now() };
    await browser.storage.local.set({ boosts });
  }
  load();
  browser.storage.onChanged.addListener((c) => {
    if (c.boosts || c.modules || c.boostGlobal || c.color1) load().then(() => panel && syncPanel());
    if ((c.theme || c.customThemes || c.color1 || c.color2) && panel && panel.style) {
      flowLoad().then((st) => { if (panel && panel.style) panel.style.textContent = boostPanelCss(flowThemeTokens(st)); });
    }
  });
  // pages that replace <head> later: put the style back, and check for a dark page
  document.addEventListener("DOMContentLoaded", () => { apply(); checkDark(); watchTheme(); });
  window.addEventListener("load", () => { apply(); setTimeout(checkDark, 300); setTimeout(checkDark, 1500); });
  window.addEventListener("pageshow", () => { load().then(checkDark); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") apply(); });

  /* =====================================================================
     The panel
     ===================================================================== */
  const TXT = {
    en: { title: "Boost", on: "Boost on", zap: "Hide elements", zapActive: "Click elements to hide · Esc to finish",
          hidden: "Hidden", none: "Nothing hidden yet.", showAll: "Show all again", font: "Font", size: "Size", colors: "Colors",
          hue: "Hue", sat: "Saturation", dark: "Dark mode", dAuto: "Auto", dOn: "On", dOff: "Off", css: "Own CSS", reset: "Reset this site", close: "Close",
          f: { original: "Original", system: "System", serif: "Serif", mono: "Mono", rounded: "Rounded" } },
    de: { title: "Boost", on: "Boost an", zap: "Elemente ausblenden", zapActive: "Elemente anklicken zum Ausblenden · Esc beendet",
          hidden: "Ausgeblendet", none: "Noch nichts ausgeblendet.", showAll: "Alle wieder zeigen", font: "Schrift", size: "Größe", colors: "Farben",
          hue: "Farbton", sat: "Sättigung", dark: "Dunkelmodus", dAuto: "Auto", dOn: "An", dOff: "Aus", css: "Eigenes CSS", reset: "Seite zurücksetzen", close: "Schließen",
          f: { original: "Original", system: "System", serif: "Serif", mono: "Mono", rounded: "Rund" } },
  };
  let panel = null, L = TXT.en, picking = null;
  const el = (tag, cls, ...kids) => { const n = document.createElement(tag); if (cls) n.className = cls; n.append(...kids.filter((k) => k !== null && k !== undefined)); return n; };

  function boostPanelCss(T) {
    return `
      :host { all: initial; }
      .p {
        position: fixed; top: 14px; right: 14px; bottom: 14px; z-index: 2147483645; width: 312px;
        display: flex; flex-direction: column; border-radius: 18px; overflow: hidden;
        font: 13px/1.45 "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif; color: ${T.text};
        background:
          radial-gradient(ellipse 80% 50% at 96% 0%, color-mix(in oklab, ${T.accent} 14%, transparent), transparent 70%),
          ${T.glassSolid};
        backdrop-filter: blur(24px) saturate(1.4);
        border: 1px solid ${T.borderAccent};
        box-shadow: ${T.shine}, ${T.shadow}, 0 0 34px ${T.glow};
        animation: in 280ms cubic-bezier(.16, 1, .3, 1) both;
      }
      .p.out { animation: out 200ms ease-in both; }
      .p.picking { opacity: 0.32; pointer-events: none; transition: opacity 180ms ease; }
      .head {
        display: flex; align-items: center; gap: 8px;
        padding: 13px 12px 11px 16px; border-bottom: 1px solid ${T.line};
      }
      .head b { font-size: 15px; font-weight: 700; }
      .head span { flex: 1; color: ${T.muted}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .body { flex: 1; overflow-y: auto; padding: 6px 15px 16px; scrollbar-color: ${T.lineStrong} transparent; }
      h3 {
        margin: 16px 0 8px; font-size: 10.5px; font-weight: 700;
        letter-spacing: 0.07em; text-transform: uppercase; color: ${T.accent};
      }
      .btn {
        all: unset; font: inherit; color: ${T.text}; cursor: pointer;
        display: flex; align-items: center; justify-content: center; gap: 6px;
        height: 36px; padding: 0 12px; border-radius: 11px; font-weight: 500;
        background: color-mix(in oklab, ${T.accent} 18%, ${T.hover});
        border: 1px solid ${T.borderAccent};
        box-shadow: ${T.shine};
        transition: background-color 140ms ease, border-color 140ms ease, transform 100ms ease;
      }
      .btn:hover { background: color-mix(in oklab, ${T.accent} 28%, ${T.hover}); }
      .btn:active { transform: scale(0.98); }
      .btn:focus-visible { outline: 2px solid ${T.accent}; outline-offset: 2px; }
      .btn.ghost { background: ${T.hover}; border-color: ${T.line}; box-shadow: none; }
      .btn.ghost:hover { background: ${T.glassRaised}; border-color: ${T.lineStrong}; }
      .btn.wide { width: 100%; box-sizing: border-box; }
      .x {
        all: unset; font: inherit; color: ${T.muted}; cursor: pointer;
        width: 28px; height: 28px; border-radius: 9px; display: grid; place-items: center;
        transition: background-color 140ms ease, color 140ms ease;
      }
      .x:hover { background: ${T.hover}; color: ${T.text}; }
      .x:focus-visible { outline: 2px solid ${T.accent}; outline-offset: 1px; }
      .list { display: flex; flex-direction: column; gap: 5px; margin-top: 8px; }
      .z {
        display: flex; align-items: center; gap: 6px; padding: 6px 7px 6px 10px;
        border-radius: 9px; background: ${T.hover}; border: 1px solid ${T.line};
        font: 11px ui-monospace, Consolas, monospace;
      }
      .z span { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: ${T.muted}; }
      .z button {
        all: unset; font: inherit; cursor: pointer; width: 22px; height: 22px; border-radius: 7px;
        display: grid; place-items: center; color: ${T.muted};
      }
      .z button:hover { background: color-mix(in oklab, ${T.danger} 20%, transparent); color: ${T.danger}; }
      .muted { color: ${T.muted}; font-size: 12px; }
      .seg {
        display: grid; grid-template-columns: repeat(5, 1fr); gap: 3px; padding: 3px;
        border-radius: 11px; background: ${T.hover}; border: 1px solid ${T.line};
      }
      .seg button {
        all: unset; font: inherit; cursor: pointer; text-align: center; padding: 6px 0;
        border-radius: 8px; font-size: 11px; font-weight: 500; color: ${T.muted};
        transition: background-color 140ms ease, color 140ms ease;
      }
      .seg button.on {
        color: ${T.text};
        background: color-mix(in oklab, ${T.accent} 24%, ${T.glassSurface});
        box-shadow: ${T.shine};
      }
      .seg button:focus-visible { outline: 2px solid ${T.accent}; outline-offset: 1px; }
      .seg.seg3 { flex: 1; grid-template-columns: repeat(3, 1fr); }
      .row { display: flex; align-items: center; gap: 10px; margin: 6px 0; }
      .row label { width: 78px; font-size: 12.5px; color: ${T.muted}; }
      .row output { width: 44px; text-align: right; font-size: 12px; font-weight: 600; color: ${T.text}; font-variant-numeric: tabular-nums; }
      input[type=range] {
        --slider-track-size: 5px; --slider-thumb-size: 15px;
        --attr-min: 0; --attr-max: 100; --control-value: 50;
        --slider-progress: calc(progress(var(--control-value), var(--attr-min), var(--attr-max)) * 100%);
        flex: 1; appearance: none; block-size: 24px; margin: 0; border: 0; background: transparent; cursor: pointer;
      }
      @supports not (opacity: progress(1, 0, 100)) {
        input[type=range] {
          --slider-progress: calc((var(--control-value) - var(--attr-min)) / (var(--attr-max) - var(--attr-min)) * 100%);
        }
      }
      input[type=range]:focus-visible { outline: 2px solid ${T.accent}; outline-offset: 2px; border-radius: 8px; }
      input[type=range]::-webkit-slider-runnable-track {
        block-size: var(--slider-track-size); border-radius: 99px;
        background: linear-gradient(to right, ${T.accent} 0%, ${T.second} var(--slider-progress), ${T.track} var(--slider-progress));
      }
      input[type=range]::-webkit-slider-thumb {
        -webkit-appearance: none; appearance: none;
        inline-size: var(--slider-thumb-size); block-size: var(--slider-thumb-size);
        margin-block-start: calc((var(--slider-track-size) - var(--slider-thumb-size)) / 2);
        border: 2px solid ${T.accent}; border-radius: 50%; background: ${T.text};
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.32);
      }
      input[type=range]::-moz-range-track { block-size: var(--slider-track-size); border-radius: 99px; background: ${T.track}; }
      input[type=range]::-moz-range-progress { block-size: var(--slider-track-size); border-radius: 99px; background: linear-gradient(to right, ${T.accent}, ${T.second}); }
      input[type=range]::-moz-range-thumb { inline-size: var(--slider-thumb-size); block-size: var(--slider-thumb-size); border: 2px solid ${T.accent}; border-radius: 50%; background: ${T.text}; }
      .sw { display: flex; align-items: center; justify-content: space-between; margin: 10px 0 4px; cursor: pointer; font-weight: 500; }
      .sw input {
        appearance: none; width: 38px; height: 21px; border-radius: 99px;
        background: ${T.track}; border: 1px solid ${T.line}; position: relative; cursor: pointer; margin: 0;
        transition: background-color 150ms ease, border-color 150ms ease;
      }
      .sw input::after {
        content: ""; position: absolute; top: 2px; left: 2px; width: 15px; height: 15px; border-radius: 50%;
        background: ${T.text}; transition: transform 170ms cubic-bezier(.2, .9, .3, 1.15);
      }
      .sw input:checked { background: ${T.accent}; border-color: ${T.accent}; }
      .sw input:checked::after { transform: translateX(17px); background: ${T.accentFg}; }
      .sw input:focus-visible { outline: 2px solid ${T.accent}; outline-offset: 2px; }
      textarea {
        width: 100%; min-height: 112px; box-sizing: border-box; resize: vertical; padding: 9px 11px; border-radius: 11px;
        border: 1px solid ${T.lineStrong}; background: ${T.hover}; color: ${T.text};
        font: 12px ui-monospace, Consolas, monospace; outline: none;
      }
      textarea:focus { border-color: ${T.accent}; box-shadow: 0 0 0 2px color-mix(in oklab, ${T.accent} 22%, transparent); }
      .foot { padding: 11px 15px 15px; border-top: 1px solid ${T.line}; }
      .hl {
        position: fixed; z-index: 2147483644; pointer-events: none; border-radius: 8px; border: 2px solid ${T.accent};
        background: color-mix(in oklab, ${T.accent} 18%, transparent);
        box-shadow: 0 0 0 9999px ${T.scrim}, 0 0 20px ${T.accent};
        transition: all 85ms ease;
      }
      .hint {
        position: fixed; z-index: 2147483646; left: 50%; top: 18px; translate: -50% 0;
        padding: 10px 18px; border-radius: 99px;
        background: ${T.glassSolid}; backdrop-filter: blur(20px) saturate(1.4);
        border: 1px solid ${T.borderAccent}; box-shadow: ${T.shine}, ${T.shadow}, 0 0 24px ${T.glow};
        font: 600 13px "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif; color: ${T.text};
        animation: in 260ms cubic-bezier(.16, 1, .3, 1) both;
      }
      .hl.zapped { animation: zap 340ms ease-out both; }
      @keyframes zap { to { transform: scale(0.85); opacity: 0; } }
      @keyframes in { from { opacity: 0; transform: translateX(16px) scale(0.98); } }
      @keyframes out { to { opacity: 0; transform: translateX(16px) scale(0.98); } }
      @media (prefers-reduced-motion: reduce) { .p, .hint { animation: none !important; } }
      @media (forced-colors: active) { .p, .hint { border: 1px solid CanvasText; background: Canvas; color: CanvasText; } }`;
  }

  async function openPanel() {
    if (panel) { closePanel(); return; }
    const S = await flowLoad();
    L = TXT[S.lang] || TXT.en;
    await load();
    const h = document.createElement("windrad-flow-boost");
    const root = h.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = boostPanelCss(flowThemeTokens(S));

    const enabled = el("input"); enabled.type = "checkbox";
    const x = el("button", "x", "✕"); x.title = L.close;
    const zapBtn = el("button", "btn wide", "⚡ ", L.zap);
    const list = el("div", "list");
    const showAll = el("button", "btn ghost wide", L.showAll);
    const seg = el("div", "seg");
    const fontBtns = Object.keys(FONTS).map((k) => { const b = el("button", "", L.f[k]); b.addEventListener("click", () => { boost.font = k; change(); }); seg.append(b); return [k, b]; });
    const range = (min, max, step) => { const r = el("input"); r.type = "range"; r.min = min; r.max = max; r.step = step; return r; };
    const zoom = range(70, 160, 5), hue = range(0, 360, 5), sat = range(0, 200, 5);
    const zoomOut = el("output"), hueOut = el("output"), satOut = el("output");
    const dark = el("div", "seg seg3");
    const darkBtns = [["auto", L.dAuto], ["on", L.dOn], ["off", L.dOff]].map(([v, t]) => {
      const b = el("button", "", t); b.addEventListener("click", () => { boost.dark = v; change(); }); dark.append(b); return [v, b];
    });
    const cssBox = el("textarea"); cssBox.spellcheck = false; cssBox.placeholder = "/* e.g. */\nbody { line-height: 1.7; }";
    const reset = el("button", "btn ghost wide", L.reset);

    const body = el("div", "body",
      el("label", "sw", el("span", "", L.on), enabled),
      el("h3", "", L.zap), zapBtn, list, showAll,
      el("h3", "", L.font), seg,
      el("h3", "", L.size), el("div", "row", el("label", "", L.size), zoom, zoomOut),
      el("h3", "", L.colors),
      el("div", "row", el("label", "", L.dark), dark),
      el("div", "row", el("label", "", L.hue), hue, hueOut),
      el("div", "row", el("label", "", L.sat), sat, satOut),
      el("h3", "", L.css), cssBox);
    const p = el("div", "p", el("div", "head", el("b", "", "⚡ ", L.title), el("span", "", host), x), body, el("div", "foot", reset));
    root.append(style, p);
    document.documentElement.append(h);

    let saveT;
    const change = () => { apply(); syncPanel(); clearTimeout(saveT); saveT = setTimeout(save, 250); };
    enabled.addEventListener("change", () => { boost.enabled = enabled.checked; change(); });
    zoom.addEventListener("input", () => { boost.zoom = +zoom.value; change(); });
    hue.addEventListener("input", () => { boost.hue = +hue.value; change(); });
    sat.addEventListener("input", () => { boost.sat = +sat.value; change(); });
    cssBox.addEventListener("input", () => { boost.css = cssBox.value; change(); });
    showAll.addEventListener("click", () => { boost.zap = []; change(); });
    reset.addEventListener("click", () => { boost = { ...EMPTY }; change(); });
    zapBtn.addEventListener("click", () => startPicking(root, p));
    x.addEventListener("click", closePanel);
    root.addEventListener("keydown", (e) => { if (e.key === "Escape" && !picking) closePanel(); });

    panel = { h, p, root, style, enabled, list, fontBtns, zoom, hue, sat, zoomOut, hueOut, satOut, darkBtns, cssBox, showAll };
    syncPanel();
  }

  function syncPanel() {
    if (!panel) return;
    const P = panel;
    P.enabled.checked = boost.enabled !== false;
    P.list.replaceChildren(...(boost.zap.length ? boost.zap.map((sel, i) => {
      const del = el("button", "", "✕");
      del.addEventListener("click", () => { boost.zap.splice(i, 1); apply(); syncPanel(); save(); });
      const row = el("div", "z", el("span", "", sel), del); row.title = sel;
      return row;
    }) : [el("div", "muted", L.none)]));
    P.showAll.style.display = boost.zap.length ? "" : "none";
    for (const [k, b] of P.fontBtns) b.className = boost.font === k ? "on" : "";
    P.zoom.value = boost.zoom; P.zoomOut.textContent = `${boost.zoom}%`; flowSyncSlider(P.zoom, (v) => `${v}%`);
    P.hue.value = boost.hue; P.hueOut.textContent = `${boost.hue}°`; flowSyncSlider(P.hue, (v) => `${v}°`);
    P.sat.value = boost.sat; P.satOut.textContent = `${boost.sat}%`; flowSyncSlider(P.sat, (v) => `${v}%`);
    for (const [v, b] of P.darkBtns) b.className = boost.dark === v ? "on" : "";
    if (P.root.activeElement !== P.cssBox) P.cssBox.value = boost.css;
  }

  function closePanel() {
    if (!panel) return;
    stopPicking();
    const { h, p } = panel;
    panel = null;
    p.classList.add("out");
    setTimeout(() => h.remove(), 220);
  }

  /* --- zap: click elements to hide them ---------------------------------- */
  const goodClass = (c) => /^[a-z][a-z0-9_-]{1,32}$/i.test(c) && !/\d{4,}|^(is|has)-|active|hover|focus|selected|open/i.test(c);
  function selectorFor(node) {
    if (node.id && /^[a-z][\w-]{1,40}$/i.test(node.id) && !/\d{4,}/.test(node.id)) return `#${CSS.escape(node.id)}`;
    const parts = [];
    let n = node;
    while (n && n.nodeType === 1 && n !== document.body && n !== document.documentElement && parts.length < 4) {
      let part = n.tagName.toLowerCase();
      const cls = [...n.classList].filter(goodClass).slice(0, 2);
      if (cls.length) part += cls.map((c) => `.${CSS.escape(c)}`).join("");
      else if (n.parentElement) {
        const same = [...n.parentElement.children].filter((c) => c.tagName === n.tagName);
        if (same.length > 1) part += `:nth-of-type(${same.indexOf(n) + 1})`;
      }
      parts.unshift(part);
      const sel = parts.join(" > ");
      try { if (document.querySelectorAll(sel).length <= 3) return sel; } catch {}
      if (n.parentElement && n.parentElement.id && /^[a-z][\w-]{1,40}$/i.test(n.parentElement.id)) return `#${CSS.escape(n.parentElement.id)} > ${sel}`;
      n = n.parentElement;
    }
    return parts.join(" > ");
  }
  function startPicking(root, p) {
    if (picking) return;
    const hl = el("div", "hl"), hint = el("div", "hint", L.zapActive);
    root.append(hl, hint);
    p.classList.add("picking");
    let target = null;
    const move = (e) => {
      const t = document.elementFromPoint(e.clientX, e.clientY);
      if (!t || t === panel?.h || t === document.documentElement || t === document.body) { hl.style.opacity = 0; target = null; return; }
      target = t;
      const r = t.getBoundingClientRect();
      Object.assign(hl.style, { opacity: 1, left: `${r.left - 2}px`, top: `${r.top - 2}px`, width: `${r.width + 4}px`, height: `${r.height + 4}px` });
    };
    const click = (e) => {
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      if (!target) return;
      const sel = selectorFor(target);
      if (sel && !boost.zap.includes(sel)) boost.zap.push(sel);
      hl.classList.add("zapped");
      setTimeout(() => hl.classList.remove("zapped"), 360);
      apply(); syncPanel(); save();
    };
    const key = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); stopPicking(); } };
    const block = (e) => { e.preventDefault(); e.stopPropagation(); };
    window.addEventListener("mousemove", move, true);
    window.addEventListener("click", click, true);
    window.addEventListener("mousedown", block, true);
    window.addEventListener("mouseup", block, true);
    window.addEventListener("keydown", key, true);
    window.addEventListener("contextmenu", (e) => { block(e); stopPicking(); }, { capture: true, once: true });
    picking = { hl, hint, p, off: () => {
      window.removeEventListener("mousemove", move, true);
      window.removeEventListener("click", click, true);
      window.removeEventListener("mousedown", block, true);
      window.removeEventListener("mouseup", block, true);
      window.removeEventListener("keydown", key, true);
    } };
  }
  function stopPicking() {
    if (!picking) return;
    picking.off(); picking.hl.remove(); picking.hint.remove(); picking.p.classList.remove("picking");
    picking = null;
  }

  browser.runtime.onMessage.addListener((m) => {
    if (m && m.type === "flow-reapply") {
      load().then(checkDark);
      if (!/(^|\.)youtube\.com$/i.test(location.hostname)) return true;
      return;
    }
    if (m && m.type === "flow-boost-open") openPanel();
    if (m && m.type === "flow-dark-get") return Promise.resolve({ on: modulesOn && boost.enabled !== false && wantDark(boost) });
    if (m && m.type === "flow-dark-toggle") {                 // quick switch for this site
      boost.dark = wantDark(boost) ? "off" : "on";
      apply(); syncPanel(); save();
    }
  });
})();
