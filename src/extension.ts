import * as vscode from "vscode";
import {
  ClockConfig, DEFAULT_ZONES, ZoneEntry, allZones, escapeStatusBarText, ftColours, isValidZone,
  moveZone, regionColour, sanitizeConfig, statusClock, statusLine, tooltipMarkdown,
} from "./clock";
import { statusBarBackground } from "./status-bar-background";

const items: vscode.StatusBarItem[] = [];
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

function autoDetectedTheme(workbench: vscode.WorkspaceConfiguration, hostIsDark: boolean): string | undefined {
  const preferences = [...new Set([
    workbench.get<string>("preferredDarkColorTheme", ""),
    workbench.get<string>("preferredLightColorTheme", ""),
  ])];
  const kinds = new Map<string, Set<string>>();
  for (const extension of vscode.extensions.all) {
    const themes = extension.packageJSON.contributes?.themes;
    if (!Array.isArray(themes)) continue;
    for (const theme of themes) {
      const id = theme.id ?? theme.label;
      if (!preferences.includes(id) || typeof theme.uiTheme !== "string") continue;
      const declaredKinds = kinds.get(id) ?? new Set();
      declaredKinds.add(theme.uiTheme);
      kinds.set(id, declaredKinds);
    }
  }
  // The API exposes the active theme kind, not the system mode or the active theme ID.
  const kind = hostIsDark ? "vs-dark" : "vs";
  const possible = preferences.filter(id => !kinds.has(id) || kinds.get(id)?.has(kind));
  if (possible.length === 1 && kinds.get(possible[0])?.size === 1) return possible[0];
  return undefined;
}

function activeStatusBarBackground(hostIsDark: boolean): string | undefined {
  const workbench = vscode.workspace.getConfiguration("workbench");
  const autoDetect = vscode.workspace.getConfiguration("window").get<boolean>("autoDetectColorScheme");
  const theme = autoDetect ? autoDetectedTheme(workbench, hostIsDark) : workbench.get<string>("colorTheme");
  const customizations = workbench.get<Record<string, unknown>>("colorCustomizations", {});
  const debugSession = vscode.debug.activeDebugSession;
  const debugging = !!debugSession && !debugSession.configuration.noDebug;
  const hasWorkspace = !!(vscode.workspace.workspaceFolders?.length || vscode.workspace.workspaceFile);
  return statusBarBackground(theme, customizations, debugging, hasWorkspace);
}

function render(): void {
  const cfg = getConfig();
  const now = new Date();
  const kind = vscode.window.activeColorTheme.kind;
  const hostIsDark = kind === vscode.ColorThemeKind.Dark || kind === vscode.ColorThemeKind.HighContrast;
  const highContrast = kind === vscode.ColorThemeKind.HighContrast
    || kind === vscode.ColorThemeKind.HighContrastLight;
  const perRegion = cfg.regionColors && !highContrast;
  const background = perRegion ? activeStatusBarBackground(hostIsDark) : undefined;
  const count = perRegion ? cfg.zones.length : 1;
  for (const item of items.splice(count)) item.dispose();
  while (items.length < count) {
    const index = items.length;
    const item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100 - index / (index + 1));
    item.command = "worldClock.configure";
    item.name = "World Clock";
    items.push(item);
  }
  const tooltip = new vscode.MarkdownString(tooltipMarkdown(now, cfg));
  for (const [index, item] of items.entries()) {
    const zone = cfg.zones[index];
    const status = perRegion ? statusClock(now, zone, cfg) : statusLine(now, cfg);
    item.text = `${index === 0 ? "$(clock) " : ""}${escapeStatusBarText(status)}`;
    item.accessibilityInformation = { label: `World Clock: ${status}`, role: "button" };
    item.tooltip = tooltip;
    item.color = perRegion ? regionColour(zone, hostIsDark, background)
      : highContrast || cfg.theme === "auto" ? undefined : ftColours(cfg.theme, hostIsDark).foreground;
    item.show();
  }
}

