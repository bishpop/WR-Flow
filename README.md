# WR-Flow (Windrad Flow for Chromium)

A modular Zen / Arc-inspired browser toolkit for **Chromium-based browsers** (**Vivaldi, Brave, Chrome, Edge, Opera**), styled with a unified frosted glassmorphism UI and shared themes.

Every feature is an independent module you can toggle on or off in the settings — disabled modules do not run.

## Modules

| Module | What it does |
|---|---|
| **Command bar** | Floating quick-switcher for open tabs, bookmarks, history, commands (`>`) and web search |
| **Toolbar menu** | Compact glass popup with search, now playing, page actions, volume booster, spaces and archive |
| **Themes** | Built-in dark & light themes (*Windrad*, *Aurora*, *Lavender Night*, *Ember*, *Deep Sea*, *Cherry Blossom*, *Graphite*, *Warm Dark*, *Soft Night*, *Lavender Mist*, *Paper*) plus custom theme editor |
| **Optional Start Page** | Built-in *Windrad Start* (clock, quick links, notes, to-do, custom background) — toggleable, leaves browser default new tab untouched when off |
| **YouTube** | Hide distractions (Shorts + Shorts→Watch redirect, comments, sidebar, feed, endcards, live chat), custom theme colors & frosted glass, quality lock, start volume, right-click + wheel volume |
| **YouTube Music** | Dedicated, independent glassmorphism theme for `music.youtube.com` with adjustable blur strength (8–36 px), seamless backdrop, glass chips/hover cards, start volume and right-click + wheel volume |
| **Instagram & Facebook Reels** | Floating 2-tier glass timeline scrubber on Instagram (seek, playback speed 0.5×–2×, `←/→` ±5 s, auto-hides behind dialogs/share overlays) + right-click + wheel volume & permanent per-site sound lock across replays |
| **Volume Control (up to 600 %)** | Per-tab volume booster with Web Audio soft-limiter, automatic Tab-Boost fallback for DRM/cross-origin media, per-site memory and unified glass Volume HUD |
| **Host-Locked Pinned Tabs** | Keeps pinned tabs on their home host while external links, bookmarks or `Ctrl + L` navigations open in a fresh tab; optional close-protection, auth/SSO passthrough and tab hibernation |
| **Mini Player** | Floating corner player whenever another tab plays audio (*Tiny*, *Minimal*, *With cover*), draggable, adaptive cover colors, Document Picture-in-Picture / mini video window for YouTube |
| **Boosts & Dark Mode** | Per-site element zapper, font/size/hue/saturation tweaks, custom CSS, plus global automatic dark mode for light sites |
| **Notes per Page** | Site-wide or page-specific glass sticky notes (`Alt`-free hotkey configurable) |
| **Auto-Archive Tabs** | Automatically archives inactive tabs after a chosen timeout (excluding pinned, active and optionally audible tabs) |
| **Spaces** | Group tabs into named color/emoji spaces with quick switching |
| **Clean Copy Link** | Copies the current URL with tracking parameters stripped and shows a glass favicon toast |

## Installation (Unpacked MV3 Extension)

1. Clone or download this repository:
   ```bash
   git clone https://github.com/bishpop/WR-Flow.git
   ```
2. Open your browser's extensions page:
   - **Vivaldi:** `vivaldi://extensions`
   - **Brave:** `brave://extensions`
   - **Chrome:** `chrome://extensions`
   - **Edge:** `edge://extensions`
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and select the cloned repository folder (the folder containing `manifest.json`).

## Default Keyboard Shortcuts

Shortcuts can be customized in `chrome://extensions/shortcuts` (or `vivaldi://extensions/shortcuts` / `brave://extensions/shortcuts`):

| Action | Default Shortcut |
|---|---|
| Open Windrad Flow menu | `Alt + Shift + F` |
| Open floating command bar | `Ctrl + Space` |
| Copy cleaned page URL | `Alt + Shift + C` |
| Toggle note for current page | *(unbound by default)* |

## Permissions

Windrad Flow runs **100 % locally** — no telemetry, analytics, or external servers.

| Permission | Purpose |
|---|---|
| `storage`, `unlimitedStorage` | Save settings, custom themes, notes, boosts and per-site preferences locally |
| `tabs`, `webNavigation`, `activeTab` | Command bar tab switching, host-locked pinned tabs, hibernation and page actions |
| `tabCapture`, `offscreen` | Audio Tab-Boost up to 600 % with soft-limiter for protected/cross-origin media |
| `bookmarks`, `history`, `sessions` | Command bar search and restoring closed/archived tabs |
| `alarms` | Periodic auto-archive check |
| `scripting` | Apply boosts, dark mode and UI overlays on active pages |
| `clipboardWrite` | Copy cleaned page links |
| `<all_urls>` | Inject enabled page modules (command bar, notes, boosts, volume, pinned-tab link guard) |

## Languages

English and German (`en`, `de`), switchable directly in Settings → General.

## License

[MIT](LICENSE)
