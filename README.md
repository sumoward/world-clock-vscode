# World Clock for VS Code — Bangalore · Dublin · New York · Toronto

A configurable world clock in the VS Code status bar, matching the
JetBrains, Chrome, Omarchy and Herdr World Clock surfaces.

Defaults: **Bangalore** (Asia/Kolkata), **Dublin** (Europe/Dublin),
**New York** (America/New_York), **Toronto** (America/Toronto).

## Features
1. Status-bar clocks update every minute by default, or every second when `showSeconds` is enabled; hover for date, UTC offset and day/night per zone.
2. Click the status bar item to configure: add any IANA zone, remove, move up/down, rename labels, toggle 12/24-hour and seconds, choose theme.
3. Settings under `worldClock.*` (`zones`, `hour12`, `showSeconds`, `theme`) — edit in Settings UI or `settings.json`.
4. Financial Times colours where VS Code allows: salmon (#fff1e5), ink (#33302e), claret (#990f3d). `theme: auto` follows the VS Code colour theme; `light`/`dark` override. VS Code exposes no arbitrary status-bar background API, so the foreground carries the FT palette over a themed status-bar surface.

## Install (local)
1. `npm install && npm run package` — produces `world-clock-1.0.0.vsix`.
2. VS Code: Extensions view → `…` → Install from VSIX…, or `code --install-extension world-clock-1.0.0.vsix`.

## Develop
1. `npm install`
2. `npm test` — compiles TypeScript and runs node:test suites (formatting, DST, config sanitising, reorder, FT colours).
3. Press F5 in VS Code for an Extension Development Host.

## Publish (Marketplace)
Publisher `sumoward` must exist on the VS Code Marketplace (Azure DevOps
organisation + Personal Access Token with Marketplace > Manage scope).
Then `npx vsce login sumoward` and `npm run publish`, or upload the
`.vsix` manually at marketplace.visualstudio.com/manage. See docs/publish.md.

MIT licence. Part of the World Clock family:
[JetBrains](https://github.com/sumoward/world-clock-jetbrains) ·
[Chrome](https://github.com/sumoward/world-clock-chrome) ·
[Omarchy](https://github.com/sumoward/omarchy-world-clock) ·
[Herdr](https://github.com/sumoward/world-clock-herdr)
