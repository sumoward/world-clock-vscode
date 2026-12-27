import * as vscode from "vscode";
import {
  COLOUR_PRESETS, ClockConfig, DEFAULT_ZONES, ZoneEntry, allZones, escapeStatusBarText,
  isValidZone, moveZone, normalizeHexColor, resolveZoneColor, sanitizeConfig, tooltipMarkdown,
  zoneStatusText,
} from "./clock";

const BASE_PRIORITY = 100;
let items: vscode.StatusBarItem[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
let cachedConfig: ClockConfig | undefined;

function readConfig(): ClockConfig {
  const c = vscode.workspace.getConfiguration("worldClock");
  cachedConfig = sanitizeConfig({
    zones: c.get<ZoneEntry[]>("zones"),
    hour12: c.get<boolean>("hour12"),
    showSeconds: c.get<boolean>("showSeconds"),
    regionColors: c.get<boolean>("regionColors"),
    theme: c.get<ClockConfig["theme"]>("theme"),
  });
  return cachedConfig;
}

function getConfig(): ClockConfig {
  return cachedConfig ?? readConfig();
}

function configTarget(conf: vscode.WorkspaceConfiguration, key: string): vscode.ConfigurationTarget {
  return conf.inspect(key)?.workspaceValue !== undefined
    ? vscode.ConfigurationTarget.Workspace
    : vscode.ConfigurationTarget.Global;
}

async function saveZones(zones: ZoneEntry[]): Promise<void> {
  const conf = vscode.workspace.getConfiguration("worldClock");
  await conf.update("zones", zones, configTarget(conf, "zones"));
}

function syncItemPool(count: number): void {
  while (items.length > count) {
    items.pop()?.dispose();
  }
  while (items.length < count) {
    const idx = items.length;
    const sb = vscode.window.createStatusBarItem(
      vscode.StatusBarAlignment.Right, BASE_PRIORITY - idx);
    sb.command = "worldClock.configure";
    sb.name = "World Clock";
    items.push(sb);
  }
}

function scheduleNextTick(): void {
  if (timer) clearTimeout(timer);
  const cfg = getConfig();
  const now = Date.now();
  const delay = cfg.showSeconds
    ? 1000 - (now % 1000) + 25
    : 60000 - (now % 60000) + 50;
  timer = setTimeout(() => {
    render();
    scheduleNextTick();
  }, delay);
}

function render(): void {
  const cfg = getConfig();
  syncItemPool(cfg.zones.length);
  const now = new Date();
  const themeKind = vscode.window.activeColorTheme.kind;
  const isHighContrast = themeKind === vscode.ColorThemeKind.HighContrast
    || themeKind === vscode.ColorThemeKind.HighContrastLight;
  const hostIsDark = themeKind === vscode.ColorThemeKind.Dark
    || themeKind === vscode.ColorThemeKind.HighContrast;
  const isDark = cfg.theme === "dark" || (cfg.theme === "auto" && hostIsDark);
  const tooltip = new vscode.MarkdownString(tooltipMarkdown(now, cfg));
  cfg.zones.forEach((z, idx) => {
    const sb = items[idx];
    const text = zoneStatusText(now, z, cfg);
    sb.text = idx === 0
      ? `$(clock) ${escapeStatusBarText(text)}`
      : escapeStatusBarText(text);
    sb.accessibilityInformation = { label: `World Clock: ${text}`, role: "button" };
    sb.tooltip = tooltip;
    sb.color = (cfg.regionColors && !isHighContrast) ? resolveZoneColor(z, isDark) : undefined;
    sb.backgroundColor = undefined;
    sb.show();
  });
}

async function configure(): Promise<void> {
  const cfg = readConfig();
  const pick = await vscode.window.showQuickPick([
    { label: "$(add) Add zone", action: "add" },
    { label: "$(trash) Remove zone", action: "remove" },
    { label: "$(arrow-up) Move zone up", action: "up" },
    { label: "$(arrow-down) Move zone down", action: "down" },
    { label: "$(edit) Rename label", action: "rename" },
    { label: "$(symbol-color) Set zone colour", action: "colour" },
    { label: `$(paintcan) Toggle region colours (now ${cfg.regionColors ? "on" : "off"})`, action: "regionColors" },
    { label: `$(clock) Toggle 12/24-hour (now ${cfg.hour12 ? "12h" : "24h"})`, action: "hour12" },
    { label: `$(watch) Toggle seconds (now ${cfg.showSeconds ? "on" : "off"})`, action: "seconds" },
    { label: `$(color-mode) Theme: ${cfg.theme}`, action: "theme" },
    { label: "$(discard) Reset to defaults", action: "reset" },
    { label: "$(settings-gear) Open settings", action: "settings" },
  ], { placeHolder: "World Clock — configure" });
  if (!pick) return;
  const conf = vscode.workspace.getConfiguration("worldClock");
  const chooseZone = async (placeHolder: string) =>
    vscode.window.showQuickPick(
      cfg.zones.map((z, i) => ({
        label: `${z.label} — ${z.zone}${z.color ? ` (${z.color})` : ""}`,
        index: i,
      })),
      { placeHolder });
  switch (pick.action) {
    case "add": {
      const choice = await vscode.window.showQuickPick([
        { label: "$(edit) Enter custom IANA time zone...", zone: undefined },
        ...allZones().map(zone => ({ label: zone, zone })),
      ], { placeHolder: "IANA time zone" });
      if (!choice) return;
      const zone = choice.zone ?? (await vscode.window.showInputBox({
        prompt: "Enter an IANA time zone",
        validateInput: value => isValidZone(value.trim()) ? undefined : "Enter a valid IANA time zone.",
      }))?.trim();
      if (!zone || !isValidZone(zone)) return;
      const defaultLabel = zone.split("/").pop()?.replace(/_/g, " ") ?? zone;
      const label = await vscode.window.showInputBox({
        prompt: "Label", value: defaultLabel });
      if (label === undefined) return;
      await saveZones([...cfg.zones, { zone, label: label.trim() || defaultLabel }]);
      break;
    }
    case "remove": {
      if (cfg.zones.length <= 1) {
        vscode.window.showInformationMessage("World Clock: keep at least one time zone.");
        return;
      }
      const z = await chooseZone("Remove which zone?");
      if (z) await saveZones(cfg.zones.filter((_, i) => i !== z.index));
      break;
    }
    case "up": case "down": {
      const z = await chooseZone(`Move which zone ${pick.action}?`);
      if (z) await saveZones(moveZone(cfg.zones, z.index, pick.action === "up" ? -1 : 1));
      break;
    }
    case "rename": {
      const z = await chooseZone("Rename which label?");
      if (!z) return;
      const label = await vscode.window.showInputBox(
        { prompt: "Label", value: cfg.zones[z.index].label });
      const trimmed = label?.trim();
      if (trimmed) {
        const zones = cfg.zones.map((e, i) => i === z.index ? { ...e, label: trimmed } : e);
        await saveZones(zones);
      }
      break;
    }
    case "colour": {
      const z = await chooseZone("Set colour for which zone?");
      if (!z) return;
      const current = cfg.zones[z.index];
      const choice = await vscode.window.showQuickPick([
        { label: "$(sparkle) Auto (national colour default)", value: "" },
        { label: "$(edit) Enter custom hex colour (#RRGGBB)...", value: "__custom__" },
        ...COLOUR_PRESETS.map(p => ({ label: `${p.name} (${p.hex})`, value: p.hex })),
      ], { placeHolder: `Colour for ${current.label}` });
      if (!choice) return;
      let nextColor: string | undefined;
      if (choice.value === "__custom__") {
        const entered = await vscode.window.showInputBox({
          prompt: "Hex colour (#RRGGBB) or leave blank for national default",
          value: current.color ?? "",
          validateInput: v => !v.trim() || normalizeHexColor(v)
            ? undefined : "Enter a hex colour like #0C7038.",
        });
        if (entered === undefined) return;
        nextColor = normalizeHexColor(entered);
      } else {
        nextColor = normalizeHexColor(choice.value);
      }
      // Update only the target entry's color on the raw settings array so
      // long labels or unrelated entries are never truncated by display sanitization.
      const rawZones = conf.get<ZoneEntry[]>("zones");
      const validRawIndices = Array.isArray(rawZones)
        ? rawZones.reduce<number[]>((acc, e, idx) => {
          if (e && isValidZone(e.zone)) acc.push(idx);
          return acc;
        }, [])
        : [];
      const baseZones: ZoneEntry[] = validRawIndices.length > 0 && Array.isArray(rawZones)
        ? rawZones.map(e => (e && typeof e === "object" ? { ...e } : e))
        : DEFAULT_ZONES.map(e => ({ ...e }));
      const rawIdx = validRawIndices.length > 0 ? validRawIndices[z.index] : z.index;
      if (rawIdx !== undefined && baseZones[rawIdx]) {
        const updated: ZoneEntry = { ...baseZones[rawIdx] };
        if (nextColor) updated.color = nextColor;
        else delete updated.color;
        baseZones[rawIdx] = updated;
      }
      await saveZones(baseZones);
      break;
    }
    case "regionColors":
      await conf.update("regionColors", !cfg.regionColors, configTarget(conf, "regionColors")); break;
    case "hour12":
      await conf.update("hour12", !cfg.hour12, configTarget(conf, "hour12")); break;
    case "seconds":
      await conf.update("showSeconds", !cfg.showSeconds, configTarget(conf, "showSeconds")); break;
    case "theme": {
      const theme = await vscode.window.showQuickPick(["auto", "light", "dark"],
        { placeHolder: "Theme (auto follows VS Code)" });
      if (theme) await conf.update("theme", theme, configTarget(conf, "theme"));
      break;
    }
    case "reset": {
      await saveZones(DEFAULT_ZONES.map(z => ({ ...z })));
      await conf.update("hour12", false, configTarget(conf, "hour12"));
      await conf.update("showSeconds", false, configTarget(conf, "showSeconds"));
      await conf.update("theme", "auto", configTarget(conf, "theme"));
      break;
    }
    case "settings":
      await vscode.commands.executeCommand(
        "workbench.action.openSettings", "@ext:sumoward.world-clock"); break;
  }
  readConfig();
  render();
  scheduleNextTick();
}

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand("worldClock.configure", configure),
    vscode.commands.registerCommand("worldClock.refresh", () => {
      readConfig();
      render();
      scheduleNextTick();
    }),
    vscode.workspace.onDidChangeConfiguration(e => {
      if (e.affectsConfiguration("worldClock")) {
        readConfig();
        render();
        scheduleNextTick();
      }
    }),
    vscode.window.onDidChangeActiveColorTheme(render),
  );
  readConfig();
  render();
  scheduleNextTick();
  context.subscriptions.push({
    dispose: () => {
      if (timer) clearTimeout(timer);
      timer = undefined;
      cachedConfig = undefined;
      while (items.length) items.pop()?.dispose();
    },
  });
}

export function deactivate(): void {
  if (timer) clearTimeout(timer);
  timer = undefined;
  cachedConfig = undefined;
  while (items.length) items.pop()?.dispose();
}
