/* =====================================================================
   Windrad Flow – "Link kopiert"-Toast (Clean Theme Glass + Favicon)
   In sich geschlossen (wird per scripting.executeScript auf Webseiten
   ausgeführt), rendert im Top-Layer (popover="manual") mit Favicon,
   Micro-Check-Badge, Domain + Pfad-Vorschau und dünnem Ablaufbalken.
   ===================================================================== */
function windradToast(o) {
  const ID = "windrad-start-toast";
  const prev = document.getElementById(ID);
  if (prev) {
    try { prev.querySelector?.("[popover]")?.hidePopover?.(); } catch {}
    prev.remove();
  }

  const host = document.createElement("div");
  host.id = ID;
  host.style.cssText = "all: initial; position: fixed; inset: 0; pointer-events: none; z-index: 2147483647;";
  const root = host.attachShadow({ mode: "closed" });

  const c1 = o.c1 || "#ff7a95";
  const c2 = o.c2 || "#4fe3e0";
  const panel = o.panel || "#142636";
  const glass = o.glass || `color-mix(in oklab, ${panel} 88%, transparent)`;
  const text = o.textColor || "#eee7f6";
  const muted = o.muted || "rgba(238, 231, 246, 0.68)";
  const faint = o.faint || "rgba(238, 231, 246, 0.48)";
  const line = o.line || "rgba(255, 255, 255, 0.12)";
  const lineStrong = o.lineStrong || "rgba(255, 255, 255, 0.18)";
  const border = `color-mix(in oklab, ${c1} 24%, ${lineStrong})`;
  const shine = o.shine || "inset 0 1px 0 rgba(255, 255, 255, 0.12)";
  const shadow = o.shadow || "0 18px 44px rgba(0, 0, 0, 0.42)";
  const accentFg = o.accentFg || "#10141c";
  const surface = o.surface || "rgba(255, 255, 255, 0.08)";
  const dur = Math.max(800, +o.duration || 1850);

  const pos = {
    "top-right":    "top: 18px; right: 18px; left: auto; bottom: auto; --x: 0; --dy: -10px;",
    "top":          "top: 18px; left: 50%; right: auto; bottom: auto; --x: -50%; --dy: -10px;",
    "bottom-right": "bottom: 18px; right: 18px; left: auto; top: auto; --x: 0; --dy: 10px;",
    "bottom":       "bottom: 18px; left: 50%; right: auto; top: auto; --x: -50%; --dy: 10px;",
  }[o.position] || "top: 18px; right: 18px; left: auto; bottom: auto; --x: 0; --dy: -10px;";

  const style = document.createElement("style");
  style.textContent = `
    :host { all: initial; }
    .t {
      position: fixed; ${pos}
      margin: 0; pointer-events: none; overflow: hidden;
      display: flex; align-items: center; gap: 12px;
      min-width: 232px; max-width: min(370px, calc(100vw - 32px));
      padding: 10px 15px 12px 11px;
      border-radius: 15px;
      background:
        radial-gradient(ellipse 75% 110% at 100% 0%, color-mix(in oklab, ${c1} 10%, transparent), transparent 68%),
        ${glass};
      backdrop-filter: blur(24px) saturate(1.45);
      border: 1px solid ${border};
      box-shadow: ${shine}, ${shadow};
      color: ${text};
      font: 500 13px/1.3 "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif;
      opacity: 0;
      transform: translate(var(--x), var(--dy)) scale(0.96);
      transition: opacity 220ms cubic-bezier(.16, 1, .3, 1), transform 260ms cubic-bezier(.16, 1, .3, 1);
      transition-behavior: allow-discrete;
    }
    .t.show { opacity: 1; transform: translate(var(--x), 0) scale(1); }
    .t.out  { opacity: 0; transform: translate(var(--x), var(--dy)) scale(0.975); transition-duration: 190ms; }
    .ico-wrap {
      position: relative; width: 34px; height: 34px; flex: none;
      display: grid; place-items: center;
      border-radius: 10px;
      background: ${surface};
      border: 1px solid ${line};
      box-shadow: ${shine};
    }
    .fav {
      width: 20px; height: 20px; border-radius: 5px; object-fit: contain; display: block;
    }
    .fallback-ico { width: 17px; height: 17px; color: ${muted}; display: block; }
    .chk {
      position: absolute; right: -4px; bottom: -4px;
      width: 15px; height: 15px; border-radius: 50%;
      display: grid; place-items: center;
      background: linear-gradient(135deg, ${c1}, ${c2});
      color: ${accentFg};
      box-shadow: 0 0 0 2px ${panel}, 0 2px 6px rgba(0, 0, 0, 0.35);
    }
    .chk svg { width: 10px; height: 10px; }
    .txt { display: flex; flex-direction: column; min-width: 0; flex: 1; gap: 2px; }
    .head { display: flex; align-items: center; gap: 7px; min-width: 0; }
    .main { font-size: 13px; font-weight: 600; letter-spacing: -0.005em; white-space: nowrap; }
    .pill {
      display: inline-flex; align-items: center; padding: 1px 6px; border-radius: 99px;
      font-size: 10px; font-weight: 600; letter-spacing: 0.02em;
      background: color-mix(in oklab, ${c2} 16%, transparent);
      border: 1px solid color-mix(in oklab, ${c2} 34%, transparent);
      color: ${text};
    }
    .sub {
      display: flex; align-items: baseline; min-width: 0;
      font-size: 11.5px; font-weight: 400; color: ${muted};
      overflow: hidden; white-space: nowrap;
    }
    .host { color: ${muted}; font-weight: 500; flex: none; max-width: 180px; overflow: hidden; text-overflow: ellipsis; }
    .path { color: ${faint}; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
    .prog {
      position: absolute; left: 0; right: 0; bottom: 0; height: 2px;
      background: color-mix(in oklab, ${text} 8%, transparent);
    }
    .prog i {
      display: block; height: 100%; width: 100%; transform-origin: left center;
      background: linear-gradient(90deg, ${c1}, ${c2});
      animation: shrink ${dur}ms linear forwards;
    }
    @keyframes shrink { from { transform: scaleX(1); } to { transform: scaleX(0); } }
    @media (prefers-reduced-motion: reduce) {
      .t { transition: none; transform: translate(var(--x), 0) scale(1); }
      .t.show { opacity: 1; }
      .t.out { opacity: 0; }
      .prog i { animation: none; }
    }
    @media (forced-colors: active) {
      .t { border: 1px solid CanvasText; background: Canvas; color: CanvasText; }
      .ico-wrap { border: 1px solid CanvasText; }
    }
  `;

  const ns = "http://www.w3.org/2000/svg";
  const mkSvg = (d, cls) => {
    const s = document.createElementNS(ns, "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("aria-hidden", "true");
    if (cls) s.setAttribute("class", cls);
    const p = document.createElementNS(ns, "path");
    p.setAttribute("fill", "currentColor");
    p.setAttribute("d", d);
    s.append(p);
    return s;
  };

  const icoWrap = document.createElement("span");
  icoWrap.className = "ico-wrap";
  const linkFallback = () => mkSvg("M10.6 13.4a1 1 0 0 1 0-1.4l3.5-3.5a1 1 0 1 1 1.4 1.4L12 13.4a1 1 0 0 1-1.4 0M7 16.9a3 3 0 0 1 0-4.2l2-2-1.4-1.4-2 2a5 5 0 0 0 7.1 7.1l2-2-1.4-1.4-2 2a3 3 0 0 1-4.3-.1M17 7.1a3 3 0 0 1 0 4.2l-2 2 1.4 1.4 2-2a5 5 0 0 0-7.1-7.1l-2 2 1.4 1.4 2-2a3 3 0 0 1 4.3.1", "fallback-ico");

  if (o.favicon && /^(data:image\/|https?:)/i.test(o.favicon)) {
    const img = document.createElement("img");
    img.className = "fav";
    img.alt = "";
    img.src = o.favicon;
    img.onerror = () => img.replaceWith(linkFallback());
    icoWrap.append(img);
  } else {
    icoWrap.append(linkFallback());
  }

  const chk = document.createElement("span");
  chk.className = "chk";
  chk.append(mkSvg("M9.5 16.2 5.3 12l-1.4 1.4 5.6 5.6L20.1 8.4 18.7 7z"));
  icoWrap.append(chk);

  const head = document.createElement("div");
  head.className = "head";
  const main = document.createElement("span");
  main.className = "main";
  main.textContent = o.text || "Link copied";
  head.append(main);
  if (o.cleanedLabel) {
    const pill = document.createElement("span");
    pill.className = "pill";
    pill.textContent = o.cleanedLabel;
    head.append(pill);
  }

  const txt = document.createElement("span");
  txt.className = "txt";
  txt.append(head);

  if (o.sub || o.path) {
    const sub = document.createElement("span");
    sub.className = "sub";
    if (o.sub) {
      const h = document.createElement("span");
      h.className = "host";
      h.textContent = o.sub;
      sub.append(h);
    }
    if (o.path) {
      const p = document.createElement("span");
      p.className = "path";
      p.textContent = o.path;
      sub.append(p);
    }
    txt.append(sub);
  }

  const prog = document.createElement("span");
  prog.className = "prog";
  prog.setAttribute("aria-hidden", "true");
  prog.append(document.createElement("i"));

  const box = document.createElement("div");
  box.className = "t";
  box.setAttribute("role", "status");
  if (Object.hasOwn(HTMLElement.prototype, "popover")) box.setAttribute("popover", "manual");
  box.append(icoWrap, txt, prog);

  root.append(style, box);
  document.documentElement.append(host);

  try { if (box.hasAttribute("popover")) box.showPopover(); } catch {}
  requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add("show")));

  try {
    if (typeof document.ariaNotify === "function") {
      document.ariaNotify([o.text, o.sub].filter(Boolean).join(" — "));
    }
  } catch {}

  setTimeout(() => {
    box.classList.remove("show");
    box.classList.add("out");
  }, dur);
  setTimeout(() => {
    try { if (box.hasAttribute("popover") && box.matches(":popover-open")) box.hidePopover(); } catch {}
    host.remove();
  }, dur + 260);
}
