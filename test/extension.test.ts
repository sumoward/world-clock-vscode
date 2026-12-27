import assert from "node:assert/strict";
import Module from "node:module";
import { test, TestContext } from "node:test";
import type { ExtensionContext } from "vscode";
import { DEFAULT_ZONES, regionColour } from "../src/clock";

const ConfigurationTarget = { Global: 1, Workspace: 2 };
const customZone = "$(edit) Enter custom IANA time zone...";
type Pick = string | { label: string };
type Disposable = { dispose(): void };
type Load = (id: string, ...args: unknown[]) => unknown;

function setup(t: TestContext, workspace: Record<string, unknown> = {}) {
  const subscriptions: Disposable[] = [];
  const commands = new Map<string, () => unknown>();
  const picks: (string | undefined)[] = [];
  const inputs: (string | undefined)[] = [];
  const validation: (string | undefined)[] = [];
  const global: Record<string, unknown> = {
    zones: [{ zone: "Europe/Dublin", label: "$(star) Dublin" }],
    hour12: true,
    showSeconds: false,
    theme: "auto",
  };
  const updates: [string, unknown, number][] = [];
  const makeItem = (priority?: number) => ({
    priority,
    text: "",
    color: undefined as string | undefined,
    tooltip: undefined,
    command: undefined,
    accessibilityInformation: undefined as { label: string; role?: string } | undefined,
    show: t.mock.fn(),
    dispose: t.mock.fn(),
  });
  const items: ReturnType<typeof makeItem>[] = [];
  const workbench: Record<string, unknown> = { colorTheme: "Dark Modern" };
  const windowSettings: Record<string, unknown> = {};
  let themeChanged: () => void = () => {};
  let foldersChanged: () => void = () => {};
  let debugChanged: () => void = () => {};
  let configurationChanged: (e: { affectsConfiguration(section: string): boolean }) => void = () => {};
  const pending = new Set<ReturnType<typeof setTimeout>>();
  t.mock.method(globalThis, "setTimeout", () => {
    const id: ReturnType<typeof setTimeout> = Object.create(null);
    pending.add(id);
    return id;
  });
  t.mock.method(globalThis, "clearTimeout", (id: ReturnType<typeof setTimeout>) => {
    pending.delete(id);
  });
  const vscode = {
    ConfigurationTarget,
    ColorThemeKind: { Light: 1, Dark: 2, HighContrast: 3, HighContrastLight: 4 },
    StatusBarAlignment: { Right: 2 },
    extensions: {
      all: [{ packageJSON: { contributes: { themes: [
        { id: "Dark Modern", label: "Dark Modern", uiTheme: "vs-dark" },
        { id: "Light+", label: "Default Light+", uiTheme: "vs" },
        { id: "Light Modern", label: "Light Modern", uiTheme: "vs" },
      ] } } }],
    },
    MarkdownString: class {
      constructor(readonly value: string) {}
    },
    window: {
      activeColorTheme: { kind: 2 },
      createStatusBarItem: (_alignment: number, priority: number) => {
        const item = makeItem(priority);
        items.push(item);
        return item;
      },
      onDidChangeActiveColorTheme: (handler: typeof themeChanged) => {
        themeChanged = handler; return { dispose() {} };
      },
      async showQuickPick(items: Pick[]) {
        assert.ok(picks.length, "unexpected quick pick");
        const label = picks.shift();
        if (label === undefined) return undefined;
        const choice = items.find(item => (typeof item === "string" ? item : item.label) === label);
        assert.ok(choice, "missing picker item: " + label);
        return choice;
      },
      async showInputBox(options: { validateInput?: (value: string) => string | undefined }) {
        assert.ok(inputs.length, "unexpected input box");
        const value = inputs.shift();
        if (value === undefined || !options.validateInput) return value;
        const error = options.validateInput(value);
        validation.push(error);
        return error ? undefined : value;
      },
    },
    workspace: {
      workspaceFolders: [{}] as object[] | undefined,
      onDidChangeWorkspaceFolders: (handler: typeof foldersChanged) => {
        foldersChanged = handler; return { dispose() {} };
      },
      getConfiguration: (section: string) => ({
        get: (key: string, fallback?: unknown) => (section === "worldClock"
          ? workspace[key] ?? global[key] : section === "workbench" ? workbench[key] : windowSettings[key]) ?? fallback,
        inspect: (key: string) => ({ workspaceValue: workspace[key] }),
        async update(key: string, value: unknown, target: number) {
          updates.push([key, value, target]);
          (target === ConfigurationTarget.Workspace ? workspace : global)[key] = value;
        },
      }),
      onDidChangeConfiguration: (handler: typeof configurationChanged) => {
        configurationChanged = handler; return { dispose() {} };
      },
    },
    debug: {
      activeDebugSession: undefined as { configuration: { noDebug?: boolean } } | undefined,
      onDidChangeActiveDebugSession: (handler: typeof debugChanged) => {
        debugChanged = handler; return { dispose() {} };
      },
    },
    commands: {
      registerCommand(id: string, handler: () => unknown) {
        commands.set(id, handler);
        return { dispose: () => { commands.delete(id); } };
      },
    },
  };
  const loader = Module as typeof Module & { _load: Load };
  const originalLoad = loader._load;
  const path = require.resolve("../src/extension");
  loader._load = (id, ...args) => id === "vscode" ? vscode : originalLoad.call(loader, id, ...args);
  let extension: typeof import("../src/extension");
  try {
    extension = require(path);
  } finally {
    loader._load = originalLoad;
    delete require.cache[path];
  }
  extension.activate({ subscriptions } as ExtensionContext);
  async function configure(...labels: (string | undefined)[]): Promise<void> {
    picks.push(...labels);
    const handler = commands.get("worldClock.configure");
    assert.ok(handler);
    await handler();
    assert.equal(picks.length, 0);
    assert.equal(inputs.length, 0);
  }
  return {
    extension, subscriptions, commands, item: items[0], items, pending, updates, inputs, validation, configure,
    workbench,
    windowSettings,
    setTheme(kind: number, theme = kind === 1 ? "Light Modern" : "Dark Modern") {
      workbench.colorTheme = theme;
      vscode.window.activeColorTheme.kind = kind;
      themeChanged();
    },
    settingsChanged(section = "worldClock") {
      configurationChanged({ affectsConfiguration: candidate => candidate === section });
    },
    setDebug(configuration?: { noDebug?: boolean }) {
      vscode.debug.activeDebugSession = configuration && { configuration };
      debugChanged();
    },
    setWorkspace(hasWorkspace: boolean) {
      vscode.workspace.workspaceFolders = hasWorkspace ? [{}] : undefined;
      foldersChanged();
    },
  };
}

