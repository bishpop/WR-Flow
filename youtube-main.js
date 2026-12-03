/* =====================================================================
   Windrad Flow – YouTube & YouTube Music helper in the page's MAIN world
   Calls YouTube's player functions (volume & quality) and keeps YouTube
   Music's player-bar volume slider synchronized cleanly.
   ===================================================================== */
(() => {
  "use strict";
  if (window.__windradFlowYTMain) return;
  window.__windradFlowYTMain = true;
  const ALLOWED = new Set([
    "getVolume", "setVolume", "isMuted", "unMute",
    "getAvailableQualityLevels", "setPlaybackQualityRange", "setPlaybackQuality",
  ]);
  window.addEventListener("windrad-yt-call", (e) => {
    let res = null;
    try {
      const { method, args } = JSON.parse(e.detail);
      const p = document.getElementById("movie_player");
      if (method === "syncMusicSlider") {
        const val = args && args[0];
        if (typeof val === "number") {
          for (const sel of ["ytmusic-player-bar #volume-slider", "ytmusic-player-bar #expand-volume-slider"]) {
            const sl = document.querySelector(sel);
            if (sl) {
              sl.value = val;
              sl.dispatchEvent(new Event("value-changed", { bubbles: true }));
            }
          }
        }
        res = true;
      } else if (p && ALLOWED.has(method) && typeof p[method] === "function") {
        res = p[method](...(args || []));
      }
    } catch {}
    document.documentElement.setAttribute("data-windrad-yt-result", JSON.stringify(res === undefined ? null : res));
  });
})();
