# Changelog

## [Unreleased]

- Aligned updates with minute or second boundaries, added a tabular hover tooltip and an accessible status-bar label, and let VS Code supply the status-bar colours in auto mode. Added compilation before packaging and CI checks for tests and VSIX creation. (#1)
- Fixed configuration changes to respect existing workspace overrides per setting. Added custom IANA time zone entry and ensured the picker lists UTC and the default zones. (#7)
- Preserved existing label whitespace when saving zones, kept display labels on one line, and escaped labels in the status bar and tooltip. Added tests for the extension lifecycle, refresh, and configuration. (#7)
- The clock now runs in Restricted Mode (untrusted folders) instead of being disabled.
- Fixed the hover tooltip dropping or reformatting labels containing `<`, `>`, `~` or `&`.

## 1.0.0 — 2026-12-24
- Initial release: status-bar world clock, defaults Bangalore/Dublin/New York/Toronto, click-to-configure (add/remove/reorder/rename, 12/24h, seconds, theme auto/light/dark), FT colours.
