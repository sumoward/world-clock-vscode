# Changelog

## 1.2.1 — 2026-12-27

- Preserve full labels, colour overrides, and other entries in `worldClock.zones` when adding, removing, moving, or renaming clocks.

## 1.2.0 — 2026-12-27

- Give each status-bar clock a national flag accent, with a Financial Times fallback for zones without a national colour. Add optional per-clock hex overrides and a setting to turn region colours off. Default shades adapt to light and dark themes; overrides retain their exact colour, and high contrast themes retain VS Code's own foreground.

## 1.1.0 — 2026-12-26

- Aligned clock updates with minute or second boundaries, added a tabular hover tooltip and an accessible status-bar label, and let VS Code supply the status-bar colours in auto mode. (#1)
- Added **Reset to defaults**, prevented removing the last clock, and made **World Clock: Refresh** reread settings and reschedule updates. (#1, #7)
- Fixed configuration changes to respect existing workspace overrides per setting. Added custom IANA time zone entry and ensured the picker lists UTC and the default zones. (#7)
- Preserved existing label whitespace when saving zones, kept display labels on one line, and escaped labels in the status bar and tooltip. Fixed tooltip labels containing `<`, `>`, `~` or `&` being dropped or reformatted. (#7, #9)
- Enabled the clock in Restricted Mode (untrusted folders). (#9)
- Updated the README and wiki with Marketplace and local installation, configuration, and publishing instructions. (#8)
- Added the extension icon to the repository, compilation before packaging, CI checks for tests and VSIX creation, and Dependabot updates. Expanded tests for the extension lifecycle, refresh, and configuration. (#1, #7)

## 1.0.0 — 2026-12-24
- Initial release: status-bar world clock, defaults Bangalore/Dublin/New York/Toronto, click-to-configure (add/remove/reorder/rename, 12/24h, seconds, theme auto/light/dark), FT colours.
