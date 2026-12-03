/* =====================================================================
   Windrad Flow – shared settings, texts and helpers
   (used by the background, the command bar and the settings page)
   ===================================================================== */
(() => {
"use strict";
if (globalThis.__windradFlowShared) return;
globalThis.__windradFlowShared = true;

// Firefox or a Chromium browser (Brave, Chrome, Edge …)?
const FLOW_IS_FIREFOX = !!(globalThis.browser && browser.runtime && browser.runtime.getBrowserInfo);

const FLOW_DEFAULTS = {
  lang: "en",
  color1: "#ff7a95",
  color2: "#4fe3e0",
  theme: "windrad",                         // chosen theme (built-in key or own theme id)
  customThemes: [],                         // [{ id, name, stops[4], accent, second, text, panel }]
  modules: { palette: true, startpage: false, archive: false, spaces: false, player: false, notes: false, boosts: false, youtube: false, ytmusic: true, instagram: true, volume: false, pinned: true },
  instagram: { showBar: "hover", speed: true, seekKeys: true },
  pinned: { mode: "host", preventClose: true, allowAuth: true, resetToHome: false },
  archive: {
    hours: 12,                              // close tabs not used for this long
    keepAudible: true,                      // never archive tabs that play sound
    exclude: [],                            // domains that are never archived
    max: 300,                               // entries kept in the archive
  },
  spaces: [],                               // [{ id, name, emoji, color, container }]
  spacesAdvanced: false,                    // show the container option
  player: { position: "left", style: "minimal", colors: "theme", glass: true, video: true, videoMode: "pip" },   // style: minimal | standard · colors: theme | cover | palette key
  notesOpts: { autoOpen: false },           // open the note automatically on pages that have one             // left (next to vertical tabs) | right
  palette: {
    openIn: "newtab",                       // newtab | current
    sources: { tabs: true, bookmarks: true, history: true },
    engine: "https://www.google.com/search?q=%s",
  },
};

const FLOW_I18N = {
  en: {
    placeholder: "Search tabs, bookmarks, history or type > for commands",
    secTabs: "Open tabs", secCommands: "Commands", secBookmarks: "Bookmarks", secHistory: "History", secWeb: "Web",
    switchTo: "Switch to tab", open: "Open", run: "Run",
    searchFor: "Search “{q}”", openUrl: "Open {q}",
    hintMove: "navigate", hintOpen: "open", hintNewTab: "other tab mode", hintClose: "close", hintCommands: "commands",
    noResults: "Nothing found",
    // commands
    c_newTab: "New tab", c_newWindow: "New window", c_privateWindow: "New private window",
    c_closeTab: "Close tab", c_reopen: "Reopen closed tab", c_duplicate: "Duplicate tab",
    c_pin: "Pin / unpin tab", c_mute: "Mute / unmute tab", c_reload: "Reload tab",
    c_copyLink: "Copy link", c_moveWindow: "Move tab to new window", c_closeOthers: "Close other tabs",
    c_unloadOthers: "Unload other tabs (free memory)", c_bookmark: "Bookmark this page",
    c_reader: "Toggle reader view", c_settings: "Windrad Flow settings",
    copied: "Link copied",
    // settings page
    settingsTitle: "Windrad Flow – Settings", general: "General", language: "Language",
    colors: "Colors", color1: "Color 1", color2: "Color 2", resetColors: "Reset to pink / teal",
    modules: "Modules", modulesHint: "Switch every part on or off. Switched-off modules don't run at all.",
    m_palette: "Command bar", m_archive: "Auto-archive tabs", m_spaces: "Spaces", m_player: "Mini player",
    m_notes: "Notes per page", m_boosts: "Boosts", soon: "coming soon",
    paletteTitle: "Command bar", shortcut: "Shortcut", reset: "Reset", pressKeys: "Press keys …",
    shortcutSaved: "Shortcut saved.", shortcutInvalid: "Use Ctrl or Alt plus a key, e.g. Ctrl+Shift+Space.",
    shortcutConflict: "{key} is also used by Firefox. It may not work there – better pick another one.",
    openIn: "Open results in", openNew: "New tab", openCurrent: "Current tab",
    openInHint: "Hold Shift while pressing Enter to use the other option.",
    sources: "Search in", s_tabs: "Open tabs", s_bookmarks: "Bookmarks", s_history: "History",
    engine: "Search engine",
    paletteHint: "Also opens with a click on the Windrad Flow icon in the toolbar.",
    backup: "Backup", backupHint: "Saves all Windrad Flow settings to a file.",
    export: "Export", import: "Import", imported: "Backup imported.", importFailed: "This file is not a valid backup.",
    saved: "Saved", version: "Version {v}",
    // archive
    secArchive: "Archive", restore: "Restore", archivedAgo: "archived {t}",
    c_archiveNow: "Archive this tab", c_openArchive: "Open archive",
    archiveTitle: "Auto-archive", archiveAfter: "Archive tabs not used for",
    h1: "1 hour", h3: "3 hours", h6: "6 hours", h12: "12 hours", h24: "1 day", h48: "2 days", h168: "1 week",
    keepAudible: "Never archive tabs that play sound",
    archiveRules: "Pinned tabs, the active tab and the last tab of a window are never archived.",
    exclude: "Never archive these sites", excludeHint: "One domain per line, e.g. youtube.com",
    archiveList: "Archived tabs", archiveEmpty: "Nothing archived yet.", clearArchive: "Clear archive",
    confirmClear: "Delete all archived tabs?", remove: "Remove",
    justNow: "just now", minAgo: "{n} min ago", hAgo: "{n} h ago", dAgo: "{n} d ago",
    // spaces
    secSpaces: "Spaces", switchSpace: "Switch", currentSpace: "current",
    c_newSpace: "New space", c_nextSpace: "Next space", c_prevSpace: "Previous space",
    c_moveTo: "Move tab to “{name}”",
    spacesTitle: "Spaces", spacesHint: "Each space has its own tabs. Switching hides the tabs of the other spaces. Pinned tabs stay visible everywhere.",
    addSpace: "Add space", spaceName: "Name", container: "Container", noContainer: "No container",
    deleteSpace: "Delete space", confirmDeleteSpace: "Delete “{name}”? Its tabs move to “{first}”.",
    newSpaceName: "New space", homeSpace: "Home",
    moveUp: "Move up", moveDown: "Move down",
    playerTitle: "Mini player", playerHint: "While a tab plays sound and you're on another tab, a small player appears in the bottom corner. It doesn't show on about: pages and other extensions' pages.",
    playerPos: "Position", posRight: "Bottom right", posLeft: "Bottom left",
    plStyle: "Look", plTiny: "Tiny (Zen)", plMinimal: "Minimal", plStandard: "With cover",
    plColors: "Colors", plTheme: "My Flow colors", plCover: "Adaptive – from the cover", plColorsHint: "Adaptive takes the colors of the cover / thumbnail of what's playing.",
    plVideo: "Video window for YouTube", plVideoHint: "▣ in the player opens the YouTube video in a small window showing only the video – logged in, with uBlock and all your extensions, right-click + wheel volume included. Drag and resize it like any window; the mini player controls it. Close it and the YouTube tab continues at the same spot.",
    plVideoMode: "Video window as", plPip: "Picture-in-picture (always on top)", plWin: "Firefox window",
    plVideoModeHint: "Picture-in-picture (Firefox 151+) moves the real YouTube video into an always-on-top window – logged in, uBlock, everything. Firefox only opens it after a click in the YouTube tab, so ▣ takes you there for one click and brings you back. Also: the new button in YouTube's player bar. Firefox window: small window with the YouTube page, not always on top.",
    plDragHint: "Drag the player anywhere on the page – it remembers the spot.", plResetPos: "Put the player back in the corner",
    plPipTitle: "Watch the video in a small window", plPipHint: "Firefox has this built in: Picture-in-Picture. The video floats above everything, can be dragged and resized. On the video tab press Ctrl + Shift + ] – or let it open by itself when you switch tabs: about:config → media.videocontrols.picture-in-picture.enable-when-switching-tabs.enabled = true (if your Firefox has this entry).",
    changeShortcut: "Change", shortcutChromium: "In Chromium browsers shortcuts are changed on the browser's own page – click to open it.",
    shortcutsTitle: "Keyboard shortcuts", shortcutsHint: "Click a shortcut and press the new keys. Esc cancels, ↺ resets it.",
    cmdMenu: "Open the Windrad Flow menu", cmdCopyUrlT: "Copy the page address",
    theme: "Theme", chooseTheme: "Choose theme…", themeHint: "A theme sets Color 1 and Color 2 everywhere – in Flow, on your start page and (with “My theme”) on YouTube.",
    themesTitle: "Themes", builtIn: "Built-in", yourThemes: "Your themes", newTheme: "New theme", editTheme: "Edit theme",
    themeName: "Name", tAccent: "Color 1 (accent)", tSecond: "Color 2", tText: "Text", tStops: "Background gradient",
    save: "Save", cancel: "Cancel", close: "Close", y_myTheme: "My theme", deleteTheme: "Delete theme",
    moduleOn: "Module on", moduleOff: "This module is off. Switch it on to use it.", navOff: "off",
    c_youtube: "YouTube settings", c_ytmusic: "YouTube Music settings", m_youtube: "YouTube", m_ytmusic: "YouTube Music", m_volume: "Volume control",
    ytPlayback: "Playback", y_quality: "Always play in", y_qAuto: "Automatic (YouTube decides)",
    y_qHint: "If a video doesn't have that quality, the highest one below it is used (e.g. 4K → 1080p).",
    y_startVol: "Start every video with the same volume", y_startVolHint: "Applies when a video opens – change it during the video as you like, the next one starts at this volume again.",
    y_wheel: "Right mouse button + wheel changes the volume", y_step: "Step per wheel notch",
    y_wheelHint: "Hold the right mouse button anywhere on YouTube and scroll. With the module “Volume control” you can go above 100 %.",
    volTitle: "Volume control", volHint: "Boost or lower any tab up to 600 % — including Spotify, Netflix, SoundCloud and embedded players — with an optional soft limiter to prevent distortion.",
    volRemember: "Remember the volume per website", volLimiter: "Soft limiter (prevents clipping above 100 %)",
    volLimiterHint: "Gently tames peaks when boosting loudly so audio stays clean and clear.",
    volMax: "Maximum boost", volActiveTabs: "Currently boosted tabs", volNoneActive: "No tabs are boosted right now.",
    volModeTab: "Tab boost", volModeDom: "Direct", volBoostTag: "BOOST", volForceTab: "Force tab boost (for iframes / web audio)",
    volReelsWheel: "Right mouse button + wheel on Instagram & Facebook Reels",
    volReelsWheelHint: "Hold the right mouse button over any Instagram or Facebook Reel / video and scroll to adjust volume (up to 600 % with boost).",
    volReelsStep: "Step per wheel notch (Reels)",
    volume: "Volume", volLimited: "Uses Tab Boost for protected media.", volReset: "Reset to 100 %",
    m_startpage: "Start page (New tab)", startpageTitle: "Start page",
    startpageHint: "Optionally replace the browser's new tab page with Windrad Start (clock, quick links, notes, to-do, synced theme).",
    startpageOffNote: "When switched off, your browser uses its own native new tab page without any redirect.",
    startpageOpen: "Open Windrad start page", c_openStartpage: "Open Windrad start page",
    m_instagram: "Instagram Timeline", igTitle: "Instagram Timeline",
    igHint: "Adds a floating theme-glass video timeline with scrubber, timecode, speed control and arrow-key seeking to Instagram Reels and feed videos.",
    igDisplay: "Timeline visibility", igHover: "Show on hover / interaction", igAlways: "Always visible",
    igSpeed: "Show playback speed button (0.5× – 2×)", igSeekKeys: "Arrow keys ← / → seek ±5 seconds",
    copyCleaned: "Clean",
    m_pinned: "Pinned Tabs (Host Lock)", pinnedTitle: "Pinned Tabs",
    pinnedHint: "Keeps pinned tabs locked to their host: browsing on the same host stays in the tab, while leaving the host (links, bookmarks or Ctrl + L search) opens a new tab automatically.",
    pinMode: "Lock scope", pinModeHost: "Same host (e.g. facebook.com)", pinModeDomain: "Same domain (incl. subdomains)",
    pinModeHint: "Same host keeps mail.google.com separate from google.com searches. Same domain allows all subdomains in one pinned tab.",
    pinPreventClose: "Prevent closing pinned tabs (auto-restore unless unpinned)",
    pinPreventCloseHint: "Pinned tabs cannot be closed accidentally — unpin first to close them. Hibernating (discarding) still works normally.",
    pinAllowAuth: "Allow login & SSO redirects inside pinned tabs",
    pinAllowAuthHint: "Lets OAuth/login pages (Google, Microsoft, Apple, SSO) sign you in without opening a separate tab.",
    pinResetHome: "Reset pinned tab to its initial URL when leaving the host",
    pinActiveList: "Currently pinned tabs", pinEmpty: "No pinned tabs open right now.",
    pinHibernateAll: "Hibernate inactive pinned tabs", pinHibernate: "Hibernate", pinHibernated: "Hibernated",
    pinReset: "Home URL", pinSetHome: "Set current as home", pinLockedTo: "Locked to {host}",
    pinProtectedToast: "Pinned tab protected — unpin first to close",
    c_hibernateTab: "Hibernate this tab (free memory)", c_hibernatePinned: "Hibernate inactive pinned tabs", c_resetPinned: "Return pinned tab to home URL",
    pa_hibernate: "Hibernate", pa_pinHome: "Home",
    ytTitle: "YouTube", ytHint: "Changes apply immediately to open YouTube tabs (music.youtube.com has its own settings).",
    ytHide: "Hide", y_shorts: "Shorts (feed, sidebar, search, channel tab)", y_redirect: "Open Shorts as normal videos",
    y_comments: "Comments", y_related: "Recommendations next to the video", y_home: "Home page feed",
    y_chips: "Category chips (All, Music, Gaming …)", y_endcards: "End screens and info cards in the video",
    y_merch: "Merch and ticket shelves", y_chat: "Live chat", y_chatTheater: "Then play live streams in theater mode",
    ytDesign: "Design", y_colors: "Own colors (YouTube)", y_preset: "Palette", y_custom: "Custom",
    y_gradient: "Background like my theme (gradient)", y_glass: "Glassmorphism blur for bars and menus",
    ytmTitle: "YouTube Music", ytmHint: "Dedicated glassmorphism design and playback controls for music.youtube.com — completely independent from regular YouTube.",
    ytmDesign: "Glassmorphism Design", ym_colors: "Enable YouTube Music Glassmorphism theme",
    ym_gradient: "Seamless ambient theme gradient (removes header seam)", ym_glass: "Glassmorphism blur for bars, sidebar & popups",
    ym_blur: "Blur intensity", ym_cards: "Glass cards, chips & rounded album art",
    ym_wheel: "Right mouse button + wheel changes the volume",
    ym_wheelHint: "Hold the right mouse button anywhere on YouTube Music and scroll. With “Volume control” you can go above 100 %.",
    ym_startVol: "Start songs with a fixed volume", ym_startVolHint: "Applied once when YouTube Music loads a track — you can adjust it freely afterwards.",
    pa_ytm: "YT Music",
    yc_accent: "Main color", yc_bg: "Main background", yc_bg2: "Second background", yc_hover: "Hover background",
    yc_text: "Main text", yc_text2: "Dimmer text", yc_shadow: "Shadow",
    c_noteThis: "Note for this page", c_boostThis: "Boost this site", c_toggleDark: "Dark mode for this site on / off",
    darkTitle: "Dark mode", dkDarkness: "Darkness", dkBrightness: "Brightness", dkContrast: "Contrast", dkSepia: "Sepia", dkGray: "Grayscale",
    dkText: "Text color", dkTOriginal: "Original", dkTSoft: "Soft", dkTWhite: "White", dkTWarm: "Warm", dkTAccent: "Color 1", dkTCustom: "Custom",
    dkTCustomColor: "Your text color", dkTextOnDark: "Use the text color on pages that are already dark too", dkReset: "Reset dark mode", dkPreview: "Preview",
    darkAll: "Dark mode on all websites", darkAllHint: "Replaces extensions like Dark Reader. Pages that are already dark stay as they are. Switch it off for single sites in the Boost panel or with “Dark mode for this site on / off”.",
    darkTip: "Tip: Set your browser appearance to “Dark” in Settings – sites with their own dark design then use it automatically, which looks even better.",
    notHere: "The browser doesn't allow this on this page – try it on a normal website.",
    secNotes: "Notes", openNote: "Open note",
    notesTitle: "Notes per page", notesHint: "A note belongs to the whole site or only to one page. Open it with Ctrl + Alt + N, the command bar or the menu.",
    autoOpen: "Open notes automatically when a page has one", notesList: "Your notes", notesEmpty: "No notes yet.",
    boostsTitle: "Boosts", boostsHint: "Change a website the way you like it: hide elements, other font, size, colors, own CSS. Open it from the command bar or the menu on the site.",
    boostsList: "Your boosts", boostsEmpty: "No boosts yet.", zapped: "{n} hidden", custom: "custom",
    confirmDeleteNote: "Delete this note?", confirmDeleteBoost: "Remove the boost for {site}?",
    menuSearch: "Search or run a command …", thisPage: "This page", notOnPage: "Not available on this page",
    allCommands: "All commands", pa_note: "Note", pa_boost: "Boost", pa_dark: "Dark", pa_copy: "Copy link", pa_yt: "YouTube",
    q_newTab: "New tab", q_newWindow: "Window", q_private: "Private", q_reopen: "Reopen", q_duplicate: "Duplicate",
    q_pin: "Pin", q_closeOthers: "Close others", q_unload: "Unload others", nowPlaying: "Now playing", quickActions: "Quick actions",
    openSettings: "Settings", done: "Done", searchHint: "Ctrl + Space opens the floating search on web pages",
    noModulesHint: "Switch on more modules in the settings.",
    newContainer: "+ New container for this space",
    needPrivate: "Allow Windrad Flow in incognito / private windows first (chrome://extensions → Windrad Flow → Details → Allow in Incognito).",
    nothingClosed: "No closed tab to restore.", failed: "Didn't work",
    spaceHome: "Private", spaceStudy: "Study", spaceProjects: "Projects",
    advanced: "Advanced", containerHint: "Optional: a Firefox container per space, e.g. a separate Google account. New empty tabs in that space open in it.",
    spaceShortcuts: "Switch spaces with Ctrl + Alt + ← / → (“Next space” / “Previous space”) (change them in Firefox: about:addons → gear icon → Manage Extension Shortcuts).",
  },
  de: {
    placeholder: "Tabs, Lesezeichen, Verlauf durchsuchen oder > für Befehle",
    secTabs: "Offene Tabs", secCommands: "Befehle", secBookmarks: "Lesezeichen", secHistory: "Verlauf", secWeb: "Web",
    switchTo: "Zum Tab wechseln", open: "Öffnen", run: "Ausführen",
    searchFor: "„{q}“ suchen", openUrl: "{q} öffnen",
    hintMove: "auswählen", hintOpen: "öffnen", hintNewTab: "anderer Tab-Modus", hintClose: "schließen", hintCommands: "Befehle",
    noResults: "Nichts gefunden",
    c_newTab: "Neuer Tab", c_newWindow: "Neues Fenster", c_privateWindow: "Neues privates Fenster",
    c_closeTab: "Tab schließen", c_reopen: "Geschlossenen Tab wiederherstellen", c_duplicate: "Tab duplizieren",
    c_pin: "Tab anheften / lösen", c_mute: "Tab stumm / laut", c_reload: "Tab neu laden",
    c_copyLink: "Link kopieren", c_moveWindow: "Tab in neues Fenster verschieben", c_closeOthers: "Andere Tabs schließen",
    c_unloadOthers: "Andere Tabs entladen (Speicher freigeben)", c_bookmark: "Seite als Lesezeichen speichern",
    c_reader: "Leseansicht an / aus", c_settings: "Windrad-Flow-Einstellungen",
    copied: "Link kopiert",
    settingsTitle: "Windrad Flow – Einstellungen", general: "Allgemein", language: "Sprache",
    colors: "Farben", color1: "Farbe 1", color2: "Farbe 2", resetColors: "Auf Pink / Teal zurücksetzen",
    modules: "Module", modulesHint: "Jeden Teil einzeln an- oder ausschalten. Ausgeschaltete Module laufen gar nicht.",
    m_palette: "Befehlsleiste", m_archive: "Tabs automatisch archivieren", m_spaces: "Spaces", m_player: "Mini-Player",
    m_notes: "Notizen pro Seite", m_boosts: "Boosts", soon: "kommt bald",
    paletteTitle: "Befehlsleiste", shortcut: "Tastenkürzel", reset: "Zurücksetzen", pressKeys: "Tasten drücken …",
    shortcutSaved: "Tastenkürzel gespeichert.", shortcutInvalid: "Nimm Strg oder Alt plus eine Taste, z. B. Strg+Umschalt+Leertaste.",
    shortcutConflict: "{key} nutzt auch Firefox. Dort funktioniert es eventuell nicht – nimm besser ein anderes.",
    openIn: "Ergebnisse öffnen in", openNew: "Neuem Tab", openCurrent: "Aktuellem Tab",
    openInHint: "Mit Umschalt + Enter nimmst du jeweils die andere Variante.",
    sources: "Durchsuchen", s_tabs: "Offene Tabs", s_bookmarks: "Lesezeichen", s_history: "Verlauf",
    engine: "Suchmaschine",
    paletteHint: "Öffnet sich auch mit einem Klick auf das Windrad-Flow-Symbol in der Symbolleiste.",
    backup: "Sicherung", backupHint: "Speichert alle Windrad-Flow-Einstellungen in eine Datei.",
    export: "Exportieren", import: "Importieren", imported: "Sicherung importiert.", importFailed: "Diese Datei ist keine gültige Sicherung.",
    saved: "Gespeichert", version: "Version {v}",
    secArchive: "Archiv", restore: "Wiederherstellen", archivedAgo: "archiviert {t}",
    c_archiveNow: "Diesen Tab archivieren", c_openArchive: "Archiv öffnen",
    archiveTitle: "Automatisch archivieren", archiveAfter: "Tabs archivieren, die nicht benutzt wurden seit",
    h1: "1 Stunde", h3: "3 Stunden", h6: "6 Stunden", h12: "12 Stunden", h24: "1 Tag", h48: "2 Tagen", h168: "1 Woche",
    keepAudible: "Tabs mit Ton nie archivieren",
    archiveRules: "Angeheftete Tabs, der aktive Tab und der letzte Tab eines Fensters werden nie archiviert.",
    exclude: "Diese Seiten nie archivieren", excludeHint: "Eine Domain pro Zeile, z. B. youtube.com",
    archiveList: "Archivierte Tabs", archiveEmpty: "Noch nichts archiviert.", clearArchive: "Archiv leeren",
    confirmClear: "Alle archivierten Tabs löschen?", remove: "Entfernen",
    justNow: "gerade eben", minAgo: "vor {n} Min.", hAgo: "vor {n} Std.", dAgo: "vor {n} T.",
    secSpaces: "Spaces", switchSpace: "Wechseln", currentSpace: "aktuell",
    c_newSpace: "Neuer Space", c_nextSpace: "Nächster Space", c_prevSpace: "Vorheriger Space",
    c_moveTo: "Tab nach „{name}“ verschieben",
    spacesTitle: "Spaces", spacesHint: "Jeder Space hat eigene Tabs. Beim Wechseln werden die Tabs der anderen Spaces ausgeblendet. Angeheftete Tabs bleiben überall sichtbar.",
    addSpace: "Space hinzufügen", spaceName: "Name", container: "Container", noContainer: "Kein Container",
    deleteSpace: "Space löschen", confirmDeleteSpace: "„{name}“ löschen? Seine Tabs wandern nach „{first}“.",
    newSpaceName: "Neuer Space", homeSpace: "Zuhause",
    moveUp: "Nach oben", moveDown: "Nach unten",
    playerTitle: "Mini-Player", playerHint: "Spielt ein Tab Ton ab und du bist auf einem anderen Tab, erscheint unten in der Ecke ein kleiner Player. Auf about:-Seiten und Seiten anderer Erweiterungen ist er nicht zu sehen.",
    playerPos: "Position", posRight: "Unten rechts", posLeft: "Unten links",
    plStyle: "Aussehen", plTiny: "Winzig (Zen)", plMinimal: "Minimal", plStandard: "Mit Cover",
    plColors: "Farben", plTheme: "Meine Flow-Farben", plCover: "Adaptiv – vom Cover", plColorsHint: "Adaptiv nimmt die Farben vom Cover / Vorschaubild dessen, was gerade läuft.",
    plVideo: "Video-Fenster für YouTube", plVideoHint: "▣ im Player öffnet das YouTube-Video in einem kleinen Fenster, das nur das Video zeigt – eingeloggt, mit uBlock und all deinen Erweiterungen, inklusive Rechtsklick + Mausrad für die Lautstärke. Verschieben und Größe ändern wie bei jedem Fenster; der Mini-Player steuert es. Schließt du es, macht der YouTube-Tab an derselben Stelle weiter.",
    plVideoMode: "Video-Fenster als", plPip: "Bild-im-Bild (immer oben)", plWin: "Firefox-Fenster",
    plVideoModeHint: "Bild-im-Bild (ab Firefox 151) verschiebt das echte YouTube-Video in ein Fenster, das immer oben bleibt – eingeloggt, mit uBlock und allem. Firefox öffnet es nur nach einem Klick im YouTube-Tab, deshalb bringt dich ▣ für einen Klick dorthin und danach zurück. Außerdem: der neue Knopf in YouTubes Player-Leiste. Firefox-Fenster: kleines Fenster mit der YouTube-Seite, nicht immer oben.",
    plDragHint: "Zieh den Player an eine beliebige Stelle der Seite – er merkt sich den Platz.", plResetPos: "Player zurück in die Ecke",
    plPipTitle: "Video in einem kleinen Fenster sehen", plPipHint: "Das kann Firefox schon selbst: Bild-im-Bild. Das Video schwebt über allem, lässt sich verschieben und in der Größe ändern. Auf dem Video-Tab Strg + Umschalt + ] drücken – oder es beim Tab-Wechsel automatisch öffnen lassen: about:config → media.videocontrols.picture-in-picture.enable-when-switching-tabs.enabled = true (falls es den Eintrag bei dir gibt).",
    changeShortcut: "Ändern", shortcutChromium: "In Chromium-Browsern änderst du Kürzel auf der eigenen Seite des Browsers – klick, um sie zu öffnen.",
    shortcutsTitle: "Tastenkürzel", shortcutsHint: "Auf ein Kürzel klicken und die neuen Tasten drücken. Esc bricht ab, ↺ setzt zurück.",
    cmdMenu: "Windrad-Flow-Menü öffnen", cmdCopyUrlT: "Adresse der Seite kopieren",
    theme: "Theme", chooseTheme: "Theme wählen…", themeHint: "Ein Theme setzt Farbe 1 und Farbe 2 überall – in Flow, auf deiner Startseite und (mit „Mein Theme“) auf YouTube.",
    themesTitle: "Themes", builtIn: "Mitgeliefert", yourThemes: "Deine Themes", newTheme: "Neues Theme", editTheme: "Theme bearbeiten",
    themeName: "Name", tAccent: "Farbe 1 (Akzent)", tSecond: "Farbe 2", tText: "Text", tStops: "Hintergrund-Verlauf",
    save: "Speichern", cancel: "Abbrechen", close: "Schließen", y_myTheme: "Mein Theme", deleteTheme: "Theme löschen",
    moduleOn: "Modul an", moduleOff: "Dieses Modul ist aus. Schalte es ein, um es zu nutzen.", navOff: "aus",
    c_youtube: "YouTube-Einstellungen", c_ytmusic: "YouTube-Music-Einstellungen", m_youtube: "YouTube", m_ytmusic: "YouTube Music", m_volume: "Lautstärkeregler",
    ytPlayback: "Wiedergabe", y_quality: "Immer abspielen in", y_qAuto: "Automatisch (YouTube entscheidet)",
    y_qHint: "Hat ein Video diese Qualität nicht, wird die höchste darunter genommen (z. B. 4K → 1080p).",
    y_startVol: "Jedes Video mit gleicher Lautstärke starten", y_startVolHint: "Gilt beim Öffnen eines Videos – währenddessen kannst du sie frei ändern, das nächste startet wieder mit diesem Wert.",
    y_wheel: "Rechte Maustaste + Mausrad ändert die Lautstärke", y_step: "Schritt pro Mausrad-Raste",
    y_wheelHint: "Rechte Maustaste irgendwo auf YouTube gedrückt halten und scrollen. Mit dem Modul „Lautstärkeregler“ geht es auch über 100 %.",
    volTitle: "Lautstärkeregler", volHint: "Jeden Tab bis 600 % lauter oder leiser regeln — auch auf Spotify, Netflix, SoundCloud und in eingebetteten Playern — mit optionalem Soft-Limiter gegen Übersteuern.",
    volRemember: "Lautstärke pro Website merken", volLimiter: "Soft-Limiter (verhindert Übersteuern über 100 %)",
    volLimiterHint: "Fängt Lautstärkespitzen beim starken Boosten sanft ab, damit der Ton sauber bleibt.",
    volMax: "Maximaler Boost", volActiveTabs: "Aktuell geboostete Tabs", volNoneActive: "Gerade ist kein Tab geboostet.",
    volModeTab: "Tab-Boost", volModeDom: "Direkt", volBoostTag: "BOOST", volForceTab: "Tab-Boost erzwingen (für iFrames / Web-Audio)",
    volReelsWheel: "Rechte Maustaste + Mausrad auf Instagram & Facebook Reels",
    volReelsWheelHint: "Rechte Maustaste über einem Instagram- oder Facebook-Reel bzw. Video gedrückt halten und scrollen, um die Lautstärke anzupassen (mit Boost bis 600 %).",
    volReelsStep: "Schritt pro Mausrad-Raste (Reels)",
    volume: "Lautstärke", volLimited: "Nutzt Tab-Boost für geschützte Medien.", volReset: "Auf 100 % zurücksetzen",
    m_startpage: "Startseite (Neuer Tab)", startpageTitle: "Startseite",
    startpageHint: "Ersetzt optional die Neue-Tab-Seite durch Windrad Start (Uhr, Schnellzugriffe, Notizen, To-do, passend zum Theme).",
    startpageOffNote: "Wenn ausgeschaltet, bleibt die normale Neue-Tab-Seite deines Browsers komplett unverändert.",
    startpageOpen: "Windrad-Startseite öffnen", c_openStartpage: "Windrad-Startseite öffnen",
    m_instagram: "Instagram Timeline", igTitle: "Instagram Timeline",
    igHint: "Fügt Instagram Reels und Feed-Videos eine schwebende Theme-Glas-Timeline mit Scrubber, Zeitcode, Tempo und Pfeiltasten hinzu.",
    igDisplay: "Sichtbarkeit der Timeline", igHover: "Bei Hover / Interaktion", igAlways: "Immer sichtbar",
    igSpeed: "Geschwindigkeits-Button anzeigen (0,5× – 2×)", igSeekKeys: "Pfeiltasten ← / → spulen ±5 Sekunden",
    copyCleaned: "Bereinigt",
    m_pinned: "Angeheftete Tabs (Host-Sperre)", pinnedTitle: "Angeheftete Tabs",
    pinnedHint: "Sperrt angeheftete Tabs auf ihren Host: Seiten auf demselben Host bleiben im Tab, während fremde Hosts (Links, Lesezeichen oder Strg + L Suche) automatisch in einem neuen Tab öffnen.",
    pinMode: "Sperr-Bereich", pinModeHost: "Gleicher Host (z. B. facebook.com)", pinModeDomain: "Gleiche Domain (inkl. Subdomains)",
    pinModeHint: "Gleicher Host trennt z. B. mail.google.com von google.com-Suchen. Gleiche Domain erlaubt alle Subdomains im selben angehefteten Tab.",
    pinPreventClose: "Schließen verhindern (automatisch wiederherstellen)",
    pinPreventCloseHint: "Angeheftete Tabs können nicht versehentlich geschlossen werden – zum Schließen erst lösen. Ruhezustand (Hibernate) funktioniert weiterhin normal.",
    pinAllowAuth: "Login- & SSO-Weiterleitungen im angehefteten Tab erlauben",
    pinAllowAuthHint: "Erlaubt Anmeldungen über Google, Microsoft, Apple oder SSO, ohne eine Endlosschleife auszulösen.",
    pinResetHome: "Beim Verlassen des Hosts auf die Start-URL zurücksetzen",
    pinActiveList: "Aktuell angeheftete Tabs", pinEmpty: "Gerade sind keine Tabs angeheftet.",
    pinHibernateAll: "Inaktive angeheftete Tabs schlafen legen", pinHibernate: "Hibernate", pinHibernated: "Schläft",
    pinReset: "Start-URL", pinSetHome: "Aktuelle Seite als Start", pinLockedTo: "Gesperrt auf {host}",
    pinProtectedToast: "Angehefteter Tab geschützt – zum Schließen erst lösen",
    c_hibernateTab: "Diesen Tab schlafen legen (Hibernate)", c_hibernatePinned: "Inaktive angeheftete Tabs schlafen legen", c_resetPinned: "Angehefteten Tab zur Start-URL zurücksetzen",
    pa_hibernate: "Hibernate", pa_pinHome: "Start",
    ytTitle: "YouTube", ytHint: "Änderungen gelten sofort für offene YouTube-Tabs (YouTube Music hat eine eigene Seite).",
    ytHide: "Ausblenden", y_shorts: "Shorts (Feed, Seitenleiste, Suche, Kanal-Reiter)", y_redirect: "Shorts als normale Videos öffnen",
    y_comments: "Kommentare", y_related: "Empfehlungen neben dem Video", y_home: "Feed auf der Startseite",
    y_chips: "Kategorie-Chips (Alle, Musik, Gaming …)", y_endcards: "Endcards und Infokarten im Video",
    y_merch: "Merch- und Ticket-Regale", y_chat: "Live-Chat", y_chatTheater: "Livestreams dann im Kinomodus abspielen",
    ytDesign: "Design", y_colors: "Eigene Farben (YouTube)", y_preset: "Palette", y_custom: "Eigene",
    y_gradient: "Hintergrund wie mein Theme (Verlauf)", y_glass: "Glassmorphism-Blur für Leisten und Menüs",
    ytmTitle: "YouTube Music", ytmHint: "Eigenes Glassmorphism-Design und Wiedergabe-Optionen für music.youtube.com – komplett getrennt vom normalen YouTube.",
    ytmDesign: "Glassmorphism-Design", ym_colors: "YouTube-Music-Glassmorphism-Design aktivieren",
    ym_gradient: "Nahtloser Theme-Hintergrundverlauf (ohne Kante im Header)", ym_glass: "Glassmorphism-Blur für Leisten, Seitenleiste & Menüs",
    ym_blur: "Blur-Stärke", ym_cards: "Glas-Karten, Chips & abgerundete Cover",
    ym_wheel: "Rechte Maustaste + Mausrad ändert die Lautstärke",
    ym_wheelHint: "Rechte Maustaste irgendwo auf YouTube Music gedrückt halten und scrollen. Mit „Lautstärkeregler“ bis 600 %.",
    ym_startVol: "Wiedergabe mit fester Lautstärke starten", ym_startVolHint: "Wird beim Laden angewendet – danach kannst du jederzeit frei nachregeln.",
    pa_ytm: "YT Music",
    yc_accent: "Hauptfarbe", yc_bg: "Haupthintergrund", yc_bg2: "Zweiter Hintergrund", yc_hover: "Hover-Hintergrund",
    yc_text: "Haupttext", yc_text2: "Gedämpfter Text", yc_shadow: "Schatten",
    c_noteThis: "Notiz zu dieser Seite", c_boostThis: "Diese Seite boosten", c_toggleDark: "Dunkelmodus für diese Seite an / aus",
    darkTitle: "Dunkelmodus", dkDarkness: "Dunkelheit", dkBrightness: "Helligkeit", dkContrast: "Kontrast", dkSepia: "Sepia", dkGray: "Graustufen",
    dkText: "Schriftfarbe", dkTOriginal: "Original", dkTSoft: "Weich", dkTWhite: "Weiß", dkTWarm: "Warm", dkTAccent: "Farbe 1", dkTCustom: "Eigene",
    dkTCustomColor: "Deine Schriftfarbe", dkTextOnDark: "Schriftfarbe auch auf Seiten verwenden, die schon dunkel sind", dkReset: "Dunkelmodus zurücksetzen", dkPreview: "Vorschau",
    darkAll: "Dunkelmodus auf allen Websites", darkAllHint: "Ersetzt Erweiterungen wie Dark Reader. Seiten, die schon dunkel sind, bleiben unverändert. Für einzelne Seiten abschalten im Boost-Panel oder mit „Dunkelmodus für diese Seite an / aus“.",
    darkTip: "Tipp: Stelle in den Browser-Einstellungen das Erscheinungsbild auf „Dunkel“ – Seiten mit eigenem Dark Mode nutzen diesen dann direkt.",
    notHere: "Der Browser erlaubt das auf dieser Seite nicht – probier es auf einer normalen Website.",
    secNotes: "Notizen", openNote: "Notiz öffnen",
    notesTitle: "Notizen pro Seite", notesHint: "Eine Notiz gehört zur ganzen Website oder nur zu einer Seite. Öffnen mit Strg + Alt + N, über die Befehlsleiste oder das Menü.",
    autoOpen: "Notizen automatisch öffnen, wenn eine Seite eine hat", notesList: "Deine Notizen", notesEmpty: "Noch keine Notizen.",
    boostsTitle: "Boosts", boostsHint: "Pass eine Website an, wie du sie magst: Elemente ausblenden, andere Schrift, Größe, Farben, eigenes CSS. Öffnen über die Befehlsleiste oder das Menü auf der Seite.",
    boostsList: "Deine Boosts", boostsEmpty: "Noch keine Boosts.", zapped: "{n} ausgeblendet", custom: "eigenes CSS",
    confirmDeleteNote: "Diese Notiz löschen?", confirmDeleteBoost: "Boost für {site} entfernen?",
    menuSearch: "Suchen oder Befehl ausführen …", thisPage: "Diese Seite", notOnPage: "Auf dieser Seite nicht verfügbar",
    allCommands: "Alle Befehle", pa_note: "Notiz", pa_boost: "Boost", pa_dark: "Dunkel", pa_copy: "Link kopieren", pa_yt: "YouTube",
    q_newTab: "Neuer Tab", q_newWindow: "Fenster", q_private: "Privat", q_reopen: "Zurückholen", q_duplicate: "Duplizieren",
    q_pin: "Anheften", q_closeOthers: "Andere schließen", q_unload: "Andere entladen", nowPlaying: "Läuft gerade", quickActions: "Schnellaktionen",
    openSettings: "Einstellungen", done: "Erledigt", searchHint: "Strg + Leertaste öffnet auf Webseiten die schwebende Suche",
    noModulesHint: "Weitere Module kannst du in den Einstellungen einschalten.",
    newContainer: "+ Neuer Container für diesen Space",
    needPrivate: "Erlaube Windrad Flow zuerst in privaten Fenstern (Erweiterungen → Windrad Flow → Details → Im Inkognito-/Privatmodus zulassen).",
    nothingClosed: "Kein geschlossener Tab zum Wiederherstellen.", failed: "Hat nicht geklappt",
    spaceHome: "Privat", spaceStudy: "Uni", spaceProjects: "Projekte",
    advanced: "Erweitert", containerHint: "Optional: ein Firefox-Container pro Space, z. B. ein eigenes Google-Konto. Neue leere Tabs in diesem Space öffnen sich darin.",
    spaceShortcuts: "Spaces wechselst du mit Strg + Alt + ← / → („Nächster Space“ / „Vorheriger Space“) (änderbar in Firefox: about:addons → Zahnrad → Tastenkürzel für Erweiterungen verwalten).",
  },
};

const FLOW_HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function flowContextAlive() {
  try { return !!(globalThis.browser && browser.runtime && browser.runtime.id); }
  catch { return false; }
}

// Retry transient storage.local failures during cold Chromium/Vivaldi startup
// (bails out silently if the extension context was invalidated by a reload)
async function flowStorageGet(keys, retries = 4) {
  if (!flowContextAlive()) return {};
  for (let i = 0; i <= retries; i++) {
    if (!flowContextAlive()) return {};
    try {
      const res = await browser.storage.local.get(keys);
      if (res && typeof res === "object") return res;
    } catch (e) {
      if (/invalidated/i.test(String(e)) || !flowContextAlive()) return {};
    }
    if (i < retries) await new Promise((r) => setTimeout(r, 70 * (i + 1)));
  }
  return {};
}

async function flowLoad() {
  const raw = await flowStorageGet(Object.keys(FLOW_DEFAULTS));
  const S = structuredClone(FLOW_DEFAULTS);
  for (const k of Object.keys(FLOW_DEFAULTS)) {
    if (raw[k] === undefined) continue;
    S[k] = typeof FLOW_DEFAULTS[k] === "object" && !Array.isArray(FLOW_DEFAULTS[k])
      ? { ...FLOW_DEFAULTS[k], ...raw[k] } : raw[k];
  }
  S.palette.sources = { ...FLOW_DEFAULTS.palette.sources, ...(raw.palette && raw.palette.sources) };
  if (!Array.isArray(S.spaces)) S.spaces = [];
  if (!Array.isArray(S.customThemes)) S.customThemes = [];
  flowSetThemes(S.theme, S.customThemes);
  for (const k of ["color1", "color2"]) if (!FLOW_HEX.test(S[k])) S[k] = FLOW_DEFAULTS[k];
  return S;
}

function flowT(S, key, vars = {}) {
  let s = (FLOW_I18N[S.lang] || FLOW_I18N.en)[key] ?? FLOW_I18N.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}

const FLOW_VOL_DEFAULTS = { remember: true, limiter: true, max: 600, reelsWheel: true, reelsStep: 5 };

function flowThemeTokens(S, paletteOverride) {
  const P = paletteOverride || flowPaletteFor((S && S.theme) || "theme");
  const stops = Array.isArray(P.stops) && P.stops.length === 4 ? P.stops : FLOW_PALETTES.windrad.stops;
  const panel = P.panel || flowMix(stops[0], stops[1], 0.45);
  const light = flowIsLight(panel);
  const accent = !paletteOverride && S && FLOW_HEX.test(S.color1 || "") ? S.color1 : P.accent;
  const second = !paletteOverride && S && FLOW_HEX.test(S.color2 || "") ? S.color2 : P.second;
  const text = P.text || (light ? "#2c2824" : "#eee7f6");
  const surface = light ? flowMix(panel, "#ffffff", 0.48) : flowMix(panel, "#ffffff", 0.055);
  const raised = light ? flowMix(panel, "#ffffff", 0.78) : flowMix(panel, "#ffffff", 0.11);
  const muted = flowMix(text, panel, light ? 0.25 : 0.34);
  const faint = flowMix(text, panel, light ? 0.38 : 0.50);
  const accentFg = flowIsLight(accent) ? "#10141c" : "#ffffff";
  const danger = light ? "#c83c4b" : "#ff7b89";
  const warn = light ? "#b96b10" : "#ffb85c";
  const line = light ? `color-mix(in oklab, ${text} 13%, transparent)` : "rgba(255, 255, 255, 0.11)";
  const lineStrong = light ? `color-mix(in oklab, ${text} 22%, transparent)` : "rgba(255, 255, 255, 0.18)";
  return {
    light,
    scheme: light ? "light" : "dark",
    stops,
    bg: stops[0],
    bg2: stops[2],
    panel,
    surface,
    raised,
    text,
    muted,
    faint,
    accent,
    second,
    accentFg,
    danger,
    warn,
    glass: `color-mix(in oklab, ${panel} ${light ? 82 : 74}%, transparent)`,
    glassSolid: `color-mix(in oklab, ${panel} ${light ? 90 : 84}%, transparent)`,
    glassSurface: `color-mix(in oklab, ${surface} ${light ? 78 : 66}%, transparent)`,
    glassRaised: `color-mix(in oklab, ${raised} ${light ? 88 : 78}%, transparent)`,
    line,
    lineStrong,
    borderAccent: `color-mix(in oklab, ${accent} ${light ? 26 : 28}%, ${lineStrong})`,
    shine: light ? "inset 0 1px 0 rgba(255, 255, 255, 0.78)" : "inset 0 1px 0 rgba(255, 255, 255, 0.08)",
    shadow: light ? "0 18px 44px rgba(28, 22, 16, 0.16)" : "0 20px 52px rgba(0, 0, 0, 0.48)",
    glow: `color-mix(in oklab, ${accent} ${light ? 18 : 26}%, transparent)`,
    scrim: light ? "rgba(28, 24, 20, 0.28)" : "rgba(5, 9, 16, 0.48)",
    track: light ? `color-mix(in oklab, ${text} 16%, transparent)` : "rgba(255, 255, 255, 0.16)",
    hover: light ? `color-mix(in oklab, ${text} 7%, transparent)` : "rgba(255, 255, 255, 0.09)",
  };
}

function flowApplyColors(S, root = document.documentElement) {
  if (S) flowSetThemes(S.theme, S.customThemes);
  const T = flowThemeTokens(S);
  const s = root.style;
  s.setProperty("--accent", T.accent);
  s.setProperty("--teal", T.second);
  s.setProperty("--accent-fg", T.accentFg);
  s.setProperty("--bg", T.bg);
  s.setProperty("--bg2", T.bg2);
  s.setProperty("--panel", T.panel);
  s.setProperty("--side", T.panel);
  s.setProperty("--surface", T.surface);
  s.setProperty("--raised", T.raised);
  s.setProperty("--glass", T.glass);
  s.setProperty("--glass-solid", T.glassSolid);
  s.setProperty("--glass-surface", T.glassSurface);
  s.setProperty("--glass-raised", T.glassRaised);
  s.setProperty("--line", T.line);
  s.setProperty("--line-strong", T.lineStrong);
  s.setProperty("--border-accent", T.borderAccent);
  s.setProperty("--text", T.text);
  s.setProperty("--muted", T.muted);
  s.setProperty("--faint", T.faint);
  s.setProperty("--danger", T.danger);
  s.setProperty("--warn", T.warn);
  s.setProperty("--shine", T.shine);
  s.setProperty("--shadow", T.shadow);
  s.setProperty("--glow", T.glow);
  s.setProperty("--scrim", T.scrim);
  s.setProperty("--track", T.track);
  s.setProperty("--hover", T.hover);
  s.setProperty("--stop0", T.stops[0]);
  s.setProperty("--stop1", T.stops[1]);
  s.setProperty("--stop2", T.stops[2]);
  s.setProperty("--stop3", T.stops[3]);
  s.colorScheme = T.scheme;
  if (root.dataset) root.dataset.flowScheme = T.scheme;
  return T;
}

function flowOverlayVars(S, paletteOverride) {
  const T = flowThemeTokens(S, paletteOverride);
  return `
    --fl-accent: ${T.accent}; --fl-second: ${T.second}; --fl-accent-fg: ${T.accentFg};
    --fl-bg: ${T.bg}; --fl-panel: ${T.panel}; --fl-surface: ${T.surface}; --fl-raised: ${T.raised};
    --fl-glass: ${T.glass}; --fl-glass-solid: ${T.glassSolid}; --fl-glass-surface: ${T.glassSurface}; --fl-glass-raised: ${T.glassRaised};
    --fl-line: ${T.line}; --fl-line-strong: ${T.lineStrong}; --fl-border-accent: ${T.borderAccent};
    --fl-text: ${T.text}; --fl-muted: ${T.muted}; --fl-faint: ${T.faint};
    --fl-danger: ${T.danger}; --fl-warn: ${T.warn}; --fl-track: ${T.track}; --fl-hover: ${T.hover};
    --fl-shine: ${T.shine}; --fl-shadow: ${T.shadow}; --fl-glow: ${T.glow}; --fl-scrim: ${T.scrim};
    color-scheme: ${T.scheme};
  `;
}

function flowSyncSlider(input, formatValue) {
  if (!input) return;
  const min = input.min === "" ? "0" : input.min;
  const max = input.max === "" ? "100" : input.max;
  input.style.setProperty("--attr-min", min);
  input.style.setProperty("--attr-max", max);
  input.style.setProperty("--control-value", input.value);
  if (formatValue) input.setAttribute("aria-valuetext", formatValue(input.value));
}

/* Shared Theme-Glass Volume HUD (YouTube, YouTube Music, Instagram & Facebook Reels) */
let _flowVolHudHost = null, _flowVolHudUi = null, _flowVolHudTimer = null;
function flowResetVolumeHud() {
  if (_flowVolHudHost) { _flowVolHudHost.remove(); _flowVolHudHost = null; _flowVolHudUi = null; }
}
function flowShowVolumeHud(v, maxVol, S, paletteOverride, hintText) {
  if (typeof document === "undefined") return;
  const max = Math.max(100, maxVol || 100);
  if (!_flowVolHudHost || !_flowVolHudHost.isConnected) {
    _flowVolHudHost?.remove();
    _flowVolHudHost = document.createElement("windrad-flow-vol-hud");
    _flowVolHudHost.style.cssText = "all: initial; position: fixed; inset: 0; pointer-events: none; z-index: 2147483647;";
    const root = _flowVolHudHost.attachShadow({ mode: "closed" });
    const T = flowThemeTokens(S, paletteOverride);
    const st = document.createElement("style");
    st.textContent = `
      :host { all: initial; }
      .v {
        position: fixed; z-index: 2147483647; left: 50%; top: 50%; translate: -50% -50%;
        margin: 0; pointer-events: none;
        display: flex; align-items: center; gap: 13px;
        padding: 13px 18px; min-width: 248px; max-width: min(340px, calc(100vw - 32px));
        border-radius: 18px;
        font: 600 14.5px/1.25 "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif;
        color: ${T.text};
        background:
          linear-gradient(180deg, rgba(255, 255, 255, ${T.light ? 0.45 : 0.06}), transparent 44%),
          ${T.glassSolid};
        backdrop-filter: blur(22px) saturate(1.45);
        border: 1px solid ${T.borderAccent};
        box-shadow: ${T.shine}, ${T.shadow};
        transition: opacity 200ms ease, transform 220ms cubic-bezier(.16, 1, .3, 1), border-color 180ms ease;
        transition-behavior: allow-discrete;
      }
      .v.hide { opacity: 0; transform: scale(0.94); }
      .v.over {
        border-color: ${T.accent};
        box-shadow: ${T.shine}, ${T.shadow}, 0 0 38px color-mix(in oklab, ${T.accent} 36%, transparent);
      }
      .ic {
        width: 30px; height: 30px; flex: none; border-radius: 10px;
        display: grid; place-items: center;
        background: color-mix(in oklab, ${T.accent} 16%, ${T.hover});
        color: ${T.accent};
      }
      .ic svg { width: 18px; height: 18px; }
      .mid { flex: 1; display: flex; flex-direction: column; gap: 6px; min-width: 112px; }
      .top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .lbl { font-size: 11px; font-weight: 600; letter-spacing: 0.05em; text-transform: uppercase; color: ${T.muted}; }
      .tag {
        display: none; align-items: center; gap: 3px;
        padding: 1.5px 7px; border-radius: 99px;
        font-size: 10px; font-weight: 700; letter-spacing: 0.05em;
        background: color-mix(in oklab, ${T.accent} 22%, transparent);
        border: 1px solid color-mix(in oklab, ${T.accent} 45%, transparent);
        color: ${T.text};
      }
      .v.over .tag { display: inline-flex; }
      .tag svg { width: 10px; height: 10px; color: ${T.accent}; }
      .bar { height: 7px; border-radius: 99px; background: ${T.track}; overflow: hidden; position: relative; }
      .bar i {
        position: absolute; inset: 0 auto 0 0; border-radius: 99px;
        background: linear-gradient(90deg, ${T.accent}, ${T.second});
        transition: width 110ms ease;
      }
      .bar i.over { background: linear-gradient(90deg, ${T.accent}, ${T.warn}); }
      .tick { position: absolute; top: 0; bottom: 0; width: 2px; background: ${T.lineStrong}; z-index: 2; }
      .hint { font-size: 10.5px; font-weight: 500; color: ${T.muted}; display: none; }
      .hint.show { display: block; }
      .n {
        min-width: 52px; text-align: right; font-size: 16px; font-weight: 700;
        font-variant-numeric: tabular-nums; color: ${T.text};
      }
      .v.over .n { color: ${T.accent}; }
      @media (prefers-reduced-motion: reduce) { .v, .bar i { transition: none !important; } }
      @media (forced-colors: active) { .v { border: 1px solid CanvasText; background: Canvas; color: CanvasText; } }
    `;
    const ns = "http://www.w3.org/2000/svg";
    const mkSvg = (d) => {
      const s = document.createElementNS(ns, "svg");
      s.setAttribute("viewBox", "0 0 24 24");
      s.setAttribute("aria-hidden", "true");
      const p = document.createElementNS(ns, "path");
      p.setAttribute("fill", "currentColor");
      if (d) p.setAttribute("d", d);
      s.append(p);
      return { s, p };
    };
    const ic = document.createElement("span"); ic.className = "ic";
    const mainIco = mkSvg(""); ic.append(mainIco.s);

    const lbl = document.createElement("span"); lbl.className = "lbl";
    lbl.textContent = (S && S.lang === "de") ? "Lautstärke" : "Volume";
    const tag = document.createElement("span"); tag.className = "tag";
    tag.append(mkSvg("M13 2 4 14h6l-1 8 9-12h-6z").s, document.createTextNode("BOOST"));
    const top = document.createElement("div"); top.className = "top";
    top.append(lbl, tag);

    const bar = document.createElement("div"); bar.className = "bar";
    const fill = document.createElement("i");
    const tick = document.createElement("span"); tick.className = "tick";
    bar.append(fill, tick);

    const hint = document.createElement("span"); hint.className = "hint";
    const mid = document.createElement("div"); mid.className = "mid";
    mid.append(top, bar, hint);

    const n = document.createElement("span"); n.className = "n";
    const box = document.createElement("div"); box.className = "v hide";
    box.setAttribute("role", "status");
    if (Object.hasOwn(HTMLElement.prototype, "popover")) box.setAttribute("popover", "manual");
    box.append(ic, mid, n);
    root.append(st, box);
    document.documentElement.append(_flowVolHudHost);
    _flowVolHudUi = { box, path: mainIco.p, fill, tick, hint, n };
  }

  const ui = _flowVolHudUi;
  try { if (ui.box.hasAttribute("popover") && !ui.box.matches(":popover-open")) ui.box.showPopover(); } catch {}
  requestAnimationFrame(() => ui.box.classList.remove("hide"));
  ui.box.classList.toggle("over", v > 100);
  ui.path.setAttribute("d", v === 0
    ? "M3 9v6h4l5 5V4L7 9zm13.6 3 2.1-2.1-1.4-1.4-2.1 2.1-2.1-2.1-1.4 1.4 2.1 2.1-2.1 2.1 1.4 1.4 2.1-2.1 2.1 2.1 1.4-1.4z"
    : v <= 100
      ? "M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4"
      : "M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4M14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6");
  ui.fill.style.width = `${Math.min(100, (v / max) * 100)}%`;
  ui.fill.classList.toggle("over", v > 100);
  if (max > 100) {
    ui.tick.style.display = "";
    ui.tick.style.left = `${(100 / max) * 100}%`;
  } else {
    ui.tick.style.display = "none";
  }
  ui.hint.textContent = hintText || "";
  ui.hint.classList.toggle("show", !!hintText);
  ui.n.textContent = `${v} %`;

  clearTimeout(_flowVolHudTimer);
  _flowVolHudTimer = setTimeout(() => {
    if (!_flowVolHudUi) return;
    _flowVolHudUi.box.classList.add("hide");
    setTimeout(() => {
      try {
        if (_flowVolHudUi && _flowVolHudUi.box.classList.contains("hide") && _flowVolHudUi.box.hasAttribute("popover") && _flowVolHudUi.box.matches(":popover-open")) {
          _flowVolHudUi.box.hidePopover();
        }
      } catch {}
    }, 230);
  }, 950);
}

// small DOM helper without innerHTML: el("div", "cls", child, "text" …)
function flowEl(tag, cls, ...kids) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  n.append(...kids.filter((k) => k !== null && k !== undefined));
  return n;
}

const FLOW_ICON_PATHS = {
  tab:      "M3 5h18v14H3zm2 4v8h14V9z",
  command:  "M7 4a3 3 0 1 0 0 6h2v4H7a3 3 0 1 0 3 3v-2h4v2a3 3 0 1 0 3-3h-2v-4h2a3 3 0 1 0-3-3v2h-4V7a3 3 0 0 0-3-3m0 2a1 1 0 0 1 1 1v1H7a1 1 0 0 1 0-2m10 0a1 1 0 0 1 0 2h-1V7a1 1 0 0 1 1-1m-7 4h4v4h-4zm-3 6h1v1a1 1 0 1 1-1-1m9 0h1a1 1 0 1 1-1 1z",
  bookmark: "M6 3h12v18l-6-4-6 4z",
  history:  "M13 3a9 9 0 0 0-9 9H1l4 4 4-4H6a7 7 0 1 1 2.1 5l-1.4 1.4A9 9 0 1 0 13 3m-1 5v5l4.3 2.5.7-1.2-3.5-2.1V8z",
  search:   "M10.5 3a7.5 7.5 0 0 1 6 12l4.7 4.7-1.5 1.5-4.7-4.7A7.5 7.5 0 1 1 10.5 3m0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11",
  globe:    "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m6.9 6h-3a15 15 0 0 0-1.4-3.9A8 8 0 0 1 18.9 8M12 4c.8 1.2 1.5 2.5 1.9 4h-3.8c.4-1.5 1.1-2.8 1.9-4M4.3 14a8 8 0 0 1 0-4h3.4a16 16 0 0 0 0 4zm.8 2h3a15 15 0 0 0 1.4 3.9A8 8 0 0 1 5.1 16m3-8h-3a8 8 0 0 1 4.4-3.9A15 15 0 0 0 8.1 8M12 20c-.8-1.2-1.5-2.5-1.9-4h3.8c-.4 1.5-1.1 2.8-1.9 4m2.3-6H9.7a14 14 0 0 1 0-4h4.6a14 14 0 0 1 0 4m.2 5.9a15 15 0 0 0 1.4-3.9h3a8 8 0 0 1-4.4 3.9m1.8-5.9a16 16 0 0 0 0-4h3.4a8 8 0 0 1 0 4z",
};
Object.assign(FLOW_ICON_PATHS, {
  plus:     "M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z",
  window:   "M3 4h18v16H3zm2 4v10h14V8z",
  private:  "M12 5c-4.4 0-8 2.5-9.5 6 1.5 3.5 5.1 6 9.5 6s8-2.5 9.5-6C20 7.5 16.4 5 12 5m-4 7.5a2 2 0 1 1 0-4 2 2 0 0 1 0 4m8 0a2 2 0 1 1 0-4 2 2 0 0 1 0 4",
  close:    "m6.4 5 5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4z",
  undo:     "M12.5 8c-2.7 0-5.1 1-7 2.6L2 7v9h9l-3.6-3.6c1.4-1.2 3.2-1.9 5.1-1.9 3.5 0 6.5 2.3 7.6 5.5l2.4-.8C21.1 11 17.2 8 12.5 8",
  copy:     "M8 7V3h12v14h-4v4H4V7zm2 0h6v8h2V5h-8zM6 9v10h8V9z",
  pin:      "M16 3v2h-1v6l3 3v2h-5v5h-2v-5H6v-2l3-3V5H8V3z",
  volume:   "M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4",
  reload:   "M12 4a8 8 0 0 1 7.4 5H17v2h6V5h-2v2.3A10 10 0 1 0 22 12h-2a8 8 0 1 1-8-8z",
  link:     "M10.6 13.4a1 1 0 0 1 0-1.4l3.5-3.5a1 1 0 1 1 1.4 1.4L12 13.4a1 1 0 0 1-1.4 0M7 16.9a3 3 0 0 1 0-4.2l2-2-1.4-1.4-2 2a5 5 0 0 0 7.1 7.1l2-2-1.4-1.4-2 2a3 3 0 0 1-4.3-.1M17 7.1a3 3 0 0 1 0 4.2l-2 2 1.4 1.4 2-2a5 5 0 0 0-7.1-7.1l-2 2 1.4 1.4 2-2a3 3 0 0 1 4.3.1",
  external: "M14 3h7v7h-2V6.4l-8.3 8.3-1.4-1.4L17.6 5H14zM5 5h6v2H7v10h10v-4h2v6H5z",
  broom:    "m19.4 3.2 1.4 1.4-6.1 6.1 1.7 1.7-1.4 1.4-.6-.6-6.5 6.5c-.8.8-2 .8-2.8 0l-1.4-1.4 7.9-7.9-.6-.6 1.4-1.4 1.7 1.7z",
  moon:     "M12.3 3a8 8 0 1 0 8.7 10.2A7 7 0 0 1 12.3 3",
  star:     "m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
  book:     "M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zm16 0h-5a3 3 0 0 0-1 .2V20a2 2 0 0 1 2-2h4z",
  archive:  "M3 4h18v4H3zm1 5h16v11H4zm5 3v2h6v-2z",
  gear:     "M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.7 1.7 1l.4 2.6h4l.4-2.6c.6-.3 1.2-.6 1.7-1l2.5 1 2-3.5zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7",
  play:     "M8 5v14l11-7z", pause: "M6 5h4v14H6zm8 0h4v14h-4z",
  prev:     "M6 6h2v12H6zm3.5 6 8.5 6V6z", next: "M16 6h2v12h-2zM6 18l8.5-6L6 6z",
  note:     "M5 3h11l4 4v14H5zm2 2v14h11V8h-3V5zm2 6h7v2H9zm0 4h7v2H9z",
  bolt:     "M13 2 4 14h6l-1 8 9-12h-6z",
  volHigh:  "M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4M14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6",
  shield:   "M12 2 4 5v6.1c0 5 3.4 9.7 8 10.9 4.6-1.2 8-5.9 8-10.9V5zm0 2.2 6 2.2v4.7c0 3.9-2.6 7.5-6 8.6-3.4-1.1-6-4.7-6-8.6V6.4z",
  muted:    "M3 9v6h4l5 5V4L7 9zm13.6 3 2.1-2.1-1.4-1.4-2.1 2.1-2.1-2.1-1.4 1.4 2.1 2.1-2.1 2.1 1.4 1.4 2.1-2.1 2.1 2.1 1.4-1.4z",
  lock:     "M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2m-7-2a2 2 0 1 1 4 0v2h-4zm2 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3",
  music:    "M12 3v10.55A4 4 0 1 0 14 17V7h4V3z",
});
const FLOW_CMD_ICONS = {
  newTab: "plus", newWindow: "window", privateWindow: "private", closeTab: "close", reopen: "undo",
  duplicate: "copy", pin: "pin", mute: "volume", reload: "reload", copyLink: "link", moveWindow: "external",
  closeOthers: "broom", unloadOthers: "moon", bookmark: "star", reader: "book", archiveNow: "archive",
  openArchive: "archive", noteThis: "note", boostThis: "bolt", toggleDark: "moon", youtube: "play", ytmusic: "music", openStartpage: "star",
  hibernateTab: "moon", hibernatePinned: "moon", resetPinned: "undo",
  newSpace: "plus", nextSpace: "next", prevSpace: "prev", settings: "gear",
};

function flowIcon(name) {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const p = document.createElementNS(NS, "path");
  p.setAttribute("fill", "currentColor");
  p.setAttribute("d", FLOW_ICON_PATHS[name] || FLOW_ICON_PATHS.globe);
  svg.append(p);
  return svg;
}

function flowHost(u) { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } }

