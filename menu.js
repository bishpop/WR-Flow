/* =====================================================================
   Windrad Flow – toolbar menu (Unified Theme Glass + Universal Booster)
   ===================================================================== */
"use strict";
const $ = (id) => document.getElementById(id);
let S, T, D, tab = null, poll = null;

const canDraw = (url) => /^(https?|file):/.test(url || "")
  && !/^https?:\/\/(addons\.mozilla\.org|accounts\.firefox\.com|support\.mozilla\.org|chromewebstore\.google\.com|chrome\.google\.com\/webstore)\//.test(url);

function toast(text, kind) {
  const t = $("toast");
  t.textContent = text;
  t.className = `toast ${kind || ""}`;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.hidden = true; }, kind === "err" ? 5000 : 1400);
}

async function run(item, el, keepOpen) {
  el?.classList.add("busy");
  const res = await browser.runtime.sendMessage({ type: "flow-activate", item, tabId: D.tabId, fromMenu: true })
    .catch((e) => ({ ok: false, error: String(e) }));
  el?.classList.remove("busy");
  if (res && res.ok === false) { toast(res.error, "err"); return false; }
  if (keepOpen) { el?.classList.add("ok"); toast(T("done"), "ok"); setTimeout(() => el?.classList.remove("ok"), 900); }
  else window.close();
  return true;
}

const section = (id, title, ...kids) => {
  const box = $(id);
  box.classList.remove("hidden");
  box.replaceChildren(...(title ? [flowEl("h2", "", ...[].concat(title))] : []), ...kids.filter(Boolean));
  return box;
};

/* --- 2. now playing --------------------------------------------------------- */
let pl = null;
function renderPlayer(m) {
  if (!m) { $("player").classList.add("hidden"); clearInterval(poll); poll = null; return; }
  if (!pl) {
    const ib = (name, cmd, cls) => {
      const b = flowEl("button", `ib ${cls || ""}`, flowIcon(name));
      b.type = "button";
      b.addEventListener("click", () => playerCmd(cmd));
      return b;
    };
    pl = { art: flowEl("span", "art"), t: flowEl("div", "t"), a: flowEl("div", "a"), fill: flowEl("i") };
    pl.bar = flowEl("div", "bar", pl.fill);
    pl.bar.addEventListener("click", (e) => { const r = pl.bar.getBoundingClientRect(); playerCmd((e.clientX - r.left) / r.width); });
    const txt = flowEl("div", "pl-txt", pl.t, pl.a);
    txt.title = T("switchTo");
    txt.addEventListener("click", async () => { await playerCmd("goto"); window.close(); });
    pl.play = ib("pause", "toggle", "big");
    section("player", T("nowPlaying"), flowEl("div", "pl-top", pl.art, txt), pl.bar,
      flowEl("div", "ctl", ib("prev", "prev"), pl.play, ib("next", "next")));
  }
  pl.t.textContent = m.title;
  pl.a.textContent = m.artist && m.artist !== m.title ? m.artist : m.host;
  const pic = m.art || m.fav;
  if (pic && pl.art.firstChild?.getAttribute("src") !== pic) {
    const img = flowEl("img", m.art ? "" : "fav");
    img.alt = "";
    img.src = pic;
    img.onerror = () => img.remove();
    pl.art.replaceChildren(img);
  }
  pl.play.replaceChildren(flowIcon(m.paused ? "play" : "pause"));
  pl.fill.style.width = m.duration ? `${Math.min(100, (m.time / m.duration) * 100)}%` : "0";
  pl.bar.classList.toggle("hidden", !m.duration);
  if (!poll) poll = setInterval(() => playerCmd("state"), 1000);
}
async function playerCmd(cmd) {
  const m = await browser.runtime.sendMessage({ type: "flow-player-cmd", cmd }).catch(() => null);
  if (m) renderPlayer(m);
}

