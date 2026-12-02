# Mac Keys — macOS 27 Shortcut Guide

A small cross-browser extension for quickly looking up macOS 27.x keyboard shortcuts.

- **Toolbar popup** with an autofocused search box and a random shortcut card every time it opens.
- **Expand to tab** for a roomier, multi-column full reference.
- Search by action, description, app context, keyword, category, key symbol (`⌘`, `⇧`) or key name (`cmd`, `shift`).
- Every result shows where it applies, such as **Finder**, **Text fields**, or **System-wide**.
- A **Mac / Windows** toggle relabels `⌘` as `Win`, `⌥` as `Alt`, and similar, for Windows keyboards used with a Mac.
- Category filters, keyboard navigation, and one-click copy of the key combination.
- Works **offline** — the shortcut data ships inside the extension and no network requests are made.
- One WXT/TypeScript codebase builds for **Chrome** and **Firefox** (Manifest V3 for both).

## Requirements

- Node.js 20+ and npm
- Python 3 only if you want to regenerate the icons

## Getting started

```bash
npm install
npm run dev:chrome     # Chrome/Chromium with hot reload
npm run dev:firefox    # Firefox with hot reload (uses web-ext)
```

Other useful commands:

```bash
npm test               # Vitest: search ranking + random selection
npm run typecheck      # tsc --noEmit (runs wxt prepare first)
npm run build          # production build for Chrome
npm run build:chrome   # same as above, explicit
npm run build:firefox  # production build for Firefox
npm run zip            # store-ready ZIPs in .output/
npm run icons          # regenerate public/icons/*.png
```

## Loading a production build manually

- **Chrome:** open `chrome://extensions`, enable *Developer mode*, choose *Load unpacked*, and select `.output/chrome-mv3/`.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, choose *Load Temporary Add-on*, and select `.output/firefox-mv3/manifest.json`.

For a persistent Firefox dev install, `npm run dev:firefox` uses `web-ext run` with a temporary profile.

## Project layout

```
src/
├─ data/shortcuts.json        # curated macOS 27 dataset (234 shortcuts)
├─ entrypoints/
│  ├─ popup/                  # toolbar popup
│  └─ reference/              # expand-to-tab full reference
├─ lib/
│  ├─ search.ts               # tokenisation, aliases, scoring
│  ├─ keyboard.ts             # Mac/Windows key label mapping
│  ├─ random.ts               # random pick without immediate repeats
│  ├─ storage.ts              # remembers last random shortcut + keyboard mode
│  └─ ui.ts                   # shared UI for popup + reference tab
├─ styles/app.css             # macOS-like light/dark theme
└─ types.ts
public/icons/                 # 16/32/48/128 px icons
scripts/generate-icons.py     # dependency-free PNG icon generator
tests/                        # Vitest unit tests
```

## Shortcut data

The dataset in `src/data/shortcuts.json` is curated from Apple's [Mac keyboard shortcuts](https://support.apple.com/en-us/102650) reference (published 14 September 2026 for macOS 27 Golden Gate), plus corroborating Apple guides and well-known reference sites. Descriptions are condensed and rephrased rather than copied verbatim.

Sources used for shortcuts outside Apple's main shortcut article include:

- [Apple: Take a screenshot on Mac](https://support.apple.com/en-us/102646)
- [Apple: Human Interface Guidelines — Keyboards](https://developer.apple.com/design/human-interface-guidelines/keyboards.md)
- [Apple: Window tiling icons & keyboard shortcuts](https://support.apple.com/guide/mac-help/mchl9674d0b0/15.0/mac/15.0)
- [Apple: Keyboard Viewer](https://support.apple.com/guide/mac-help/mchlp1015/14.0/mac/14.0) and [Type special characters and symbols](https://support.apple.com/guide/mac-help/type-special-characters-symbols-mchlp1560/mac)
- [jlevy/macos-shortcuts](https://github.com/jlevy/macos-shortcuts) (CC BY-SA 4.0; rephrased and attributed here)
- [Macworld macOS cheat sheet](https://macworld.com/article/3144751/macos-cheat-sheet-mac-keyboard-shortcuts.html), [MacRumors](https://www.macrumors.com/how-to/show-hidden-files-on-a-mac/), and [OSXDaily](https://osxdaily.com/2018/02/12/show-hidden-files-mac-keyboard-shortcut)

The new `symbols` category covers US-layout punctuation and symbol entry (dashes, ellipsis, smart quotes, copyright, and similar). Symbol mappings can differ on other keyboard layouts.

Each record looks like:

```json
{
  "id": "screenshot-selection",
  "action": "Screenshot Selection",
  "keys": ["⇧", "⌘", "4"],
  "category": "screenshots-siri",
  "description": "Capture a chosen portion of the screen.",
  "context": "Screenshots",
  "keywords": ["capture", "crop", "image"],
  "since": "27",
  "sources": ["https://support.apple.com/en-us/102650"]
}
```

- `context` says where the shortcut applies, such as `Finder`, `Text fields`, or `System-wide`; it is searchable and shown inline in results.
- `keywords` improve search without cluttering the UI.
- `also` records an alternate key combination shown as a small hint.
- `since` adds a "macOS 27" / "macOS 26" badge for version-specific shortcuts.
- `sources` lists URLs supporting the shortcut; `notes` records caveats such as layout or version limits.
- Shortcuts can vary by app, keyboard layout, language, macOS version, and user settings. The reference notes this too.

To update for a future macOS release, edit the JSON, adjust `meta.macOS` and version badges, then run `npm test` and `npm run build`.

## Privacy & permissions

- `storage` — remembers the last random shortcut so it isn't shown twice in a row, plus the Mac/Windows keyboard-label preference.
- `clipboardWrite` — copies a shortcut when you click a result or press Enter.
- No host permissions, analytics, remote scripts, or data collection. Firefox's `data_collection_permissions.required` is set to `["none"]`.
- The hosted privacy policy is at <https://markslaffan.github.io/macshortcuts/privacy.html>; its source is [`docs/privacy.html`](docs/privacy.html).

## Attribution

Shortcut information is derived from the sources listed above. Material adapted from [jlevy/macos-shortcuts](https://github.com/jlevy/macos-shortcuts) is used under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) and has been rephrased. This project is not affiliated with or endorsed by Apple. "Mac", "macOS", and related names are trademarks of Apple Inc.

## Store packaging

`npm run zip` produces one ZIP per browser in `.output/`. Before submitting, add store screenshots of the popup and full reference tab, and use a listing description based on the feature list above.
