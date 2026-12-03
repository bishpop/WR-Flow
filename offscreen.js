/* =====================================================================
   Windrad Flow – Offscreen helper (Chromium MV3)
   1. Writes text to the clipboard for the service worker
   2. Captures tab audio streams via chrome.tabCapture streamId and routes
      them through a Web Audio GainNode (0 – 600 %) + optional transparent
      soft limiter (DynamicsCompressorNode) so protected / cross-origin /
      iframe / Web-Audio sites can be boosted cleanly without clipping.
   ===================================================================== */
(() => {
  "use strict";

  // tabId -> { stream, ctx, source, gain, compressor, limiter, pct }
  const captures = new Map();

  function wireGraph(entry) {
    try { entry.gain.disconnect(); } catch {}
    try { entry.compressor.disconnect(); } catch {}
    if (entry.limiter) {
      entry.gain.connect(entry.compressor);
      entry.compressor.connect(entry.ctx.destination);
    } else {
      entry.gain.connect(entry.ctx.destination);
    }
  }

  async function stopCapture(tabId, notify = false) {
    const entry = captures.get(tabId);
    if (!entry) return;
    captures.delete(tabId);
    try { entry.source.disconnect(); } catch {}
    try { entry.gain.disconnect(); } catch {}
    try { entry.compressor.disconnect(); } catch {}
    try { entry.stream.getTracks().forEach((t) => t.stop()); } catch {}
    try { await entry.ctx.close(); } catch {}
    if (notify) {
      browser.runtime.sendMessage({ type: "flow-vol-capture-ended", tabId }).catch(() => {});
    }
  }

  async function startCapture({ tabId, streamId, pct = 100, limiter = true }) {
    await stopCapture(tabId, false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          mandatory: {
            chromeMediaSource: "tab",
            chromeMediaSourceId: streamId,
          },
        },
        video: false,
      });

      const ctx = new AudioContext();
      if (ctx.state === "suspended") await ctx.resume().catch(() => {});

      const source = ctx.createMediaStreamSource(stream);
      const gain = ctx.createGain();
      const target = Math.max(0, Math.min(600, Math.round(pct)));
      gain.gain.setValueAtTime(target / 100, ctx.currentTime);

      // Transparent soft-limiter: stays linear below -1.5 dBFS, tames peaks cleanly
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-1.5, ctx.currentTime);
      compressor.knee.setValueAtTime(6, ctx.currentTime);
      compressor.ratio.setValueAtTime(16, ctx.currentTime);
      compressor.attack.setValueAtTime(0.003, ctx.currentTime);
      compressor.release.setValueAtTime(0.12, ctx.currentTime);

      source.connect(gain);
      const entry = { stream, ctx, source, gain, compressor, limiter: limiter !== false, pct: target };
      wireGraph(entry);
      captures.set(tabId, entry);

      for (const track of stream.getAudioTracks()) {
        track.addEventListener("ended", () => {
          if (captures.get(tabId) === entry) stopCapture(tabId, true);
        }, { once: true });
      }
      return { ok: true, pct: target, limiter: entry.limiter };
    } catch (e) {
      return { ok: false, error: (e && e.message) || String(e) };
    }
  }

  function setVolume({ tabId, pct, limiter }) {
    const entry = captures.get(tabId);
    if (!entry) return { ok: false };
    const target = Math.max(0, Math.min(600, Math.round(pct)));
    entry.pct = target;
    entry.gain.gain.setTargetAtTime(target / 100, entry.ctx.currentTime, 0.025);
    if (entry.ctx.state === "suspended") entry.ctx.resume().catch(() => {});
    if (typeof limiter === "boolean" && limiter !== entry.limiter) {
      entry.limiter = limiter;
      wireGraph(entry);
    }
    return { ok: true, pct: target, limiter: entry.limiter };
  }

  function updateOpts({ limiter }) {
    if (typeof limiter !== "boolean") return { ok: true };
    for (const entry of captures.values()) {
      if (entry.limiter !== limiter) {
        entry.limiter = limiter;
        wireGraph(entry);
      }
    }
    return { ok: true };
  }

  browser.runtime.onMessage.addListener((m) => {
    if (!m || typeof m.type !== "string" || !m.type.startsWith("flow-offscreen-")) return;
    if (m.type === "flow-offscreen-copy") {
      const t = document.getElementById("t");
      t.value = m.text;
      t.select();
      return document.execCommand("copy");
    }
    if (m.type === "flow-offscreen-vol-start") return startCapture(m);
    if (m.type === "flow-offscreen-vol-set") return setVolume(m);
    if (m.type === "flow-offscreen-vol-stop") return stopCapture(m.tabId, false).then(() => ({ ok: true }));
    if (m.type === "flow-offscreen-vol-opts") return updateOpts(m);
    if (m.type === "flow-offscreen-vol-state") {
      if (m.tabId !== undefined) {
        const e = captures.get(m.tabId);
        return e ? { active: true, pct: e.pct, limiter: e.limiter } : { active: false };
      }
      return [...captures.entries()].map(([tabId, e]) => ({ tabId, pct: e.pct, limiter: e.limiter }));
    }
  });
})();