/* --- 3. this page ------------------------------------------------------------- */
async function renderPage() {
  if (!tab) return;
  const host = flowHost(tab.url) || tab.url;
  const fav = flowEl("img");
  fav.alt = "";
  fav.src = /^(https?|data):/.test(tab.favIconUrl || "") ? tab.favIconUrl : "icons/icon.svg";
  fav.onerror = () => { fav.src = "icons/icon.svg"; };
  const site = flowEl("div", "site", fav, flowEl("span", "t", tab.title || host), flowEl("span", "h", host !== (tab.title || "") ? host : ""));

  if (!canDraw(tab.url)) {
    section("page", T("thisPage"), site, flowEl("p", "note", T("notOnPage")));
    return;
  }
  const pills = flowEl("div", "pills");
  const pill = (icon, label, onClick) => {
    const b = flowEl("button", "pill", flowIcon(icon), flowEl("span", "", label));
    b.type = "button";
    b.addEventListener("click", () => onClick(b));
    pills.append(b);
    return b;
  };
  if (S.modules.notes) pill("note", T("pa_note"), (b) => run({ kind: "cmd", id: "noteThis" }, b, false));
  if (S.modules.boosts) {
    pill("bolt", T("pa_boost"), (b) => run({ kind: "cmd", id: "boostThis" }, b, false));
    const dark = pill("moon", T("pa_dark"), async (b) => {
      if (await run({ kind: "cmd", id: "toggleDark" }, b, true)) b.classList.toggle("on");
    });
    browser.tabs.sendMessage(tab.id, { type: "flow-dark-get" }, { frameId: 0 })
      .then((r) => dark.classList.toggle("on", !!(r && r.on))).catch(() => {});
  }
  pill("link", T("pa_copy"), (b) => run({ kind: "cmd", id: "copyLink" }, b, true));
  if (host === "music.youtube.com" && S.modules.ytmusic) {
    pill("music", T("pa_ytm"), (b) => run({ kind: "cmd", id: "ytmusic" }, b, false));
  } else if (S.modules.youtube && /(^|\.)youtube\.com$/.test(host) && host !== "music.youtube.com") {
    pill("play", T("pa_yt"), (b) => run({ kind: "cmd", id: "youtube" }, b, false));
  }
  if (S.modules.instagram && /(^|\.)instagram\.com$/.test(host)) {
    pill("play", "Instagram", (b) => run({ kind: "cmd", id: "instagram" }, b, false));
  }
  if (tab.pinned) {
    const pinInfo = await browser.runtime.sendMessage({ type: "flow-pinned-info", tabId: tab.id }).catch(() => null);
    if (S.modules.pinned && pinInfo && pinInfo.homeUrl && tab.url !== pinInfo.homeUrl) {
      pill("undo", T("pa_pinHome"), (b) => run({ kind: "cmd", id: "resetPinned" }, b, false));
    }
    pill("moon", T("pa_hibernate"), (b) => run({ kind: "cmd", id: "hibernateTab" }, b, false));
    if (S.modules.pinned && pinInfo && pinInfo.homeHost) {
      const lockPill = pill("lock", pinInfo.homeHost, (b) => run({ kind: "cmd", id: "pinned" }, b, false));
      lockPill.classList.add("on");
      lockPill.title = T("pinLockedTo", { host: pinInfo.homeHost });
    }
  }

  section("page", T("thisPage"), site, pills);
  if (S.modules.volume) await renderVolume();
}

