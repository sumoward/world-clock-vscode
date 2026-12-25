# Configure

Click the status bar clock or run **World Clock: Configure** from the Command Palette.

- Select **Add zone** and pick a listed zone. If it isn't listed, choose **Enter custom IANA time zone...**, enter a valid identifier (such as `US/Eastern`), and confirm the label.
- Remove or reorder zones, or rename their labels. The picker won't let you remove the last zone. When reading settings, the extension skips invalid zone IDs and uses the four defaults if the list is empty or no valid zones remain.
- Toggle 12/24-hour time or seconds, or choose a theme. **Reset to defaults** restores the four default zones, 24-hour time, seconds off, and the `auto` theme. **Open settings** opens the extension's settings in VS Code.

You can also edit these in the Settings UI or `settings.json`:

| Setting | Behavior |
| --- | --- |
| `worldClock.zones` | Ordered array of `{ "zone": "Europe/Dublin", "label": "Dublin" }` entries. Defaults to Bangalore (`Asia/Kolkata`), Dublin (`Europe/Dublin`), New York (`America/New_York`), and Toronto (`America/Toronto`). |
| `worldClock.hour12` | Defaults to `false` (24-hour time); set it to `true` for 12-hour time. |
| `worldClock.showSeconds` | Defaults to `false` (updates every minute); set it to `true` to show seconds and update every second. |
| `worldClock.theme` | `auto` (default) leaves the foreground and background to VS Code. `light` uses an ink foreground (`#33302e`); `dark` uses salmon (`#fff1e5`). Neither overrides the status-bar background. |

For each setting changed through **World Clock: Configure**, the extension updates the workspace value if that setting already has a workspace override; otherwise it updates the user value. Run **World Clock: Refresh** from the Command Palette to reread settings and redraw the clocks immediately.