function flowAgo(S, ts) {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return flowT(S, "justNow");
  if (m < 60) return flowT(S, "minAgo", { n: m });
  const h = Math.round(m / 60);
  if (h < 48) return flowT(S, "hAgo", { n: h });
  return flowT(S, "dAgo", { n: Math.round(h / 24) });
}

/* Commands shown in the command bar. They RUN in the background, so they
   still finish when the toolbar popup closes right after you pick one. */
const FLOW_COMMANDS = [
  { id: "newTab",        keys: "new tab neuer" },
  { id: "newWindow",     keys: "new window neues fenster" },
  { id: "privateWindow", keys: "private incognito privat" },
  { id: "closeTab",      keys: "close schließen" },
  { id: "reopen",        keys: "reopen restore undo wiederherstellen" },
  { id: "duplicate",     keys: "duplicate copy duplizieren" },
  { id: "pin",           keys: "pin unpin anheften lösen" },
  { id: "mute",          keys: "mute sound stumm ton" },
  { id: "reload",        keys: "reload refresh neu laden" },
  { id: "copyLink",      keys: "copy link url kopieren" },
  { id: "moveWindow",    keys: "move window detach verschieben fenster" },
  { id: "closeOthers",   keys: "close other andere schließen" },
  { id: "unloadOthers",    keys: "unload discard memory sleep hibernate entladen speicher ruhezustand" },
  { id: "hibernateTab",    keys: "hibernate sleep discard unload tab ruhezustand schlafen entladen" },
  { id: "hibernatePinned", keys: "hibernate pinned sleep discard angeheftet ruhezustand schlafen", module: "pinned" },
  { id: "resetPinned",     keys: "pinned home reset start angeheftet zurücksetzen", module: "pinned" },
  { id: "bookmark",      keys: "bookmark save lesezeichen speichern" },
  { id: "reader",        keys: "reader read lesen leseansicht", firefoxOnly: true },
  { id: "archiveNow",    keys: "archive archivieren", module: "archive" },
  { id: "openArchive",   keys: "archive archiv öffnen", module: "archive" },
  { id: "newSpace",      keys: "space new neu", module: "spaces", firefoxOnly: true },
  { id: "nextSpace",     keys: "space next nächster", module: "spaces" },
  { id: "prevSpace",     keys: "space previous vorheriger", module: "spaces" },
  { id: "noteThis",      keys: "note notes notiz notizen", module: "notes" },
  { id: "boostThis",     keys: "boost zap hide style css anpassen ausblenden", module: "boosts" },
  { id: "toggleDark",    keys: "dark mode night dunkel dunkelmodus nacht", module: "boosts" },
  { id: "youtube",       keys: "youtube shorts farben colors yt", module: "youtube" },
  { id: "ytmusic",       keys: "youtube music ytm musik glass blur design", module: "ytmusic" },
  { id: "openStartpage", keys: "start startpage newtab home startseite" },
  { id: "settings",      keys: "settings options einstellungen flow" },
];