async function renderVolume() {
  const st = await browser.runtime.sendMessage({ type: "flow-vol-get", tabId: tab.id }).catch(() => null);
  if (!st) return;

  const max = st.max || 600;
  const presets = max === 200 ? [50, 100, 125, 150, 175, 200]
    : max === 400 ? [50, 100, 150, 200, 300, 400]
    : [50, 100, 150, 200, 400, 600];

  let captured = !!st.captured;
  let mode = st.mode || "idle";
  let captureStarting = false;
  let pendingPct = st.pct;
  let beforeMute = st.pct > 0 ? st.pct : 100;
  const canTabCapture = !!(globalThis.chrome && chrome.tabCapture && chrome.tabCapture.getMediaStreamId);

  const box = flowEl("div", "vol-box");
  const muteBtn = flowEl("button", "ib");
  muteBtn.type = "button";
  muteBtn.title = T("volume");
  muteBtn.setAttribute("aria-label", T("volume"));

  const badge = flowEl("span", "vol-badge hidden");
  const pctEl = flowEl("span", "vol-pct");
  const resetBtn = flowEl("button", "ib", flowIcon("undo"));
  resetBtn.type = "button";
  resetBtn.title = T("volReset");
  resetBtn.setAttribute("aria-label", T("volReset"));

  const head = flowEl("div", "vol-head", muteBtn, flowEl("span", "vol-label", T("volume")), badge, flowEl("span", "vol-spacer"), pctEl, resetBtn);

  const range = flowEl("input", "vol-slider");
  range.type = "range";
  range.min = "0";
  range.max = String(max);
  range.step = "5";
  range.value = String(Math.min(st.pct, max));
  range.setAttribute("aria-label", T("volume"));

  const tick = flowEl("span", "vol-tick");
  tick.style.left = `${(100 / max) * 100}%`;
  tick.setAttribute("aria-hidden", "true");
  const sliderWrap = flowEl("div", "vol-slider-wrap", tick, range);

  const presetRow = flowEl("div", "vol-presets");
  const presetBtns = presets.map((p) => {
    const b = flowEl("button", "vol-pre", `${p}%`);
    b.type = "button";
    b.dataset.pct = String(p);
    b.addEventListener("click", () => {
      range.value = String(p);
      applyVolume(p, p === 100);
    });
    presetRow.append(b);
    return b;
  });

  const foot = flowEl("div", "vol-foot");
  const limEl = flowEl("span", "vol-lim", flowIcon("shield"), flowEl("span", "", st.limiter ? "Soft-Limiter" : ""));
  if (!st.limiter) limEl.classList.add("hidden");

  const forceBtn = flowEl("button", "vol-foot-btn", flowIcon("bolt"), flowEl("span", "", ""));
  forceBtn.type = "button";

  function updateFooter() {
    const showRestore = !captured && !st.canDomRoute && st.savedPct && st.savedPct !== 100 && +range.value === 100;
    if (captured) {
      forceBtn.classList.add("hidden");
    } else if (showRestore && canTabCapture) {
      forceBtn.classList.remove("hidden");
      forceBtn.lastChild.textContent = `${T("volModeTab")} (${st.savedPct} %)`;
      forceBtn.dataset.restore = String(st.savedPct);
    } else if (canTabCapture) {
      forceBtn.classList.remove("hidden");
      forceBtn.lastChild.textContent = T("volModeTab");
      forceBtn.dataset.restore = "";
    } else {
      forceBtn.classList.add("hidden");
    }
    foot.classList.toggle("hidden", forceBtn.classList.contains("hidden") && limEl.classList.contains("hidden"));
  }

  function syncUi(v) {
    pctEl.textContent = `${v} %`;
    pctEl.classList.toggle("over", v > 100);
    pctEl.classList.toggle("muted", v === 0);
    box.classList.toggle("boosted", v > 100 || captured);
    range.classList.toggle("over", v > 100);
    muteBtn.replaceChildren(flowIcon(v === 0 ? "muted" : v > 100 ? "volHigh" : "volume"));
    flowSyncSlider(range, (val) => `${val} %`);
    for (const b of presetBtns) b.classList.toggle("on", +b.dataset.pct === v);

    if (captured) {
      badge.className = "vol-badge";
      badge.replaceChildren(flowIcon("bolt"), flowEl("span", "", T("volModeTab")));
    } else if (mode === "dom" && v !== 100) {
      badge.className = "vol-badge dom";
      badge.replaceChildren(flowIcon("volHigh"), flowEl("span", "", T("volModeDom")));
    } else {
      badge.className = "vol-badge hidden";
    }
    updateFooter();
  }

  // IMPORTANT: must be invoked synchronously inside user input/click handler (no await before getMediaStreamId!)
  function startTabCaptureSync(targetPct) {
    if (!canTabCapture || captured || captureStarting) return;
    captureStarting = true;
    pendingPct = targetPct;
    try {
      chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id }, async (streamId) => {
        if (chrome.runtime.lastError || !streamId) {
          captureStarting = false;
          toast((chrome.runtime.lastError && chrome.runtime.lastError.message) || T("failed"), "err");
          return;
        }
        const res = await browser.runtime.sendMessage({
          type: "flow-vol-start-capture", tabId: tab.id, streamId, pct: pendingPct, url: tab.url,
        }).catch(() => null);
        captureStarting = false;
        if (res && res.ok) {
          captured = true;
          mode = "tab";
          syncUi(pendingPct);
          if (pendingPct !== res.pct) {
            await browser.runtime.sendMessage({ type: "flow-vol-set", tabId: tab.id, pct: pendingPct }).catch(() => {});
          }
        } else {
          toast((res && res.error) || T("failed"), "err");
        }
      });
    } catch (e) {
      captureStarting = false;
      toast((e && e.message) || T("failed"), "err");
    }
  }

  function applyVolume(v, releaseIf100 = false, forceTab = false) {
    v = Math.max(0, Math.min(max, Math.round(v)));
    pendingPct = v;
    syncUi(v);

    // If capture is already starting, latest pendingPct will be applied right when ready
    if (captureStarting) return;

    // Already captured via tabCapture -> smooth direct update or clean release at 100 %
    if (captured) {
      browser.runtime.sendMessage({ type: "flow-vol-set", tabId: tab.id, pct: v, releaseIf100 })
        .then((r) => {
          if (r && r.captured === false) { captured = false; mode = "idle"; syncUi(v); }
        }).catch(() => {});
      return;
    }

    // Decide synchronously whether this tab needs Chromium tabCapture (DRM, cross-origin, iframe, Web Audio, inactive page, or user forced)
    const needsTabCapture = forceTab || (v !== 100 && (st.domLimited || !st.canDomRoute));
    if (needsTabCapture && canTabCapture) {
      startTabCaptureSync(v);
      return;
    }

    // Fast DOM Web Audio path (e.g. YouTube with user activation)
    browser.runtime.sendMessage({ type: "flow-vol-set", tabId: tab.id, pct: v })
      .then((r) => {
        if (r && r.mode) { mode = r.mode; syncUi(v); }
      }).catch(() => {});
  }

  range.addEventListener("input", () => applyVolume(+range.value, false));
  range.addEventListener("change", () => {
    if (captured && +range.value === 100) applyVolume(100, true);
  });
  muteBtn.addEventListener("click", () => {
    const cur = +range.value;
    if (cur > 0) { beforeMute = cur; range.value = "0"; applyVolume(0, false); }
    else { const next = beforeMute || 100; range.value = String(next); applyVolume(next, next === 100); }
  });
  resetBtn.addEventListener("click", () => {
    range.value = "100";
    if (captured) {
      browser.runtime.sendMessage({ type: "flow-vol-stop-capture", tabId: tab.id }).then(() => {
        captured = false; mode = "idle"; syncUi(100);
      }).catch(() => {});
    } else {
      applyVolume(100, true);
    }
  });
  forceBtn.addEventListener("click", () => {
    const restore = +forceBtn.dataset.restore;
    const target = restore ? restore : (+range.value === 100 ? 150 : +range.value);
    range.value = String(target);
    applyVolume(target, false, true);
  });

  foot.append(forceBtn, limEl);
  box.append(head, sliderWrap, presetRow, foot);
  $("page").append(box);
  syncUi(+range.value);
}