test("activation renders an accessible status bar and refresh does not add a second timer", t => {
  const { extension, commands, item, pending } = setup(t);
  assert.equal(item.command, "worldClock.configure");
  assert.equal(item.show.mock.callCount(), 1);
  assert.match(item.text, /^\$\(clock\) \\\$\(star\) Dublin /);
  assert.deepEqual(item.accessibilityInformation, {
    label: "World Clock: " + item.text.slice("$(clock) ".length).replace("\\", ""),
    role: "button",
  });
  assert.equal(pending.size, 1);
  const refresh = commands.get("worldClock.refresh");
  assert.ok(refresh);
  refresh();
  assert.equal(item.show.mock.callCount(), 2);
  assert.equal(pending.size, 1);
  extension.deactivate();
  assert.equal(item.dispose.mock.callCount(), 1);
  assert.equal(pending.size, 0);
});

test("disposing the extension context unregisters commands and clears the timer", t => {
  const { subscriptions, commands, item, pending } = setup(t);
  assert.equal(pending.size, 1);
  for (const subscription of subscriptions) subscription.dispose();
  assert.equal(item.dispose.mock.callCount(), 1);
  assert.equal(commands.size, 0);
  assert.equal(pending.size, 0);
});

test("configure uses each setting's workspace override if present, otherwise global", async t => {
  const { configure, updates } = setup(t, { hour12: false, theme: "light" });
  await configure("$(clock) Toggle 12/24-hour (now 24h)");
  await configure("$(watch) Toggle seconds (now off)");
  await configure("$(color-mode) Theme: light", "dark");
  await configure("$(discard) Reset to defaults");
  assert.deepEqual(updates, [
    ["hour12", true, ConfigurationTarget.Workspace],
    ["showSeconds", true, ConfigurationTarget.Global],
    ["theme", "dark", ConfigurationTarget.Workspace],
    ["zones", DEFAULT_ZONES, ConfigurationTarget.Global],
    ["hour12", false, ConfigurationTarget.Workspace],
    ["showSeconds", false, ConfigurationTarget.Global],
    ["theme", "auto", ConfigurationTarget.Workspace],
    ["regionColors", true, ConfigurationTarget.Global],
  ]);
});