/* ---------------- YouTube ------------------------------------------------- */
// the palettes of the Windrad theme: 4 gradient stops, accent, 2nd color, text, panel
const FLOW_PALETTES = {
  windrad:  { name: "Windrad",        stops: ["#0f2a3a", "#1d2a4a", "#2c2144", "#321f3c"], accent: "#ff7a95", second: "#4fe3e0", text: "#eee7f6", panel: "#142636" },
  aurora:   { name: "Aurora",         stops: ["#0b1f2a", "#0f2a33", "#12303a", "#1a2f3f"], accent: "#5fe0a8", second: "#8b9cff", text: "#e6f4ef", panel: "#10262a" },
  lavender: { name: "Lavender Night", stops: ["#16142b", "#1e1a3a", "#2a2048", "#32213f"], accent: "#b18cff", second: "#ff9ccf", text: "#eeeaf8", panel: "#1c1932" },
  ember:    { name: "Ember",          stops: ["#1c1512", "#251a16", "#2e1d18", "#351f1a"], accent: "#ff9a5c", second: "#ffd166", text: "#f5ece6", panel: "#241a16" },
  deepsea:  { name: "Deep Sea",       stops: ["#0a1418", "#0c1b22", "#0e212b", "#112432"], accent: "#4cc9f0", second: "#7b8cff", text: "#e4f2f7", panel: "#0f1d24" },
  cherry:   { name: "Cherry Blossom", stops: ["#1d1622", "#251a2a", "#2e1d31", "#361f33"], accent: "#ffa3c4", second: "#a8e6cf", text: "#f6edf2", panel: "#22192a" },
  graphite: { name: "Graphite",       stops: ["#141618", "#181b1e", "#1c1f23", "#202327"], accent: "#7aa2ff", second: "#c6a0ff", text: "#eceef1", panel: "#1a1d20" },
  // easy on the eyes: no pure black/white, ~12:1 text contrast, muted accents
  warmdark: { name: "Warm Dark",      stops: ["#1a1816", "#1f1d1b", "#24211e", "#292623"], accent: "#d7a65f", second: "#8fb39a", text: "#e3dccf", panel: "#211f1c" },
  softnight:{ name: "Soft Night",     stops: ["#181c21", "#1c2026", "#20252c", "#242a32"], accent: "#8fb8d8", second: "#c8a2c8", text: "#d8dee6", panel: "#1f242b" },
  mist:     { name: "Lavender Mist",  stops: ["#191722", "#1d1b26", "#221f2d", "#262333"], accent: "#b8a1e8", second: "#e8a8c4", text: "#e2ddef", panel: "#211e2b" },
  paper:    { name: "Paper",          stops: ["#f4efe6", "#f1ebe1", "#eee7dc", "#ebe4d7"], accent: "#8f5530", second: "#3f6b55", text: "#3b3631", panel: "#efe9df" },
};
function flowIsLight(hex) {            // true for light backgrounds (e.g. the Paper theme)
  if (typeof hex !== "string" || !FLOW_HEX.test(hex)) return false;
  const h = hex.length === 4 ? "#" + [...hex.slice(1)].map((c) => c + c).join("") : hex;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150;
}
function flowMix(a, b, t) {            // mix two hex colors, t = share of b
  const safe = (x, fb) => (typeof x === "string" && FLOW_HEX.test(x) ? x : fb);
  const h = (x) => (x.length === 4 ? "#" + [...x.slice(1)].map((c) => c + c).join("") : x);
  const p = (x) => [1, 3, 5].map((i) => parseInt(h(x).slice(i, i + 2), 16));
  const [A, Bc] = [p(safe(a, "#142636")), p(safe(b, "#ffffff"))];
  return "#" + A.map((v, i) => Math.round(v + (Bc[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
// the 7 YouTube colors derived from a palette (same fields as Enhancer for YouTube)
/* ---- themes: the built-in palettes + your own ones ------------------------
   "theme" (in YouTube / player settings) means: the theme chosen in Flow. */
let FLOW_THEME_ID = "windrad", FLOW_CUSTOM_THEMES = [];
function flowSetThemes(id, custom) {
  FLOW_THEME_ID = id || "windrad";
  FLOW_CUSTOM_THEMES = Array.isArray(custom) ? custom : [];
}
function flowAllThemes() {
  const out = {};
  for (const [k, p] of Object.entries(FLOW_PALETTES)) out[k] = p;
  for (const t of FLOW_CUSTOM_THEMES) if (t && t.id) out[t.id] = t;
  return out;
}
function flowPaletteFor(key) {
  const all = flowAllThemes();
  if (key === "theme") key = FLOW_THEME_ID;
  return all[key] || FLOW_PALETTES.windrad;
}
function flowYtColors(key) {
  const P = flowPaletteFor(key);
  return {
    accent: P.accent, bg: P.stops[0], bg2: P.stops[2], hover: flowMix(P.stops[2], P.accent, 0.12),
    text: P.text, text2: flowMix(P.text, P.stops[0], 0.25), shadow: flowMix(P.stops[0], "#000000", 0.5),
  };
}
const FLOW_YT_DEFAULTS = {
  hide: { shorts: true, redirect: true, comments: false, related: false, home: false, chips: false,
          endcards: false, merch: true, chat: false, chatTheater: true },
  colors: false, preset: "theme", custom: flowYtColors("windrad"), gradient: true, glass: true,
  quality: "auto",          // auto | 4320 | 2160 | 1440 | 1080 | 720 | 480 | 360
  startVolume: false,       // every video starts with the same volume …
  startVolumeValue: 20,     // … this one (%)
  wheel: true,              // right mouse button held + wheel = volume
  step: 5,                  // % per wheel step
};
const FLOW_YTM_DEFAULTS = {
  colors: true,
  preset: "theme",
  custom: flowYtColors("windrad"),
  gradient: true,
  glass: true,
  blur: 20,                 // Glassmorphism blur strength (8 – 36 px)
  cards: true,              // BeatUp-style glassmorphism cards, chips & rounded art
  startVolume: false,
  startVolumeValue: 25,
  wheel: true,
  step: 5,
};

/* ---------------- dark mode (Dark Reader–style filter) --------------------
   The page gets: invert(1) hue-rotate(180deg) contrast() brightness()
   sepia() grayscale(). Pictures/videos get the exact inverse of the first
   four, so they look normal. The text color is pre-computed through the
   inverse of the whole chain, so it ends up exactly as chosen on screen. */
const FLOW_DARK_DEFAULTS = {
  darkness: 80,        // 0 = dark grey background … 100 = pure black
  brightness: 100,     // 50 – 150 %
  contrast: 100,       // 50 – 150 %
  sepia: 0,            // 0 – 100 %
  grayscale: 0,        // 0 – 100 %
  text: "original",    // original | soft | white | warm | accent | custom
  textColor: "#e6e6e9",
  textOnDark: false,   // also recolor text on pages that are dark by themselves
};
const FLOW_TEXT_PRESETS = { soft: "#d6d6dc", white: "#ffffff", warm: "#efe3cf" };

function flowDarkParams(d) {
  d = { ...FLOW_DARK_DEFAULTS, ...(d || {}) };
  // darkness lifts the black of the background via contrast (0.62 … 1)
  const c = Math.max(0.3, (0.62 + 0.38 * d.darkness / 100) * (d.contrast / 100));
  const b = Math.max(0.3, d.brightness / 100);
  return { d, c, b, sepia: d.sepia / 100, gray: d.grayscale / 100 };
}
function flowDarkFilters(dark) {
  const p = flowDarkParams(dark);
  const tail = [p.sepia ? `sepia(${p.sepia})` : "", p.gray ? `grayscale(${p.gray})` : ""].filter(Boolean).join(" ");
  return {
    page: `invert(1) hue-rotate(180deg) contrast(${p.c.toFixed(3)}) brightness(${p.b.toFixed(3)})${tail ? " " + tail : ""}`,
    media: `brightness(${(1 / p.b).toFixed(3)}) contrast(${(1 / p.c).toFixed(3)}) hue-rotate(180deg) invert(1)`,
    bg: flowDarkScreenColor(dark, "#ffffff"),       // what a white page turns into
  };
}

// affine color maps: { m: 3x3, o: [3] }  ->  v' = m·v + o
function _aff(m, o) { return { m, o: o || [0, 0, 0] }; }
function _compose(A, B) {          // first A, then B
  const m = [0, 1, 2].map((i) => [0, 1, 2].map((j) => B.m[i][0] * A.m[0][j] + B.m[i][1] * A.m[1][j] + B.m[i][2] * A.m[2][j]));
  const o = [0, 1, 2].map((i) => B.m[i][0] * A.o[0] + B.m[i][1] * A.o[1] + B.m[i][2] * A.o[2] + B.o[i]);
  return { m, o };
}
function _darkChain(dark) {
  const p = flowDarkParams(dark);
  const I3 = (k) => [[k, 0, 0], [0, k, 0], [0, 0, k]];
  const cs = Math.cos(Math.PI), sn = Math.sin(Math.PI);
  const hue = [
    [0.213 + cs * 0.787 - sn * 0.213, 0.715 - cs * 0.715 - sn * 0.715, 0.072 - cs * 0.072 + sn * 0.928],
    [0.213 - cs * 0.213 + sn * 0.143, 0.715 + cs * 0.285 + sn * 0.140, 0.072 - cs * 0.072 - sn * 0.283],
    [0.213 - cs * 0.213 - sn * 0.787, 0.715 - cs * 0.715 + sn * 0.715, 0.072 + cs * 0.928 + sn * 0.072],
  ];
  const s = 1 - p.sepia, g = 1 - p.gray;
  const sepia = [
    [0.393 + 0.607 * s, 0.769 - 0.769 * s, 0.189 - 0.189 * s],
    [0.349 - 0.349 * s, 0.686 + 0.314 * s, 0.168 - 0.168 * s],
    [0.272 - 0.272 * s, 0.534 - 0.534 * s, 0.131 + 0.869 * s],
  ];
  const gray = [
    [0.2126 + 0.7874 * g, 0.7152 - 0.7152 * g, 0.0722 - 0.0722 * g],
    [0.2126 - 0.2126 * g, 0.7152 + 0.2848 * g, 0.0722 - 0.0722 * g],
    [0.2126 - 0.2126 * g, 0.7152 - 0.7152 * g, 0.0722 + 0.9278 * g],
  ];
  let A = _aff(I3(-1), [1, 1, 1]);                                  // invert(1)
  A = _compose(A, _aff(hue));                                       // hue-rotate(180deg)
  A = _compose(A, _aff(I3(p.c), [0.5 - 0.5 * p.c, 0.5 - 0.5 * p.c, 0.5 - 0.5 * p.c]));
  A = _compose(A, _aff(I3(p.b)));
  if (p.sepia) A = _compose(A, _aff(sepia));
  if (p.gray) A = _compose(A, _aff(gray));
  return A;
}
const _hexRgb = (h) => { h = h.length === 4 ? "#" + [...h.slice(1)].map((c) => c + c).join("") : h; return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
const _rgbHex = (v) => "#" + v.map((x) => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, "0")).join("");
function flowDarkScreenColor(dark, hex) {         // page color -> color seen on screen
  const A = _darkChain(dark), v = _hexRgb(hex);
  return _rgbHex([0, 1, 2].map((i) => A.m[i][0] * v[0] + A.m[i][1] * v[1] + A.m[i][2] * v[2] + A.o[i]));
}
function flowDarkSourceColor(dark, hex) {         // wanted screen color -> color to set in the page
  const A = _darkChain(dark), t = _hexRgb(hex).map((x, i) => x - A.o[i]), m = A.m;
  const det = m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  if (Math.abs(det) < 1e-6) return hex;
  const inv = [
    [(m[1][1] * m[2][2] - m[1][2] * m[2][1]) / det, (m[0][2] * m[2][1] - m[0][1] * m[2][2]) / det, (m[0][1] * m[1][2] - m[0][2] * m[1][1]) / det],
    [(m[1][2] * m[2][0] - m[1][0] * m[2][2]) / det, (m[0][0] * m[2][2] - m[0][2] * m[2][0]) / det, (m[0][2] * m[1][0] - m[0][0] * m[1][2]) / det],
    [(m[1][0] * m[2][1] - m[1][1] * m[2][0]) / det, (m[0][1] * m[2][0] - m[0][0] * m[2][1]) / det, (m[0][0] * m[1][1] - m[0][1] * m[1][0]) / det],
  ];
  return _rgbHex([0, 1, 2].map((i) => inv[i][0] * t[0] + inv[i][1] * t[1] + inv[i][2] * t[2]));
}
// the text color the user wants on screen (null = keep the page's own)
function flowDarkTextColor(dark, accent) {
  const d = { ...FLOW_DARK_DEFAULTS, ...(dark || {}) };
  if (d.text === "original") return null;
  if (d.text === "accent") return accent || "#ff7a95";
  if (d.text === "custom") return /^#[0-9a-f]{3,6}$/i.test(d.textColor) ? d.textColor : null;
  return FLOW_TEXT_PRESETS[d.text] || null;
}

Object.assign(globalThis, {
  FLOW_IS_FIREFOX, FLOW_DEFAULTS, FLOW_I18N, FLOW_HEX, FLOW_VOL_DEFAULTS,
  FLOW_ICON_PATHS, FLOW_CMD_ICONS, FLOW_COMMANDS, FLOW_PALETTES,
  FLOW_YT_DEFAULTS, FLOW_YTM_DEFAULTS, FLOW_DARK_DEFAULTS, FLOW_TEXT_PRESETS,
  flowContextAlive, flowStorageGet, flowLoad, flowT, flowThemeTokens, flowApplyColors,
  flowOverlayVars, flowSyncSlider, flowResetVolumeHud, flowShowVolumeHud,
  flowEl, flowIcon, flowHost, flowAgo, flowIsLight, flowMix,
  flowSetThemes, flowAllThemes, flowPaletteFor, flowYtColors,
  flowDarkParams, flowDarkFilters, flowDarkScreenColor, flowDarkSourceColor, flowDarkTextColor,
});
})();