/* --- 4. spaces ---------------------------------------------------------------- */
function renderSpaces() {
  if (!D.spaces.length) return;
  const chips = flowEl("div", "chips");
  for (const sp of D.spaces) {
    const chip = flowEl("button", `chip${sp.id === D.activeSpace ? " on" : ""}`, flowEl("span", "", sp.emoji || "•"), flowEl("span", "", sp.name));
    chip.type = "button";
    if (FLOW_HEX.test(sp.color || "")) chip.style.setProperty("--c", sp.color);
    chip.addEventListener("click", () => run({ kind: "space", spaceId: sp.id }, chip, false));
    chips.append(chip);
  }
  section("spaces", T("secSpaces"), chips);
}

/* --- 5. quick actions: 8 most used + "All commands" --------------------------- */
const QUICK = [
  ["newTab", "plus", "q_newTab"], ["newWindow", "window", "q_newWindow"], ["privateWindow", "private", "q_private"],
  ["reopen", "undo", "q_reopen"], ["duplicate", "copy", "q_duplicate"], ["pin", "pin", "q_pin"],
  ["closeOthers", "broom", "q_closeOthers"], ["unloadOthers", "moon", "q_unload"],
];
const KEEP_OPEN = new Set(["pin", "unloadOthers"]);
function renderQuick() {
  const grid = flowEl("div", "grid");
  for (const [id, icon, label] of QUICK) {
    const tile = flowEl("button", "tile", flowIcon(icon), flowEl("span", "", T(label)));
    tile.type = "button";
    tile.title = T(`c_${id}`);
    tile.addEventListener("click", () => run({ kind: "cmd", id }, tile, KEEP_OPEN.has(id)));
    grid.append(tile);
  }
  const more = flowEl("button", "more", `${T("allCommands")} →`);
  more.type = "button";
  more.addEventListener("click", () => location.assign("palette.html?ctx=action&q=%3E"));
  section("quick", [T("quickActions"), more], grid);
}

