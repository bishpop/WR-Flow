/* =====================================================================
   Windrad Flow – mini player (drawn on the page you're looking at)
   Two looks: "minimal" (title, artist, line, times, |< ▶ >|) and
   "standard" (with cover and more buttons). Drag it anywhere – the spot
   is remembered. Colors: Flow colors, a palette or adaptive (cover).
   ===================================================================== */
(() => {
  "use strict";
  if (window.top !== window || window.__windradFlowPlayer) return;
  window.__windradFlowPlayer = true;

  const TXT = {
    en: { video: "Watch the video here", backToTab: "Continue in the YouTube tab", closeVideo: "Close the video window", play: "Play", pause: "Pause", back: "Back 10 s", fwd: "Forward 10 s", prev: "Previous", next: "Next",
          mute: "Mute / unmute", go: "Go to the tab", close: "Hide player" },
    de: { video: "Video hier ansehen", backToTab: "Im YouTube-Tab weiterschauen", closeVideo: "Video-Fenster schließen", play: "Abspielen", pause: "Pause", back: "10 s zurück", fwd: "10 s vor", prev: "Vorheriger", next: "Nächster",
          mute: "Stumm / laut", go: "Zum Tab", close: "Player ausblenden" },
  };
  const P = {
    play: "M8 5.14v13.72a.75.75 0 0 0 1.14.64l11-6.86a.75.75 0 0 0 0-1.28l-11-6.86A.75.75 0 0 0 8 5.14",
    pause: "M7 5.5A1.5 1.5 0 0 1 8.5 4h1A1.5 1.5 0 0 1 11 5.5v13A1.5 1.5 0 0 1 9.5 20h-1A1.5 1.5 0 0 1 7 18.5zm6 0A1.5 1.5 0 0 1 14.5 4h1A1.5 1.5 0 0 1 17 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-1a1.5 1.5 0 0 1-1.5-1.5z",
    prev: "M6 6h2v12H6zm3.5 6 8.5 6V6z",
    next: "M16 6h2v12h-2zM6 18l8.5-6L6 6z",
    back: "M12.5 8c-2.7 0-5.1 1-7 2.6L2 7v9h9l-3.6-3.6c1.4-1.2 3.2-1.9 5.1-1.9 3.5 0 6.5 2.3 7.6 5.5l2.4-.8C21.1 11 17.2 8 12.5 8",
    fwd: "M11.5 8c2.7 0 5.1 1 7 2.6L22 7v9h-9l3.6-3.6c-1.4-1.2-3.2-1.9-5.1-1.9-3.5 0-6.5 2.3-7.6 5.5L1.5 15.2C2.9 11 6.8 8 11.5 8",
    vol: "M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4",
    muted: "M3 9v6h4l5 5V4L7 9zm16.6 3 2.1-2.1-1.4-1.4-2.1 2.1-2.1-2.1-1.4 1.4 2.1 2.1-2.1 2.1 1.4 1.4 2.1-2.1 2.1 2.1 1.4-1.4z",
    video: "M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1m1 2v10h14V7zm7 3h5v4h-5z",
    back2tab: "M14 3h7v7h-2V6.4l-8.3 8.3-1.4-1.4L17.6 5H14zM5 5h6v2H7v10h10v-4h2v6H5z",
    close: "m6.4 5 5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4z",
  };
  const NS = "http://www.w3.org/2000/svg";
  const icon = (n) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 24 24");
    const p = document.createElementNS(NS, "path"); p.setAttribute("fill", "currentColor"); p.setAttribute("d", P[n]); s.append(p); return s; };
  const el = (tag, cls, ...kids) => { const n = document.createElement(tag); if (cls) n.className = cls; n.append(...kids.filter(Boolean)); return n; };
  const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, "0");
    return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`; };
  const HEX = /^#[0-9a-f]{3,6}$/i;
  const col = (v, d) => (HEX.test(v || "") ? v : d);

  let host = null, ui = null, poll = null, built = "";

  // everything goes through Flow's background – it forwards to the
  // picture-in-picture window if the video plays there
  const send = (cmd) => browser.runtime.sendMessage({ type: "flow-player-cmd", cmd }).then((s) => { if (s) update(s); }).catch(() => {});

  function css(s) {
    const L = s.look || {};
    const c1 = col(L.c1, "#ff7a95"), c2 = col(L.c2, "#4fe3e0"), bg = col(L.bg, "#142636"), tx = col(L.text, "#eee7f6");
    const light = !!L.light;
    const accentFg = col(L.accentFg, "#10141c");
    const hover = light ? `color-mix(in oklab, ${tx} 8%, transparent)` : "rgba(255, 255, 255, 0.09)";
    const track = light ? `color-mix(in oklab, ${tx} 14%, transparent)` : "rgba(255, 255, 255, 0.14)";
    const line = light ? `color-mix(in oklab, ${tx} 14%, transparent)` : "rgba(255, 255, 255, 0.13)";
    const calmBorder = `color-mix(in oklab, ${c1} ${light ? 18 : 20}%, ${line})`;
    const sheen = light
      ? "linear-gradient(180deg, rgba(255, 255, 255, 0.45), transparent 44%)"
      : "linear-gradient(180deg, rgba(255, 255, 255, 0.06), transparent 44%)";
    const shine = light ? "inset 0 1px 0 rgba(255, 255, 255, 0.78)" : "inset 0 1px 0 rgba(255, 255, 255, 0.10)";
    const shadow = light ? "0 16px 38px rgba(28, 22, 16, 0.16)" : "0 18px 42px rgba(0, 0, 0, 0.44)";
    const alpha = light ? 86 : 80;
    return `
      :host { all: initial; }
      .p {
        position: fixed; z-index: 2147483646; width: 288px; color: ${tx}; box-sizing: border-box;
        font: 13px/1.32 "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif;
        background: ${sheen}, ${s.glass ? `color-mix(in oklab, ${bg} ${alpha}%, transparent)` : bg};
        ${s.glass ? "backdrop-filter: blur(24px) saturate(1.45);" : ""}
        border: 1px solid ${calmBorder};
        box-shadow: ${shine}, ${shadow};
        cursor: grab; touch-action: none;
        transition: border-color 280ms ease, background 280ms ease, box-shadow 200ms ease;
        animation: in 280ms cubic-bezier(.16, 1, .3, 1) both;
      }
      .p.drag { cursor: grabbing; box-shadow: ${shine}, 0 24px 54px rgba(0, 0, 0, ${light ? 0.22 : 0.54}); transition: none; user-select: none; }
      .p.out { animation: out 180ms ease-in both; }
      button {
        all: unset; font: inherit; color: inherit; cursor: pointer; display: grid; place-items: center;
        opacity: 0.84; border-radius: 9px;
        transition: background-color 140ms ease, opacity 140ms ease, transform 100ms ease, color 140ms ease, box-shadow 140ms ease;
      }
      button:hover { background: ${hover}; opacity: 1; }
      button:active { transform: scale(0.91); }
      button:focus-visible { outline: 2px solid ${c1}; outline-offset: 2px; }
      .x { position: absolute; top: 9px; right: 9px; width: 24px; height: 24px; border-radius: 7px; opacity: 0; }
      .p:hover .x, .p:focus-within .x { opacity: 0.68; }
      .x:hover { background: rgba(255, 110, 128, 0.18); color: #ff7b89; opacity: 1; }
      .x svg { width: 12px; height: 12px; }
      .vid { position: absolute; top: 9px; right: 35px; width: 24px; height: 24px; border-radius: 7px; opacity: 0; }
      .p:hover .vid, .p:focus-within .vid { opacity: 0.72; }
      .vid:hover { opacity: 1; background: color-mix(in oklab, ${c1} 16%, transparent); color: ${c1}; }
      .vid svg { width: 13px; height: 13px; }
      .tiny .vid { position: static; flex: none; }
      .title { font-weight: 650; letter-spacing: -0.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; }
      .title:hover { text-decoration: underline; text-decoration-color: ${c1}; text-underline-offset: 3px; }
      .artist { opacity: 0.64; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; }
      .line { height: 4px; border-radius: 99px; background: ${track}; position: relative; cursor: pointer; transition: height 120ms ease; }
      .line::before { content: ""; position: absolute; inset: -6px 0; }
      .line:hover { height: 5px; }
      .line i { position: absolute; inset: 0 auto 0 0; border-radius: 99px; background: linear-gradient(90deg, ${c1}, ${c2}); transition: width 1s linear; }
      .line b {
        position: absolute; top: 50%; width: 10px; height: 10px; margin: -5px 0 0 -5px; border-radius: 50%;
        background: ${tx}; box-shadow: 0 0 0 2px ${c1}, 0 2px 6px rgba(0, 0, 0, 0.34);
        opacity: 0; transform: scale(0);
        transition: opacity 140ms ease, transform 140ms cubic-bezier(.16, 1, .3, 1), left 1s linear;
      }
      .p:hover .line b { opacity: 0.95; transform: scale(0.88); }
      .line:hover b { opacity: 1; transform: scale(1.1); }
      .times { display: flex; justify-content: space-between; font-size: 10.5px; opacity: 0.62; font-variant-numeric: tabular-nums; }
      .live .line, .live .times { display: none; }

      /* ---- minimal ---- */
      .p.minimal { padding: 14px 16px 12px; border-radius: 18px; }
      .minimal .title { font-size: 14px; padding-right: 48px; }
      .minimal .artist { margin-top: 2px; font-size: 11.5px; }
      .minimal .line { margin: 12px 0 6px; }
      .minimal .ctl { display: flex; justify-content: center; align-items: center; gap: 14px; margin-top: 4px; }
      .minimal .ctl button { width: 30px; height: 30px; }
      .minimal .ctl button svg { width: 16px; height: 16px; }
      .minimal .ctl .main {
        width: 36px; height: 36px; border-radius: 50%; opacity: 1;
        color: ${bg}; background: ${tx};
        box-shadow: 0 3px 12px rgba(0, 0, 0, ${light ? 0.14 : 0.32});
      }
      .minimal .ctl .main:hover {
        background: ${c1}; color: ${accentFg};
        box-shadow: 0 4px 14px color-mix(in oklab, ${c1} 30%, transparent);
      }

      /* ---- standard (with cover) ---- */
      .p.standard { width: 318px; padding: 13px 14px 12px; border-radius: 18px; }
      .standard .top { display: flex; gap: 11px; align-items: center; padding-right: 48px; }
      .standard .art {
        width: 46px; height: 46px; flex: none; border-radius: 10px;
        background: ${hover}; border: 1px solid ${line};
        box-shadow: 0 4px 12px rgba(0, 0, 0, ${light ? 0.10 : 0.28});
        overflow: hidden; display: grid; place-items: center;
      }
      .standard .art img { width: 100%; height: 100%; object-fit: cover; animation: fade 240ms ease both; }
      .standard .art img.fav { width: 22px; height: 22px; object-fit: contain; }
      .standard .txt { flex: 1; min-width: 0; }
      .standard .title { font-size: 13.5px; }
      .standard .artist { margin-top: 2px; font-size: 11.5px; }
      .standard .line { margin: 11px 1px 5px; }
      .standard .times { margin: 0 1px; }
      .standard .ctl { display: flex; align-items: center; justify-content: space-between; margin-top: 7px; }
      .standard .ctl button { width: 30px; height: 30px; }
      .standard .ctl button svg { width: 16px; height: 16px; }
      .standard .ctl .bal { width: 30px; flex: none; }
      .standard .ctl .main {
        width: 36px; height: 36px; border-radius: 50%; opacity: 1;
        color: ${bg}; background: ${tx};
        box-shadow: 0 3px 12px rgba(0, 0, 0, ${light ? 0.14 : 0.32});
      }
      .standard .ctl .main:hover {
        background: ${c1}; color: ${accentFg};
        box-shadow: 0 4px 14px color-mix(in oklab, ${c1} 30%, transparent);
      }

      /* ---- tiny (Zen style) ---- */
      .p.tiny { width: 240px; padding: 8px 10px 10px 12px; border-radius: 14px; display: flex; align-items: center; gap: 9px; overflow: hidden; }
      .tiny .eq {
        width: 12px; height: 11px; flex: none;
        background:
          linear-gradient(${c1}, ${c2}) 0 100% / 2.5px 40% no-repeat,
          linear-gradient(${c1}, ${c2}) 50% 100% / 2.5px 80% no-repeat,
          linear-gradient(${c1}, ${c2}) 100% 100% / 2.5px 55% no-repeat;
        animation: eq 900ms ease-in-out infinite alternate;
      }
      .tiny.paused .eq { animation-play-state: paused; opacity: 0.42; }
      .tiny .txt { flex: 1; min-width: 0; }
      .tiny .title { font-size: 12.5px; font-weight: 600; padding-right: 0; }
      .tiny .artist { font-size: 10.5px; }
      .tiny .main {
        width: 26px; height: 26px; border-radius: 50%; flex: none; opacity: 0; transform: scale(0.86);
        transition: opacity 150ms ease, transform 150ms ease, background-color 150ms ease;
      }
      .tiny .main svg { width: 13px; height: 13px; }
      .p.tiny:hover .main, .p.tiny:focus-within .main, .tiny.paused .main { opacity: 1; transform: none; }
      .tiny .hair { position: absolute; left: 0; right: 0; bottom: 0; height: 2.5px; background: ${track}; }
      .tiny .hair i { position: absolute; inset: 0 auto 0 0; background: linear-gradient(90deg, ${c1}, ${c2}); transition: width 1s linear; }
      .tiny .x, .tiny .vid { position: static; flex: none; width: 22px; height: 22px; margin: 0; }
      .tiny .x { margin-left: -3px; }
      .p.tiny:hover .x, .p.tiny:hover .vid, .p.tiny:focus-within .x { opacity: 0.78; }
      @keyframes eq {
        0% { background-size: 2.5px 40%, 2.5px 85%, 2.5px 55%; }
        33% { background-size: 2.5px 90%, 2.5px 35%, 2.5px 75%; }
        66% { background-size: 2.5px 55%, 2.5px 70%, 2.5px 30%; }
        100% { background-size: 2.5px 75%, 2.5px 45%, 2.5px 95%; }
      }
      @keyframes in { from { opacity: 0; transform: translateY(12px) scale(0.97); } }
      @keyframes out { to { opacity: 0; transform: translateY(8px) scale(0.97); } }
      @keyframes fade { from { opacity: 0; } }
      @media (prefers-reduced-motion: reduce) { .p, .line b { animation: none !important; transition: none !important; } }
      @media (forced-colors: active) { .p { border: 1px solid CanvasText; background: Canvas; color: CanvasText; } }`;
  }

  function build(s) {
    host?.remove();
    host = document.createElement("windrad-flow-player");
    const root = host.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = css(s);
    const L = TXT[s.lang] || TXT.en;
    const btn = (cls, name, cmd, label) => {
      const b = el("button", cls, icon(name)); b.title = label; b.setAttribute("aria-label", label);
      b.addEventListener("click", (e) => { e.stopPropagation(); cmd(); }); return b;
    };
    ui = { style };
    ui.title = el("div", "title"); ui.artist = el("div", "artist");
    for (const t of [ui.title, ui.artist]) { t.title = L.go; t.addEventListener("click", (e) => { if (!moved) send("goto"); e.stopPropagation(); }); }
    ui.fill = el("i"); ui.knob = el("b");
    ui.line = el("div", "line", ui.fill, ui.knob);
    ui.line.addEventListener("pointerdown", (e) => e.stopPropagation());
    ui.line.addEventListener("click", (e) => { e.stopPropagation(); const r = ui.line.getBoundingClientRect(); send((e.clientX - r.left) / r.width); });
    ui.cur = el("span"); ui.dur = el("span");
    ui.play = btn("main", "pause", () => send("toggle"), L.pause);
    const prev = btn("", "prev", () => send("prev"), L.prev), next = btn("", "next", () => send("next"), L.next);
    const x = btn("x", "close", () => { send("dismiss"); hide(); }, L.close);
    ui.vid = s.ytId ? btn("vid", "video", () => openVideo(), L.video) : null;
    ui.ytId = s.ytId;
    if (s.style === "tiny") {
      // knob / line / times exist but aren't shown – the hairline shows progress
      ui.hair = el("i");
      ui.box = el("div", "p tiny", el("span", "eq"), el("div", "txt", ui.title, ui.artist), ui.vid, ui.play, el("div", "hair", ui.hair), x);
    } else if (s.style === "standard") {
      ui.art = el("span", "art");
      ui.mute = btn("", "vol", () => send("mute"), L.mute);
      ui.box = el("div", "p standard",
        el("div", "top", ui.art, el("div", "txt", ui.title, ui.artist)), ui.line, el("div", "times", ui.cur, ui.dur),
        el("div", "ctl", ui.mute, prev, btn("", "back", () => send("back"), L.back), ui.play,
           btn("", "fwd", () => send("fwd"), L.fwd), next, el("span", "bal")), ui.vid, x);
    } else {
      ui.box = el("div", "p minimal", ui.title, ui.artist, ui.line, el("div", "times", ui.cur, ui.dur),
        el("div", "ctl", prev, ui.play, next), ui.vid, x);
    }
    for (const b of ui.box.querySelectorAll("button")) b.addEventListener("pointerdown", (e) => e.stopPropagation());
    root.append(style, ui.box);
    document.documentElement.append(host);
    built = `${s.style}|${s.glass}|${JSON.stringify(s.look)}|${s.lang}|${s.pos}|${s.ytId}`;
    place(s);
    setupDrag(s);
  }

  /* --- position: saved spot, else the chosen corner --------------------- */
  let moved = false;
  async function place(s) {
    const { playerPos } = await browser.storage.local.get("playerPos").catch(() => ({}));
    const b = ui.box;
    if (playerPos) {
      const x = Math.min(Math.max(8, playerPos.x * innerWidth), innerWidth - b.offsetWidth - 8);
      const y = Math.min(Math.max(8, playerPos.y * innerHeight), innerHeight - b.offsetHeight - 8);
      Object.assign(b.style, { left: `${x}px`, top: `${y}px`, right: "auto", bottom: "auto" });
    } else {
      Object.assign(b.style, { left: s.pos === "right" ? "auto" : "18px", right: s.pos === "right" ? "18px" : "auto", bottom: "18px", top: "auto" });
    }
  }
  function setupDrag() {
    const b = ui.box;
    b.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      b.setPointerCapture(e.pointerId);
      const r = b.getBoundingClientRect();
      const sx = e.clientX - r.left, sy = e.clientY - r.top, x0 = e.clientX, y0 = e.clientY;
      moved = false;
      const move = (ev) => {
        if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return;
        moved = true;
        b.classList.add("drag");
        const x = Math.min(Math.max(0, ev.clientX - sx), innerWidth - b.offsetWidth);
        const y = Math.min(Math.max(0, ev.clientY - sy), innerHeight - b.offsetHeight);
        Object.assign(b.style, { left: `${x}px`, top: `${y}px`, right: "auto", bottom: "auto" });
      };
      const up = () => {
        b.removeEventListener("pointermove", move); b.removeEventListener("pointerup", up);
        b.classList.remove("drag");
        if (moved) browser.storage.local.set({ playerPos: { x: b.offsetLeft / innerWidth, y: b.offsetTop / innerHeight } });
        setTimeout(() => { moved = false; }, 0);
      };
      b.addEventListener("pointermove", move); b.addEventListener("pointerup", up);
    });
  }

  let lastState = null;
  function update(s) {
    if (!s) { hide(); return; }
    lastState = s;
    const key = `${s.style}|${s.glass}|${JSON.stringify(s.look)}|${s.lang}|${s.pos}|${s.ytId}`;
    if (!host || key !== built) build(s);
    const L = TXT[s.lang] || TXT.en;
    ui.title.textContent = s.title;
    ui.artist.textContent = s.artist && s.artist !== s.title ? s.artist : s.host;
    if (ui.art) {
      const pic = s.art || s.fav;
      if (pic && ui.art.firstChild?.getAttribute("src") !== pic) {
        const img = el("img", s.art ? "" : "fav"); img.alt = ""; img.src = pic; img.onerror = () => img.remove();
        ui.art.replaceChildren(img);
      }
    }
    if (!vid) {                                        // with the video window, it reports its own state
      ui.play.replaceChildren(icon(s.paused ? "play" : "pause"));
      ui.play.title = s.paused ? L.play : L.pause;
    }
    if (ui.mute) ui.mute.replaceChildren(icon(s.muted ? "muted" : "vol"));
    ui.box.classList.toggle("live", !s.duration);
    const pct = s.duration ? Math.min(100, (s.time / s.duration) * 100) : 0;
    ui.fill.style.width = `${pct}%`;
    if (ui.hair) ui.hair.style.width = `${pct}%`;
    if (!vid) ui.box.classList.toggle("paused", !!s.paused);
    if (vid && ui.vid) ui.vid.style.display = "none";
    ui.knob.style.left = `${pct}%`;
    ui.cur.textContent = fmt(s.time); ui.dur.textContent = fmt(s.duration);
    if (!poll) poll = setInterval(() => { if (!document.hidden) send("state"); }, 1000);
  }

  function hide() {
    if (pip) closeVideo();                          // back on the video's tab: it continues there
    clearInterval(poll); poll = null;
    if (!host) return;
    const h = host, box = ui.box;
    host = null; built = "";
    box.classList.add("out");
    setTimeout(() => h.remove(), 220);
  }

  /* ======================================================================
     Video window. Two kinds (settings → Mini player):
     - "pip": always-on-top picture-in-picture window (Firefox 151+,
       Document Picture-in-Picture) with YouTube's embedded player
     - "window": the real YouTube page in a small Firefox window (background)
     ====================================================================== */
  const vid = null;                                       // (kept for older code paths)
  let pip = null;                                         // { win, frame, time, duration, paused, title }

  function openVideo() {
    const mode = (lastState && lastState.videoMode) || "pip";
    browser.runtime.sendMessage({ type: "flow-player-cmd", cmd: mode === "window" ? "videoOut" : "pipPrompt" }).catch(() => {});
  }

  async function openPip(api) {
    const ytId = ui && ui.ytId;
    if (!ytId) return;
    const { pipSize } = await browser.storage.local.get("pipSize").catch(() => ({}));
    let win;
    try {
      // must happen right after your click (the browser requires that)
      win = await api.requestWindow({ width: (pipSize && pipSize.w) || 480, height: (pipSize && pipSize.h) || 270 });
    } catch (e) {
      browser.runtime.sendMessage({ type: "flow-player-cmd", cmd: "videoOut" }).catch(() => {});   // fallback: Firefox window
      return;
    }
    const st = await browser.runtime.sendMessage({ type: "flow-player-cmd", cmd: "pipOut" }).catch(() => null);
    const start = Math.max(0, Math.floor((st && st.time) || 0));
    const d = win.document;
    const style = d.createElement("style");
    style.textContent = `html, body { margin: 0; height: 100%; background: #000; overflow: hidden; }
      iframe { position: fixed; inset: 0; width: 100%; height: 100%; border: 0; }`;
    d.head.append(style);
    d.title = (st && st.title) || "YouTube";
    const frame = d.createElement("iframe");
    frame.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture; fullscreen");
    frame.setAttribute("allowfullscreen", "");
    frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    frame.src = `https://www.youtube.com/embed/${encodeURIComponent(ytId)}?autoplay=1&start=${start}&enablejsapi=1&rel=0&playsinline=1&origin=${encodeURIComponent(location.origin)}`;
    d.body.append(frame);
    pip = { win, frame, time: start, duration: (st && st.duration) || 0, paused: false };

    // the embedded player reports time, length and state (YouTube's iframe API)
    const listen = () => frame.contentWindow && frame.contentWindow.postMessage(
      JSON.stringify({ event: "listening", id: "windrad", channel: "widget" }), "https://www.youtube.com");
    frame.addEventListener("load", () => { listen(); setTimeout(listen, 1000); });
    win.addEventListener("message", (e) => {
      if (!pip || e.source !== frame.contentWindow) return;
      try {
        const m = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
        const info = m && m.info;
        if (!info) return;
        if (typeof info.currentTime === "number") pip.time = info.currentTime;
        if (typeof info.duration === "number" && info.duration) pip.duration = info.duration;
        if (typeof info.playerState === "number") pip.paused = info.playerState !== 1 && info.playerState !== 3;
      } catch {}
    });
    // window closed (✕, or back to the tab) -> the YouTube tab continues there
    win.addEventListener("pagehide", () => {
      if (!pip) return;
      const p = pip;
      pip = null;
      browser.storage.local.set({ pipSize: { w: win.innerWidth, h: win.innerHeight } }).catch(() => {});
      browser.runtime.sendMessage({ type: "flow-player-cmd", cmd: { handBack: p.time, play: !p.paused } }).catch(() => {});
    });
  }

  function pipCommand(func, args = []) {
    if (!pip || !pip.frame.contentWindow) return;
    pip.frame.contentWindow.postMessage(JSON.stringify({ event: "command", func, args }), "https://www.youtube.com");
  }
  function closeVideo() { if (pip) pip.win.close(); }

  // the background asks this page (the one hosting the window) for state / commands
  browser.runtime.onMessage.addListener((m) => {
    if (!m || !pip) return;
    if (m.type === "flow-pip-state") return Promise.resolve({ time: pip.time, duration: pip.duration, paused: pip.paused });
    if (m.type === "flow-pip-cmd") {
      const c = m.cmd;
      if (c === "toggle") { pipCommand(pip.paused ? "playVideo" : "pauseVideo"); pip.paused = !pip.paused; }
      else if (c === "back") pipCommand("seekTo", [Math.max(0, pip.time - 10), true]);
      else if (c === "fwd") pipCommand("seekTo", [pip.time + 10, true]);
      else if (typeof c === "number" && pip.duration) { pip.time = c * pip.duration; pipCommand("seekTo", [pip.time, true]); }
      return Promise.resolve(true);
    }
  });

  browser.runtime.onMessage.addListener((m) => { if (m && m.type === "flow-player") update(m.state); });
  // "back in the corner" in the settings -> rebuild at the next update
  browser.storage.onChanged.addListener((c) => { if (c.playerPos && !c.playerPos.newValue) built = ""; });
  browser.runtime.sendMessage({ type: "flow-player-hello" }).then((s) => { if (s) update(s); }).catch(() => {});
})();
