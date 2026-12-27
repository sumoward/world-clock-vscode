# Configure

Click the status bar clock or run **World Clock: Configure** from the Command Palette.

- Select **Add zone** and pick a listed zone. If it isn't listed, choose **Enter custom IANA time zone...**, enter a valid identifier (such as `US/Eastern`), and confirm the label.
- Remove or reorder zones, or rename their labels. The picker won't let you remove the last zone. When reading settings, the extension skips invalid zone IDs and uses the four defaults if the list is empty or no valid zones remain.
- Toggle 12/24-hour time or seconds, or choose a theme for the shared clock display. **Reset to defaults** restores the four default zones (without overrides), region colours on, 24-hour time, seconds off, and the `auto` theme. **Open settings** opens the extension's settings in VS Code.

You can also edit these in the Settings UI or `settings.json`:

| Setting | Behavior |
| --- | --- |
| `worldClock.zones` | Ordered array of entries such as `{ "zone": "Europe/Dublin", "label": "Dublin", "color": "#7e38b7" }`. Omit `color` to use a national flag accent or the Financial Times claret/salmon fallback for zones such as UTC. Defaults to Bangalore (`Asia/Kolkata`), Dublin (`Europe/Dublin`), New York (`America/New_York`), and Toronto (`America/Toronto`). |
| `worldClock.regionColors` | Defaults to `true` (separate clocks with national or custom colours). Set it to `false` to use a single status-bar item. |
| `worldClock.hour12` | Defaults to `false` (24-hour time); set it to `true` for 12-hour time. |
| `worldClock.showSeconds` | Defaults to `false` (updates every minute); set it to `true` to show seconds and update every second. |
| `worldClock.theme` | With region colours off, `auto` (default) leaves the foreground to VS Code; `light` uses ink (`#33302e`); `dark` uses salmon (`#fff1e5`). No mode overrides the background. |

Each override is a six-digit hex colour (`#RRGGBB`). Clocks for the same zone can have different labels and overrides. Overrides are used exactly as entered, so choose sufficient contrast with your status bar. Default accents adapt to built-in status-bar backgrounds and opaque backgrounds set through `workbench.colorCustomizations`, or use a light/dark shade if the background is unknown. High contrast themes use VS Code's own foreground.

For each setting changed through **World Clock: Configure**, the extension updates the workspace value if that setting already has a workspace override; otherwise it updates the user value. Run **World Clock: Refresh** from the Command Palette to reread settings and redraw the clocks immediately.