/* --- 6. archive ------------------------------------------------------------------ */
function renderArchive() {
  if (!D.archive.length) return;
  const rows = flowEl("div", "rows");
  for (const a of D.archive) {
    const img = flowEl("img");
    img.alt = "";
    img.src = a.fav || `https://${flowHost(a.url)}/favicon.ico`;
    img.onerror = () => { img.style.visibility = "hidden"; };
    const row = flowEl("button", "row", img, flowEl("span", "t", a.title), flowEl("span", "s", flowAgo(S, a.at)));
    row.type = "button";
    row.title = `${T("restore")}: ${a.url}`;
    row.addEventListener("click", () => run({ kind: "archive", id: a.id }, row, false));
    rows.append(row);
  }
  const all = flowEl("button", "more", `${T("c_openArchive")} →`);
  all.type = "button";
  all.addEventListener("click", () => run({ kind: "cmd", id: "openArchive" }, all, false));
  section("archive", [T("secArchive"), all], rows);
}

/* --- start ------------------------------------------------------------------------ */
(async () => {
  S = await flowLoad();
  T = (k, v) => flowT(S, k, v);
  D = await browser.runtime.sendMessage({ type: "flow-menu-data" }).catch(() => null)
    || { spaces: [], archive: [], media: null };
  if (D.search) { location.replace("palette.html?ctx=action"); return; }

  flowApplyColors(S);
  document.documentElement.lang = S.lang;
  tab = D.tabId ? await browser.tabs.get(D.tabId).catch(() => null) : null;

  $("search").append(flowIcon("search"), flowEl("span", "", T("menuSearch")), flowEl("kbd", "", S.lang === "de" ? "Strg+␣" : "Ctrl+␣"));
  $("search").addEventListener("click", () => location.assign("palette.html?ctx=action"));
  $("settings").append(flowIcon("gear"));
  $("settings").title = T("openSettings");
  $("settings").setAttribute("aria-label", T("openSettings"));
  $("settings").addEventListener("click", () => { browser.runtime.openOptionsPage(); window.close(); });

  renderPlayer(D.media);
  await renderPage();
  renderSpaces();
  renderQuick();
  renderArchive();
})();
