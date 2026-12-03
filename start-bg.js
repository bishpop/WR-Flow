/* Windrad Start inside Windrad Flow – its own scope */
(() => {
/* =====================================================================
   Windrad Start – Hintergrund: Adresse sauber kopieren + Favicon-Toast
   Wird sowohl per Tastenkürzel (copy-url) als auch über Menü / Befehlsleiste
   (flowCopyTabUrl) genutzt, damit der Hinweis überall identisch aussieht.
   ===================================================================== */
"use strict";

// Tracking-Parameter, die beim "sauberen Kopieren" entfernt werden
const TRACKING = /^(utm_\w+|fbclid|gclid|gclsrc|dclid|msclkid|yclid|twclid|igshid|igsh|mc_cid|mc_eid|_hsenc|_hsmi|mkt_tok|ref_src|si)$/i;

function cleanUrl(raw) {
  try {
    const u = new URL(raw);
    let removed = false;
    for (const k of [...u.searchParams.keys()]) {
      if (TRACKING.test(k)) { u.searchParams.delete(k); removed = true; }
    }
    return { url: u.toString(), removed };
  } catch {
    return { url: raw, removed: false };
  }
}

// Convert favicon URL to a CSP-safe data: URL (cached in SW memory)
const favCache = new Map();
async function resolveFaviconDataUrl(favUrl) {
  if (!favUrl) return "";
  if (/^data:image\//i.test(favUrl)) return favUrl;
  if (!/^https?:/i.test(favUrl)) return "";
  if (favCache.has(favUrl)) return favCache.get(favUrl);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 400);
  try {
    const res = await fetch(favUrl, { signal: ctrl.signal, credentials: "omit" });
    if (!res.ok) return "";
    const mime = (res.headers.get("content-type") || "image/png").split(";")[0].trim();
    if (!mime.startsWith("image/")) return "";
    const buf = await res.arrayBuffer();
    if (buf.byteLength > 120000) return "";           // skip unexpectedly huge files
    const bytes = new Uint8Array(buf);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 8192) {
      bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
    }
    const dataUrl = `data:${mime};base64,${btoa(bin)}`;
    if (favCache.size >= 80) favCache.delete(favCache.keys().next().value);
    favCache.set(favUrl, dataUrl);
    return dataUrl;
  } catch {
    return "";
  } finally {
    clearTimeout(timer);
  }
}

async function copyTabUrl(tab, { respectEnabled = false } = {}) {
  if (!tab || !tab.url) return;
  const [st, flowS] = await Promise.all([
    browser.storage.local.get(["copyEnabled", "copyClean", "copyToast", "toastPos"]),
    flowLoad(),
  ]);
  if (respectEnabled && st.copyEnabled === false) return;

  const cleaned = st.copyClean === false ? { url: tab.url, removed: false } : cleanUrl(tab.url);
  await copyText(cleaned.url);

  if (respectEnabled && st.copyToast === false) return;

  let host = "", shortPath = "";
  try {
    const u = new URL(cleaned.url);
    host = u.hostname.replace(/^www\./, "");
    const p = (u.pathname === "/" ? "" : u.pathname) + u.search;
    shortPath = p.length > 36 ? p.slice(0, 35) + "…" : p;
  } catch {}

  const favicon = await resolveFaviconDataUrl(tab.favIconUrl || (host ? `https://${host}/favicon.ico` : ""));
  const T = flowThemeTokens(flowS);
  const opts = {
    text: flowT(flowS, "copied"),
    sub: host || cleaned.url,
    path: shortPath,
    cleanedLabel: cleaned.removed ? flowT(flowS, "copyCleaned") : "",
    favicon,
    c1: T.accent,
    c2: T.second,
    panel: T.panel,
    surface: T.glassSurface,
    glass: T.glassSolid,
    textColor: T.text,
    muted: T.muted,
    faint: T.faint,
    line: T.line,
    lineStrong: T.lineStrong,
    shine: T.shine,
    shadow: T.shadow,
    accentFg: T.accentFg,
    position: st.toastPos || "top-right",
    duration: 1850,
  };

  if (tab.url.startsWith(browser.runtime.getURL(""))) {
    browser.runtime.sendMessage({ type: "toast", opts }).catch(() => {});
    return;
  }
  try {
    await browser.scripting.executeScript({ target: { tabId: tab.id }, func: windradToast, args: [opts] });
  } catch {}
}

// Expose for background.js ("copyLink" from menu & command bar)
globalThis.flowCopyTabUrl = copyTabUrl;

browser.commands.onCommand.addListener(async (command) => {
  if (command !== "copy-url") return;
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  await copyTabUrl(tab, { respectEnabled: true });
});

})();