async function configure(): Promise<void> {
  const cfg = readConfig();
  const conf = vscode.workspace.getConfiguration("worldClock");
  const rawZones = conf.get<ZoneEntry[]>("zones");
  const zones = Array.isArray(rawZones) ? [...rawZones] : [];
  const zoneIndices = zones.flatMap((entry, index) => entry && isValidZone(entry.zone) ? [index] : []);
  if (!zoneIndices.length) {
    zoneIndices.push(...DEFAULT_ZONES.map((_, index) => zones.length + index));
    zones.push(...DEFAULT_ZONES);
  }
  const pick = await vscode.window.showQuickPick([
    { label: "$(add) Add zone", action: "add" },
    { label: "$(trash) Remove zone", action: "remove" },
    { label: "$(arrow-up) Move zone up", action: "up" },
    { label: "$(arrow-down) Move zone down", action: "down" },
    { label: "$(edit) Rename label", action: "rename" },
    { label: `$(clock) Toggle 12/24-hour (now ${cfg.hour12 ? "12h" : "24h"})`, action: "hour12" },
    { label: `$(watch) Toggle seconds (now ${cfg.showSeconds ? "on" : "off"})`, action: "seconds" },
    { label: `$(color-mode) Theme: ${cfg.theme}`, action: "theme" },
    { label: "$(discard) Reset to defaults", action: "reset" },
    { label: "$(settings-gear) Open settings", action: "settings" },
  ], { placeHolder: "World Clock — configure" });
  if (!pick) return;
  const chooseZone = async (placeHolder: string) =>
    vscode.window.showQuickPick(
      cfg.zones.map((z, i) => ({ label: `${z.label} — ${z.zone}`, index: i, rawIndex: zoneIndices[i] })),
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
      await saveZones([...zones, { zone, label: label.trim() || defaultLabel }]);
      break;
    }
    case "remove": {
      if (cfg.zones.length <= 1) {
        vscode.window.showInformationMessage("World Clock: keep at least one time zone.");
        return;
      }
      const z = await chooseZone("Remove which zone?");
      if (z) await saveZones(zones.filter((_, i) => i !== z.rawIndex));
      break;
    }
    case "up": case "down": {
      const z = await chooseZone(`Move which zone ${pick.action}?`);
      if (z) {
        const neighbor = zoneIndices[z.index + (pick.action === "up" ? -1 : 1)];
        if (neighbor !== undefined) await saveZones(moveZone(zones, z.rawIndex, neighbor - z.rawIndex));
      }
      break;
    }
    case "rename": {
      const z = await chooseZone("Rename which label?");
      if (!z) return;
      const entry = zones[z.rawIndex];
      const label = await vscode.window.showInputBox(
        { prompt: "Label", value: typeof entry.label === "string" && entry.label.trim()
          ? entry.label : cfg.zones[z.index].label });
      const trimmed = label?.trim();
      if (trimmed) {
        zones[z.rawIndex] = { ...entry, label: trimmed };
        await saveZones(zones);
      }
      break;
    }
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
      await conf.update("regionColors", true, configTarget(conf, "regionColors"));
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
      } else if (e.affectsConfiguration("workbench.colorTheme")
        || e.affectsConfiguration("workbench.colorCustomizations")
        || e.affectsConfiguration("workbench.preferredDarkColorTheme")
        || e.affectsConfiguration("workbench.preferredLightColorTheme")
        || e.affectsConfiguration("window.autoDetectColorScheme")) {
        render();
      }
    }),
    vscode.window.onDidChangeActiveColorTheme(render),
    vscode.workspace.onDidChangeWorkspaceFolders(render),
    vscode.debug.onDidChangeActiveDebugSession(render),
  );
  readConfig();
  render();
  scheduleNextTick();
  context.subscriptions.push({ dispose: deactivate });
}

export function deactivate(): void {
  if (timer) clearTimeout(timer);
  timer = undefined;
  cachedConfig = undefined;
  for (const item of items.splice(0)) item.dispose();
}
