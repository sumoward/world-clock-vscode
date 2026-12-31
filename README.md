# World Clock for VS Code — Bangalore · Dublin · New York · Toronto

A configurable world clock in the VS Code status bar, matching the
JetBrains, Chrome, Omarchy and Herdr World Clock surfaces.

Defaults: **Bangalore** (Asia/Kolkata), **Dublin** (Europe/Dublin),
**New York** (America/New_York), **Toronto** (America/Toronto).

## Features
1. Status-bar clocks update every minute by default, or every second when `showSeconds` is enabled. Hover for the local time, date, UTC offset, and day/night for each zone.
2. Click the clock or run **World Clock: Configure** from the Command Palette. Use **Add zone** to pick a listed zone or select **Enter custom IANA time zone...** for an unlisted one. You can reorder zones, rename labels, and remove zones except for the last one. If the configured list is empty or has no valid zones, the clock shows the four defaults.
3. Toggle 12/24-hour time or seconds, choose a theme for the shared display, use **Reset to defaults**, or choose **Open settings**. Changes made through **World Clock: Configure** update each setting's workspace override if one exists, or its user value otherwise. Run **World Clock: Refresh** to reread settings and redraw the clocks immediately.
4. Clocks use national flag accents by default, with a Financial Times claret/salmon fallback for zones such as UTC. Default shades adapt to light and dark themes. Set an optional `"color": "#7e38b7"` on any entry in `worldClock.zones` to use that exact colour; choose one that contrasts with your status bar. Turn off `worldClock.regionColors` to use the traditional shared clock display. See the [configuration guide](docs/configure.md).

## Install
World Clock requires VS Code 1.85 or later.

- **Marketplace:** Install [World Clock by sumoward](https://marketplace.visualstudio.com/items?itemName=sumoward.world-clock) from the Extensions view, or run `code --install-extension sumoward.world-clock`.
- **Local build:** Use Node.js 22 (as in CI). From the repository root, run `npm ci && npm run package` to create `world-clock-1.2.1.vsix`. Choose **Extensions → … → Install from VSIX…** or run `code --install-extension world-clock-1.2.1.vsix`.

## Develop
1. Run `npm ci` with Node.js 22.
2. Run `npm test` to compile TypeScript and run the clock and extension tests.
3. To try the compiled extension in a VS Code Extension Development Host, run `code --extensionDevelopmentPath="$PWD"` from the repository root. The repository does not include a `.vscode/launch.json`.

## Publish (Marketplace)
See the [publishing guide](docs/publish.md) for command-line publishing and manual VSIX upload.

[JetBrains](https://github.com/sumoward/world-clock-jetbrains) ·
[Chrome](https://github.com/sumoward/world-clock-chrome) ·
[Omarchy](https://github.com/sumoward/omarchy-world-clock) ·
[Herdr](https://github.com/sumoward/world-clock-herdr)

World Clock family: [VS Code](https://github.com/sumoward/world-clock-vscode) · [JetBrains](https://github.com/sumoward/world-clock-jetbrains) · [Herdr](https://github.com/sumoward/world-clock-herdr) · [Chrome](https://github.com/sumoward/world-clock-chrome) · [Omarchy](https://github.com/sumoward/omarchy-world-clock).
