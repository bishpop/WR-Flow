/* =====================================================================
   Windrad Flow – Pinned Tabs (Host-Locked, Unclosable, Hibernatable)
   - Locks each pinned tab to its host (or domain): browsing within the
     same host stays in the pinned tab; leaving the host via links,
     bookmarks, JS redirects, or Ctrl+L / address bar opens a new tab
     and keeps the pinned tab on its site.
   - Protects pinned tabs from accidental closing (auto-restores unless
     explicitly unpinned first), while preserving native hibernation
     (chrome.tabs.discard + tabs.onReplaced migration).
   - Smart SSO / OAuth pass-through and server-redirect auto-adaptation
     prevent login or canonical-domain redirect loops.
   ===================================================================== */
(() => {
  "use strict";

  const TWO_PART_TLDS = new Set([
    "co.uk", "org.uk", "ac.uk", "gov.uk", "me.uk",
    "com.au", "net.au", "org.au", "co.nz", "co.jp", "ne.jp", "or.jp",
    "co.za", "com.br", "com.mx", "co.kr", "com.tr", "co.in", "com.sg",
    "com.hk", "com.tw", "co.il", "com.ar", "com.pl", "gv.at", "co.at", "or.at",
  ]);

  const AUTH_HOST_RE = /^(accounts|login|signin|sign-in|auth|oauth|sso|id|identity|passport|keycloak|okta|auth0)\./i;
  const AUTH_DOMAIN_RE = /(^|\.)(accounts\.google\.com|accounts\.youtube\.com|login\.microsoftonline\.com|login\.live\.com|appleid\.apple\.com|idmsa\.apple\.com|id\.twitch\.tv|auth0\.com|okta\.com|onelogin\.com|duosecurity\.com)$/i;
  const AUTH_PATH_RE = /\/(oauth\d?|oidc|saml|sso|authorize|consent|signin|login|auth)\b/i;
  const AUTH_QUERY_RE = /[?&](redirect_uri|return_to|returnUrl|continue|next|service|client_id|state)=/i;

  const EXTERNAL_SCHEMES = /^(https?|chrome|vivaldi|brave|edge|opera):\/\//i;
  const IGNORE_URL_RE = /^(about:|javascript:|data:|blob:|chrome-error:|chrome-extension:|moz-extension:|devtools:|view-source:)/i;

  // In-memory hot mirrors (always persisted to storage.session / storage.local)
  let pinnedMap = {};          // { [tabId]: { homeUrl, homeHost, lastUrl, windowId, index, title, fav, discarded, pinnedAt } }
  let pinnedHomes = {};        // { [homeHost]: homeUrl } persisted across browser restarts
  let loadedPromise = null;

  // Short-lived deduplication & loop guards
  const restoringMap = new Map();     // tabId -> { openUrl, targetUrl, restoreUrl, at }
  const inflightNav = new Set();      // tabIds currently executing cross-host open+restore
  const redirectCount = new Map();    // tabId -> { host, count, at }
  const replacedIds = new Set();      // tabIds replaced by hibernation/discard

  function normalizeHost(raw) {
    try {
      const u = new URL(raw);
      if (u.protocol !== "http:" && u.protocol !== "https:") return "";
      return u.hostname.toLowerCase().replace(/^www\./, "");
    } catch {
      return "";
    }
  }

  function registrableDomain(host) {
    if (!host) return "";
    if (/^(\d{1,3}\.){3}\d{1,3}$/.test(host) || host.includes(":") || !host.includes(".")) return host;
    const parts = host.split(".");
    if (parts.length <= 2) return host;
    const tail2 = parts.slice(-2).join(".");
    if (TWO_PART_TLDS.has(tail2) && parts.length >= 3) return parts.slice(-3).join(".");
    return tail2;
  }

  // Extract real destination from outbound link redirectors (e.g. l.facebook.com/l.php?u=...)
  function unwrapLinkShim(raw) {
    try {
      const u = new URL(raw);
      const h = u.hostname.toLowerCase();
      if ((h === "l.facebook.com" || h === "lm.facebook.com" || h === "l.instagram.com") && u.searchParams.has("u")) {
        const dest = u.searchParams.get("u");
        if (/^https?:\/\//i.test(dest)) return dest;
      }
      if ((h === "www.youtube.com" || h === "youtube.com" || h === "m.youtube.com") && u.pathname === "/redirect" && u.searchParams.has("q")) {
        const dest = u.searchParams.get("q");
        if (/^https?:\/\//i.test(dest)) return dest;
      }
      if (h === "out.reddit.com" && u.searchParams.has("url")) {
        const dest = u.searchParams.get("url");
        if (/^https?:\/\//i.test(dest)) return dest;
      }
    } catch {}
    return null;
  }

  function isLinkShimUrl(raw) {
    return !!unwrapLinkShim(raw);
  }

  function isAuthUrl(raw, transitionType) {
    if (transitionType === "typed" || transitionType === "generated" || transitionType === "auto_bookmark") return false;
    try {
      const u = new URL(raw);
      if (u.protocol !== "http:" && u.protocol !== "https:") return false;
      const h = u.hostname.toLowerCase();
      if (AUTH_HOST_RE.test(h) || AUTH_DOMAIN_RE.test(h)) return true;
      if (AUTH_PATH_RE.test(u.pathname) && AUTH_QUERY_RE.test(u.search)) return true;
    } catch {}
    return false;
  }

  function hostsMatch(homeHost, targetUrl, mode) {
    if (!homeHost) return true;
    const unwrapped = unwrapLinkShim(targetUrl);
    const checkUrl = unwrapped || targetUrl;
    const targetHost = normalizeHost(checkUrl);
    if (!targetHost) return false;
    if (mode === "domain") return registrableDomain(targetHost) === registrableDomain(homeHost);
    return targetHost === homeHost;
  }

  async function savePinnedMap() {
    await browser.storage.session.set({ flowPinnedMap: pinnedMap }).catch(() => {});
  }

  async function savePinnedHome(host, url) {
    if (!host || !url || !/^https?:\/\//i.test(url)) return;
    pinnedHomes[host] = url;
    const keys = Object.keys(pinnedHomes);
    if (keys.length > 100) delete pinnedHomes[keys[0]];
    await browser.storage.local.set({ flowPinnedHomes: pinnedHomes }).catch(() => {});
  }

  async function ensureLoaded() {
    if (loadedPromise) return loadedPromise;
    loadedPromise = (async () => {
      const [sess, loc] = await Promise.all([
        browser.storage.session.get({ flowPinnedMap: {} }).catch(() => ({ flowPinnedMap: {} })),
        flowStorageGet("flowPinnedHomes"),
      ]);
      pinnedMap = (sess && sess.flowPinnedMap && typeof sess.flowPinnedMap === "object") ? { ...sess.flowPinnedMap } : {};
      pinnedHomes = (loc && loc.flowPinnedHomes && typeof loc.flowPinnedHomes === "object") ? { ...loc.flowPinnedHomes } : {};
      await reconcilePinnedTabs();
    })();
    return loadedPromise;
  }

  async function notifyTabPinnedState(tabId, entry) {
    await ready;
    const on = !!(S && S.modules && S.modules.pinned);
    const cfg = (S && S.pinned) || FLOW_DEFAULTS.pinned;
    browser.tabs.sendMessage(tabId, {
      type: "flow-pinned-state",
      active: !!(on && entry && entry.homeHost),
      homeHost: entry ? entry.homeHost : "",
      homeUrl: entry ? entry.homeUrl : "",
      mode: cfg.mode || "host",
      allowAuth: cfg.allowAuth !== false,
    }, { frameId: 0 }).catch(() => {});
  }

  async function reconcilePinnedTabs() {
    const pinned = await browser.tabs.query({ pinned: true }).catch(() => []);
    const liveIds = new Set();
    let changed = false;

    for (const tab of pinned) {
      const key = String(tab.id);
      liveIds.add(key);
      const url = tab.url || tab.pendingUrl || "";
      const host = normalizeHost(url);
      const prev = pinnedMap[key];

      if (prev) {
        if (prev.windowId !== tab.windowId || prev.index !== tab.index || prev.discarded !== !!tab.discarded) {
          prev.windowId = tab.windowId;
          prev.index = tab.index;
          prev.discarded = !!tab.discarded;
          changed = true;
        }
        if (tab.title && prev.title !== tab.title) { prev.title = tab.title; changed = true; }
        if (tab.favIconUrl && prev.fav !== tab.favIconUrl) { prev.fav = tab.favIconUrl; changed = true; }
        if (!prev.homeHost && host) {
          prev.homeHost = host;
          prev.homeUrl = pinnedHomes[host] || url;
          prev.lastUrl = url;
          changed = true;
        }
      } else {
        const savedHome = host && pinnedHomes[host] && normalizeHost(pinnedHomes[host]) === host ? pinnedHomes[host] : "";
        pinnedMap[key] = {
          homeUrl: savedHome || url,
          homeHost: host,
          lastUrl: url,
          windowId: tab.windowId,
          index: tab.index,
          title: tab.title || "",
          fav: tab.favIconUrl || "",
          discarded: !!tab.discarded,
          pinnedAt: Date.now(),
        };
        if (host && url && !savedHome) await savePinnedHome(host, url);
        changed = true;
      }
    }

    for (const key of Object.keys(pinnedMap)) {
      if (!liveIds.has(key) && !restoringMap.has(Number(key))) {
        delete pinnedMap[key];
        changed = true;
      }
    }

    if (changed) await savePinnedMap();
  }

  async function broadcastAllPinnedStates() {
    await ensureLoaded();
    const tabs = await browser.tabs.query({ pinned: true }).catch(() => []);
    for (const t of tabs) {
      if (!t.discarded) notifyTabPinnedState(t.id, pinnedMap[String(t.id)]);
    }
  }

  /* ====================================================================
     Core Host-Lock Intercept
     ==================================================================== */
  async function handleNavigationAttempt(tabId, rawUrl, { transitionType = "", source = "nav" } = {}) {
    await ready;
    await ensureLoaded();
    if (!S || !S.modules || !S.modules.pinned) return;
    if (!rawUrl || IGNORE_URL_RE.test(rawUrl) || !EXTERNAL_SCHEMES.test(rawUrl)) return;

    const key = String(tabId);
    const entry = pinnedMap[key];
    if (!entry) return;

    const cfg = { ...FLOW_DEFAULTS.pinned, ...(S.pinned || {}) };
    const mode = cfg.mode === "domain" ? "domain" : "host";

    // First real URL on a newly-pinned blank tab -> initialize its lock
    if (!entry.homeHost) {
      const h = normalizeHost(rawUrl);
      if (h) {
        entry.homeHost = h;
        entry.homeUrl = rawUrl;
        entry.lastUrl = rawUrl;
        await savePinnedMap();
        await savePinnedHome(h, rawUrl);
        notifyTabPinnedState(tabId, entry);
      }
      return;
    }

    // Check if this is our own snap-back restore navigation or an HSTS/duplicate event during snap-back
    const guard = restoringMap.get(tabId);
    if (guard && Date.now() - guard.at < 2000) {
      if (rawUrl === guard.restoreUrl || hostsMatch(entry.homeHost, rawUrl, mode)) {
        return;
      }
      // Duplicate or HSTS-redirected event for the exact cross-host navigation we just intercepted
      if (guard.restoreUrl && guard.restoreUrl !== rawUrl && source !== "click") {
        browser.tabs.update(tabId, { url: guard.restoreUrl }).catch(() => {});
      }
      return;
    }

    // Same host/domain (and not an outbound link shim) -> stay in pinned tab & update lastUrl!
    if (hostsMatch(entry.homeHost, rawUrl, mode)) {
      if (!isLinkShimUrl(rawUrl) && normalizeHost(rawUrl)) {
        entry.lastUrl = rawUrl;
        await savePinnedMap();
      }
      return;
    }

    // Allow OAuth / SSO login flows (unless user explicitly typed it in address bar)
    if (cfg.allowAuth !== false && isAuthUrl(rawUrl, transitionType)) {
      return;
    }

    // Prevent concurrent onBeforeNavigate + tabs.onUpdated from spawning duplicate tabs
    if (inflightNav.has(tabId)) return;
    inflightNav.add(tabId);
    try {
      // Verify tab is genuinely still pinned before redirecting
      const tab = await browser.tabs.get(tabId).catch(() => null);
      if (!tab || !tab.pinned) {
        delete pinnedMap[key];
        await savePinnedMap();
        return;
      }

      // Loop breaker: if a pinned site forcibly redirects repeatedly to the exact same host
      // right after pinning/restoring, prevent infinite tab spawning
      const openUrl = unwrapLinkShim(rawUrl) || rawUrl;
      const openHost = normalizeHost(openUrl);
      const now = Date.now();
      const rc = redirectCount.get(tabId);
      if (rc && rc.host === openHost && now - rc.at < 4500) {
        rc.count++;
        rc.at = now;
        if (rc.count > 2) {
          // Site is forcibly redirecting (e.g. twitter.com -> x.com) — stop looping
          return;
        }
      } else {
        redirectCount.set(tabId, { host: openHost, count: 1, at: now });
      }

      const restoreUrl = (cfg.resetToHome && entry.homeUrl)
        ? entry.homeUrl
        : (entry.lastUrl || entry.homeUrl);

      restoringMap.set(tabId, { openUrl, targetUrl: rawUrl, restoreUrl, at: now });
      setTimeout(() => {
        const cur = restoringMap.get(tabId);
        if (cur && cur.at === now) restoringMap.delete(tabId);
      }, 2500);

      // 1. Open target URL in a brand-new active tab right after pinned tabs
      const allInWin = await browser.tabs.query({ windowId: tab.windowId }).catch(() => []);
      const firstUnpinned = allInWin.findIndex((x) => !x.pinned);
      const createOpts = {
        url: openUrl,
        windowId: tab.windowId,
        active: true,
        openerTabId: tabId,
      };
      if (firstUnpinned >= 0) createOpts.index = firstUnpinned;
      await browser.tabs.create(createOpts).catch(() => {});

      // 2. Snap the pinned tab cleanly back to its site (aborting in-flight cross-host navigation)
      if (restoreUrl && restoreUrl !== rawUrl && source !== "click") {
        await browser.tabs.update(tabId, { url: restoreUrl }).catch(() => {});
      }
    } finally {
      inflightNav.delete(tabId);
    }
  }

  /* ====================================================================
     Hibernation (Discard) & Reset Helpers
     ==================================================================== */
  async function hibernateTab(tabId) {
    const tab = await browser.tabs.get(tabId).catch(() => null);
    if (!tab) return { ok: false, error: "not-found" };
    if (tab.discarded) return { ok: true, already: true };

    // Chromium can only discard inactive tabs -> switch focus away first cleanly
    if (tab.active) {
      const peers = await browser.tabs.query({ windowId: tab.windowId }).catch(() => []);
      const candidate = peers.find((t) => t.id !== tabId && !t.discarded && !t.pinned)
        || peers.find((t) => t.id !== tabId && !t.discarded)
        || peers.find((t) => t.id !== tabId);
      if (candidate) {
        await browser.tabs.update(candidate.id, { active: true }).catch(() => {});
      } else {
        await browser.tabs.create({ windowId: tab.windowId, active: true }).catch(() => {});
      }
    }

    const oldKey = String(tabId);
    const savedEntry = pinnedMap[oldKey] ? { ...pinnedMap[oldKey] } : null;
    const discardedTab = await browser.tabs.discard(tabId).catch(() => null);
    if (!discardedTab) return { ok: false, error: "discard-failed" };

    // Handle Chromium builds where discard assigns a new tab ID
    if (savedEntry) {
      savedEntry.discarded = true;
      if (discardedTab.id !== tabId) {
        replacedIds.add(tabId);
        delete pinnedMap[oldKey];
        pinnedMap[String(discardedTab.id)] = savedEntry;
        setTimeout(() => replacedIds.delete(tabId), 5000);
      } else {
        pinnedMap[oldKey] = savedEntry;
      }
      await savePinnedMap();
    }
    return { ok: true, tabId: discardedTab.id };
  }

  async function hibernateInactivePinned(windowId) {
    const query = { pinned: true, active: false, discarded: false };
    if (windowId !== undefined) query.windowId = windowId;
    const tabs = await browser.tabs.query(query).catch(() => []);
    let count = 0;
    for (const t of tabs) {
      if (t.audible) continue;
      const res = await hibernateTab(t.id);
      if (res && res.ok) count++;
    }
    return { ok: true, count };
  }

  async function resetPinnedTab(tabId) {
    await ensureLoaded();
    const entry = pinnedMap[String(tabId)];
    if (!entry || !entry.homeUrl) return { ok: false };
    entry.lastUrl = entry.homeUrl;
    await savePinnedMap();
    await browser.tabs.update(tabId, { url: entry.homeUrl }).catch(() => {});
    return { ok: true };
  }

  async function setCurrentAsHome(tabId) {
    await ensureLoaded();
    const tab = await browser.tabs.get(tabId).catch(() => null);
    if (!tab || !tab.pinned || !tab.url) return { ok: false };
    const host = normalizeHost(tab.url);
    if (!host) return { ok: false };
    pinnedMap[String(tabId)] = {
      ...(pinnedMap[String(tabId)] || {}),
      homeUrl: tab.url,
      homeHost: host,
      lastUrl: tab.url,
      windowId: tab.windowId,
      index: tab.index,
      title: tab.title || "",
      fav: tab.favIconUrl || "",
      discarded: !!tab.discarded,
      pinnedAt: Date.now(),
    };
    await savePinnedMap();
    await savePinnedHome(host, tab.url);
    notifyTabPinnedState(tabId, pinnedMap[String(tabId)]);
    return { ok: true, homeHost: host, homeUrl: tab.url };
  }

  /* ====================================================================
     Top-Level Event Listeners (MV3 Service Worker safe)
     ==================================================================== */
  if (browser.webNavigation) {
    browser.webNavigation.onBeforeNavigate.addListener((d) => {
      if (d.frameId !== 0) return;
      handleNavigationAttempt(d.tabId, d.url, { source: "beforeNav" });
    });

    browser.webNavigation.onCommitted.addListener(async (d) => {
      if (d.frameId !== 0) return;
      await ready;
      await ensureLoaded();
      if (!S || !S.modules || !S.modules.pinned) return;

      const key = String(d.tabId);
      const entry = pinnedMap[key];
      if (!entry) return;

      const qualifiers = d.transitionQualifiers || [];
      // Canonical server redirect right after pinning (e.g. twitter.com -> x.com) -> adopt final host
      if (qualifiers.includes("server_redirect") && Date.now() - (entry.pinnedAt || 0) < 4000) {
        const h = normalizeHost(d.url);
        if (h && h !== entry.homeHost && !isAuthUrl(d.url, d.transitionType) && !isLinkShimUrl(d.url)) {
          entry.homeHost = h;
          entry.homeUrl = d.url;
          entry.lastUrl = d.url;
          await savePinnedMap();
          await savePinnedHome(h, d.url);
          notifyTabPinnedState(d.tabId, entry);
          return;
        }
      }

      handleNavigationAttempt(d.tabId, d.url, { transitionType: d.transitionType, source: "committed" });
    });

    browser.webNavigation.onHistoryStateUpdated.addListener(async (d) => {
      if (d.frameId !== 0) return;
      await ensureLoaded();
      const entry = pinnedMap[String(d.tabId)];
      if (!entry || !S || !S.modules || !S.modules.pinned) return;
      const mode = (S.pinned && S.pinned.mode === "domain") ? "domain" : "host";
      if (hostsMatch(entry.homeHost, d.url, mode) && !isLinkShimUrl(d.url)) {
        entry.lastUrl = d.url;
        await savePinnedMap();
      }
    });
  }

  browser.tabs.onUpdated.addListener(async (tabId, info, tab) => {
    await ready;
    await ensureLoaded();
    const key = String(tabId);

    // Track pin / unpin transitions immediately
    if (info.pinned === true) {
      const url = tab.url || tab.pendingUrl || "";
      const host = normalizeHost(url);
      pinnedMap[key] = {
        homeUrl: url,
        homeHost: host,
        lastUrl: url,
        windowId: tab.windowId,
        index: tab.index,
        title: tab.title || "",
        fav: tab.favIconUrl || "",
        discarded: !!tab.discarded,
        pinnedAt: Date.now(),
      };
      await savePinnedMap();
      if (host && url) await savePinnedHome(host, url);
      if (!tab.discarded) notifyTabPinnedState(tabId, pinnedMap[key]);
      return;
    }

    if (info.pinned === false) {
      delete pinnedMap[key];
      restoringMap.delete(tabId);
      redirectCount.delete(tabId);
      await savePinnedMap();
      if (!tab.discarded) notifyTabPinnedState(tabId, null);
      return;
    }

    if (!tab.pinned) return;

    // Hibernation state updates (NEVER wake discarded tabs!)
    if (info.discarded !== undefined && pinnedMap[key]) {
      pinnedMap[key].discarded = !!info.discarded;
      await savePinnedMap();
      return;
    }

    if (tab.discarded) return;

    if (pinnedMap[key]) {
      if (info.title) pinnedMap[key].title = info.title;
      if (info.favIconUrl) pinnedMap[key].fav = info.favIconUrl;
      pinnedMap[key].windowId = tab.windowId;
      pinnedMap[key].index = tab.index;
    }

    if (info.url) {
      await handleNavigationAttempt(tabId, info.url, { source: "tabsUpdated" });
    }

    if (info.status === "complete" && pinnedMap[key]) {
      notifyTabPinnedState(tabId, pinnedMap[key]);
    }
  });

  browser.tabs.onMoved.addListener(async (tabId, moveInfo) => {
    await ensureLoaded();
    const entry = pinnedMap[String(tabId)];
    if (!entry) return;
    entry.index = moveInfo.toIndex;
    entry.windowId = moveInfo.windowId;
    await savePinnedMap();
  });

  browser.tabs.onAttached.addListener(async (tabId, attachInfo) => {
    await ensureLoaded();
    const entry = pinnedMap[String(tabId)];
    if (!entry) return;
    entry.windowId = attachInfo.newWindowId;
    entry.index = attachInfo.newPosition;
    await savePinnedMap();
  });

  // Seamless migration when Chromium/Vivaldi hibernates (discards) a pinned tab and replaces its ID
  browser.tabs.onReplaced.addListener(async (addedTabId, removedTabId) => {
    await ensureLoaded();
    const oldKey = String(removedTabId);
    const entry = pinnedMap[oldKey];
    if (!entry) return;
    replacedIds.add(removedTabId);
    pinnedMap[String(addedTabId)] = { ...entry };
    delete pinnedMap[oldKey];
    await savePinnedMap();
    setTimeout(() => replacedIds.delete(removedTabId), 5000);
  });

  // Protect pinned tabs from accidental closing (only closable after unpinning!)
  browser.tabs.onRemoved.addListener(async (tabId, removeInfo) => {
    await ready;
    await ensureLoaded();
    const key = String(tabId);
    const entry = pinnedMap[key];
    if (!entry) return;

    delete pinnedMap[key];
    restoringMap.delete(tabId);
    redirectCount.delete(tabId);

    // Allow clean close when the whole window closes, when hibernated/replaced, or when protection is off
    if (removeInfo.isWindowClosing || replacedIds.has(tabId)) {
      replacedIds.delete(tabId);
      await savePinnedMap();
      return;
    }
    if (!S || !S.modules || !S.modules.pinned || (S.pinned && S.pinned.preventClose === false)) {
      await savePinnedMap();
      return;
    }

    // Double-check the window still exists
    const win = await browser.windows.get(removeInfo.windowId).catch(() => null);
    if (!win) {
      await savePinnedMap();
      return;
    }

    const restoreUrl = entry.lastUrl || entry.homeUrl;
    if (!restoreUrl) {
      await savePinnedMap();
      return;
    }

    try {
      const recreated = await browser.tabs.create({
        windowId: removeInfo.windowId,
        index: Math.max(0, entry.index || 0),
        url: restoreUrl,
        pinned: true,
        active: false,
      });
      pinnedMap[String(recreated.id)] = {
        ...entry,
        windowId: recreated.windowId,
        index: recreated.index,
        discarded: false,
        pinnedAt: Date.now(),
      };
      await savePinnedMap();
      // If it was hibernated before closing, keep it lightweight
      if (entry.discarded) {
        setTimeout(() => hibernateTab(recreated.id).catch(() => {}), 900);
      }
      if (typeof toast === "function") toast(T("pinProtectedToast"));
    } catch {
      await savePinnedMap();
    }
  });

  browser.storage.onChanged.addListener((c) => {
    if (c.modules || c.pinned) broadcastAllPinnedStates();
  });

  browser.runtime.onStartup.addListener(() => { ensureLoaded().then(reconcilePinnedTabs); });
  browser.runtime.onInstalled.addListener(() => { ensureLoaded().then(reconcilePinnedTabs); });

  /* ====================================================================
     Messaging API (for content.js, menu.js, options.js & background.js)
     ==================================================================== */
  const PIN_MSGS = new Set([
    "flow-pinned-info",
    "flow-pinned-open-new",
    "flow-pinned-list",
    "flow-pinned-hibernate",
    "flow-pinned-hibernate-all",
    "flow-pinned-reset",
    "flow-pinned-set-home",
  ]);

  browser.runtime.onMessage.addListener((msg, sender) => {
    if (!msg || !PIN_MSGS.has(msg.type)) return;
    return handlePinnedMsg(msg, sender);
  });

  async function handlePinnedMsg(msg, sender) {
    await ready;
    await ensureLoaded();

    if (msg.type === "flow-pinned-info") {
      const tabId = msg.tabId || (sender.tab && sender.tab.id);
      if (!tabId) return { active: false };
      const tab = await browser.tabs.get(tabId).catch(() => null);
      if (!tab || !tab.pinned) return { active: false, pinned: false };
      if (!pinnedMap[String(tabId)]) await reconcilePinnedTabs();
      const entry = pinnedMap[String(tabId)];
      const cfg = { ...FLOW_DEFAULTS.pinned, ...(S.pinned || {}) };
      return {
        active: !!(S.modules.pinned && entry && entry.homeHost),
        pinned: true,
        discarded: !!tab.discarded,
        homeHost: entry ? entry.homeHost : normalizeHost(tab.url),
        homeUrl: entry ? entry.homeUrl : tab.url,
        mode: cfg.mode || "host",
        allowAuth: cfg.allowAuth !== false,
      };
    }

    if (msg.type === "flow-pinned-open-new") {
      const tabId = sender.tab && sender.tab.id;
      if (!tabId || !msg.url) return { ok: false };
      await handleNavigationAttempt(tabId, msg.url, { source: "click" });
      return { ok: true };
    }

    if (msg.type === "flow-pinned-list") {
      await reconcilePinnedTabs();
      const tabs = await browser.tabs.query({ pinned: true }).catch(() => []);
      return tabs.map((t) => {
        const entry = pinnedMap[String(t.id)] || {};
        return {
          tabId: t.id,
          windowId: t.windowId,
          active: !!t.active,
          discarded: !!t.discarded,
          audible: !!t.audible,
          title: t.title || entry.title || flowHost(t.url) || t.url,
          url: t.url || "",
          fav: /^https?:/.test(t.favIconUrl || "") ? t.favIconUrl : (entry.fav || ""),
          homeUrl: entry.homeUrl || t.url || "",
          homeHost: entry.homeHost || normalizeHost(t.url),
        };
      });
    }

    if (msg.type === "flow-pinned-hibernate") {
      return hibernateTab(msg.tabId || (sender.tab && sender.tab.id));
    }

    if (msg.type === "flow-pinned-hibernate-all") {
      return hibernateInactivePinned(msg.windowId);
    }

    if (msg.type === "flow-pinned-reset") {
      return resetPinnedTab(msg.tabId || (sender.tab && sender.tab.id));
    }

    if (msg.type === "flow-pinned-set-home") {
      return setCurrentAsHome(msg.tabId || (sender.tab && sender.tab.id));
    }
  }

  // Expose helpers for background.js commands
  globalThis.flowPinnedApi = {
    hibernateTab,
    hibernateInactivePinned,
    resetPinnedTab,
    setCurrentAsHome,
    reconcilePinnedTabs,
  };

  ensureLoaded();
})();