test("renders each clock in configured order and adapts colours on theme or settings changes", t => {
  const workspace = { regionColors: true, zones: [
    { zone: "Europe/Dublin", label: "Dublin" },
    { zone: "UTC", label: "Custom", color: "#7138b7" },
  ] };
  const { item, items, setTheme, settingsChanged, extension } = setup(t, workspace);
  const custom = items[1];
  assert.equal(items.length, 2);
  assert.ok(item.priority! > custom.priority!);
  assert.match(item.text, /^\$\(clock\) Dublin /);
  assert.match(custom.text, /^Custom /);
  assert.equal(custom.command, "worldClock.configure");
  assert.equal(item.tooltip, custom.tooltip);
  assert.notEqual(item.color, custom.color);
  assert.equal(custom.color, "#7138b7");
  setTheme(1);
  assert.equal(custom.color, "#7138b7");
  assert.equal(items.length, 2);
  setTheme(4);
  assert.equal(item.color, undefined);
  assert.match(item.text, /Dublin .* · .*Custom /);
  assert.equal(custom.dispose.mock.callCount(), 1);
  setTheme(1);
  assert.equal(items.length, 3);
  workspace.regionColors = false;
  settingsChanged();
  assert.equal(items[2].dispose.mock.callCount(), 1);
  assert.equal(item.color, undefined);
  assert.match(item.text, /Dublin .* · .*Custom /);
  extension.deactivate();
  assert.equal(item.dispose.mock.callCount(), 1);
});

test("region colours follow built-in, debugging, no-folder, and customized bar backgrounds", t => {
  const zone = DEFAULT_ZONES[0];
  const { item, setTheme, setDebug, setWorkspace, settingsChanged, workbench } = setup(t, { zones: [zone] });
  const dark = item.color;
  setDebug({});
  const darkDebug = item.color;
  assert.ok(darkDebug);
  assert.notEqual(darkDebug, dark);
  setDebug({ noDebug: true });
  assert.equal(item.color, dark);
  setDebug();
  setTheme(1, "Light+");
  const lightPlus = item.color;
  assert.ok(lightPlus);
  setWorkspace(false);
  assert.notEqual(item.color, lightPlus);
  workbench.colorCustomizations = {
    "statusBar.noFolderBackground": "#fff",
    "[Light*][Dark Modern]": { "statusBar.noFolderBackground": "#000F" },
    "statusBar.debuggingBackground": "#fafafa",
  };
  settingsChanged("workbench.colorCustomizations");
  assert.equal(item.color, "#f5a623");
  setDebug({});
  assert.notEqual(item.color, "#f5a623");
  setDebug();
  setTheme(1, "Third-party light");
  assert.notEqual(item.color, "#f5a623");
  setWorkspace(true);
  assert.equal(item.color, regionColour(zone, false, undefined));
});

test("auto-detected themes use the active kind, even when system preferences are swapped", t => {
  const zone = DEFAULT_ZONES[0];
  const { item, setTheme, settingsChanged, workbench, windowSettings } = setup(t, { zones: [zone] });
  setTheme(1, "Light+");
  const lightPlus = item.color;
  assert.ok(lightPlus);
  assert.notEqual(lightPlus, "#f5a623");
  workbench.preferredDarkColorTheme = "Light+";
  workbench.preferredLightColorTheme = "Dark Modern";
  windowSettings.autoDetectColorScheme = true;
  settingsChanged("window.autoDetectColorScheme");
  assert.equal(item.color, lightPlus);

  workbench.preferredLightColorTheme = "Light Modern";
  settingsChanged("workbench.preferredLightColorTheme");
  assert.equal(item.color, regionColour(zone, false, undefined));
  assert.notEqual(item.color, lightPlus);
  workbench.colorCustomizations = {
    "statusBar.background": "#007acc",
    "[Light Modern]": { "statusBar.background": "#ffffff" },
  };
  settingsChanged("workbench.colorCustomizations");
  assert.equal(item.color, lightPlus);

  workbench.preferredLightColorTheme = "Light+";
  settingsChanged("workbench.preferredLightColorTheme");
  assert.equal(item.color, lightPlus);
});

