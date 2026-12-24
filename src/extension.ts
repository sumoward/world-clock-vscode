import * as vscode from "vscode";
import {
  ClockConfig, ZoneEntry, allZones, ftColours, isValidZone, moveZone,
  sanitizeConfig, statusLine, tooltipLines,
} from "./clock";

let item: vscode.StatusBarItem | undefined;
let timer: ReturnType<typeof setInterval> | undefined;

function readConfig(): ClockConfig {
  const c = vscode.workspace.getConfiguration("worldClock");
  return sanitizeConfig({
    zones: c.get<ZoneEntry[]>("zones"),
    hour12: c.get<boolean>("hour12"),
    showSeconds: c.get<boolean>("showSeconds"),
    theme: c.get<ClockConfig["theme"]>("theme"),
  });
}
async function saveZones(zones: ZoneEntry[]): Promise<void> {
  await vscode.workspace.getConfiguration("worldClock")
    .update("zones", zones, vscode.ConfigurationTarget.Global);
}
function render(): void {
  if (!item) return;
  const cfg = readConfig();
  const now = new Date();
  const hostIsDark = vscode.window.activeColorTheme.kind === vscode.ColorThemeKind.Dark
    || vscode.window.activeColorTheme.kind === vscode.ColorThemeKind.HighContrast;
  const colours = ftColours(cfg.theme, hostIsDark);
  item.text = `$(clock) ${statusLine(now, cfg)}`;
  item.tooltip = new vscode.MarkdownString(
    ["**World Clock**", "", ...tooltipLines(now, cfg), "",
     "Click to configure."].join("\n\n"));
  item.color = colours.foreground;
  item.backgroundColor = new vscode.ThemeColor("statusBarItem.warningBackground");
  // VS Code has no arbitrary status-bar background API; warningBackground is
  // the closest themed surface. Foreground carries the FT salmon/ink.
  void colours.background;
  item.show();
}
async function configure(): Promise<void> {
  const cfg = readConfig();
  const pick = await vscode.window.showQuickPick([
    { label: "$(add) Add zone", action: "add" },
    { label: "$(trash) Remove zone", action: "remove" },
    { label: "$(arrow-up) Move zone up", action: "up" },
    { label: "$(arrow-down) Move zone down", action: "down" },
    { label: "$(edit) Rename label", action: "rename" },
    { label: `$(clock) Toggle 12/24-hour (now ${cfg.hour12 ? "12h" : "24h"})`, action: "hour12" },
    { label: `$(watch) Toggle seconds (now ${cfg.showSeconds ? "on" : "off"})`, action: "seconds" },
    { label: `$(color-mode) Theme: ${cfg.theme}`, action: "theme" },
    { label: "$(settings-gear) Open settings", action: "settings" },
  ], { placeHolder: "World Clock — configure" });
  if (!pick) return;
  const conf = vscode.workspace.getConfiguration("worldClock");
  const chooseZone = async (placeHolder: string) =>
    vscode.window.showQuickPick(
      cfg.zones.map((z, i) => ({ label: `${z.label} — ${z.zone}`, index: i })),
      { placeHolder });
  switch (pick.action) {
    case "add": {
      const zone = await vscode.window.showQuickPick(allZones(),
        { placeHolder: "IANA time zone", matchOnDescription: true });
      if (!zone || !isValidZone(zone)) return;
      const label = await vscode.window.showInputBox({
        prompt: "Label", value: zone.split("/").pop()?.replace(/_/g, " ") ?? zone });
      if (label === undefined) return;
      await saveZones([...cfg.zones, { zone, label: label || zone }]);
      break;
    }
    case "remove": {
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
      if (label) {
        const zones = cfg.zones.map((e, i) => i === z.index ? { ...e, label } : e);
        await saveZones(zones);
      }
      break;
    }
    case "hour12":
      await conf.update("hour12", !cfg.hour12, vscode.ConfigurationTarget.Global); break;
    case "seconds":
      await conf.update("showSeconds", !cfg.showSeconds, vscode.ConfigurationTarget.Global); break;
    case "theme": {
      const theme = await vscode.window.showQuickPick(["auto", "light", "dark"],
        { placeHolder: "Theme (auto follows VS Code)" });
      if (theme) await conf.update("theme", theme, vscode.ConfigurationTarget.Global);
      break;
    }
    case "settings":
      await vscode.commands.executeCommand(
        "workbench.action.openSettings", "@ext:sumoward.world-clock"); break;
  }
  render();
}
export function activate(context: vscode.ExtensionContext): void {
  item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  item.command = "worldClock.configure";
  item.name = "World Clock";
  context.subscriptions.push(item);
  context.subscriptions.push(
    vscode.commands.registerCommand("worldClock.configure", configure),
    vscode.commands.registerCommand("worldClock.refresh", render),
    vscode.workspace.onDidChangeConfiguration(e => {
      if (e.affectsConfiguration("worldClock")) render();
    }),
    vscode.window.onDidChangeActiveColorTheme(render),
  );
  render();
  timer = setInterval(render, 1000);
  context.subscriptions.push({ dispose: () => { if (timer) clearInterval(timer); } });
}
export function deactivate(): void {
  if (timer) clearInterval(timer);
  item?.dispose();
}