test("UI-only auto theme preferences keep default accents and exact overrides when the background is unknown", t => {
  const zone = DEFAULT_ZONES[0];
  const custom = { ...zone, color: "#FFFFFF" };
  const { item, items, setTheme, settingsChanged, workbench, windowSettings } =
    setup(t, { zones: [zone, custom] });
  workbench.preferredDarkColorTheme = "UI-only dark theme";
  workbench.preferredLightColorTheme = "UI-only light theme";
  windowSettings.autoDetectColorScheme = true;
  settingsChanged("window.autoDetectColorScheme");
  assert.equal(item.color, regionColour(zone, true, "#262626"));
  assert.equal(items[1].color, custom.color);
  setTheme(1);
  assert.equal(item.color, regionColour(zone, false, "#e0e0e0"));
  assert.equal(items[1].color, custom.color);
  setTheme(4);
  assert.equal(item.color, undefined);
});

test("adding a validated custom zone preserves spacing in existing workspace labels", async t => {
  const zones = [{ zone: "UTC", label: "  Universal\n  Time  " }];
  const { configure, inputs, updates, validation } = setup(t, { zones });
  inputs.push(" US/Eastern ", "East");
  await configure("$(add) Add zone", customZone);
  assert.deepEqual(validation, [undefined]);
  assert.deepEqual(updates, [
    ["zones", [...zones, { zone: "US/Eastern", label: "East" }], ConfigurationTarget.Workspace],
  ]);
});

test("configure does not write zones for cancelled or invalid custom input", async t => {
  const { configure, inputs, updates, validation } = setup(t);
  await configure(undefined);
  await configure("$(add) Add zone", undefined);
  inputs.push(undefined);
  await configure("$(add) Add zone", customZone);
  for (const value of ["", "Mars/Olympus"]) {
    inputs.push(value);
    await configure("$(add) Add zone", customZone);
  }
  assert.deepEqual(validation, ["Enter a valid IANA time zone.", "Enter a valid IANA time zone."]);
  assert.deepEqual(updates, []);
});

const longLabelZone = { zone: "UTC", label: "123456789012345678901234567890", color: "#112233" };
const invalidZone = { zone: "Mars/Olympus", label: "Invalid zone" };
const editableZone = { zone: "Europe/Dublin", label: "Dublin", color: "#445566", extra: true };
const lastZone = { zone: "Asia/Kolkata", label: "India" };

for (const { action, picks, input, expected } of [
  {
    action: "$(add) Add zone",
    picks: ["America/New_York"],
    input: "New York",
    expected: [longLabelZone, invalidZone, editableZone, lastZone, { zone: "America/New_York", label: "New York" }],
  },
  {
    action: "$(trash) Remove zone",
    picks: ["Dublin — Europe/Dublin"],
    expected: [longLabelZone, invalidZone, lastZone],
  },
  {
    action: "$(arrow-up) Move zone up",
    picks: ["Dublin — Europe/Dublin"],
    expected: [editableZone, invalidZone, longLabelZone, lastZone],
  },
  {
    action: "$(arrow-down) Move zone down",
    picks: ["Dublin — Europe/Dublin"],
    expected: [longLabelZone, invalidZone, lastZone, editableZone],
  },
  {
    action: "$(edit) Rename label",
    picks: ["Dublin — Europe/Dublin"],
    input: "Ireland",
    expected: [longLabelZone, invalidZone, { ...editableZone, label: "Ireland" }, lastZone],
  },
]) {
  test(`${action.slice(action.indexOf(" ") + 1)} preserves raw zone settings`, async t => {
    const zones = [longLabelZone, invalidZone, editableZone, lastZone];
    const { configure, inputs, updates } = setup(t, { zones });
    if (input !== undefined) inputs.push(input);
    await configure(action, ...picks);
    assert.deepEqual(updates, [["zones", expected, ConfigurationTarget.Workspace]]);
  });
}

test("editing a fallback clock saves the defaults without discarding invalid settings", async t => {
  const { configure, inputs, updates } = setup(t, { zones: [invalidZone] });
  inputs.push("Ireland");
  await configure("$(edit) Rename label", "Dublin — Europe/Dublin");
  assert.deepEqual(updates, [[
    "zones",
    [invalidZone, ...DEFAULT_ZONES.map(z => z.zone === "Europe/Dublin" ? { ...z, label: "Ireland" } : z)],
    ConfigurationTarget.Workspace,
  ]]);
});
