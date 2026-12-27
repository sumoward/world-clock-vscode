import assert from "node:assert/strict";
import Module from "node:module";
import { test, TestContext } from "node:test";
import type { ExtensionContext } from "vscode";
import { DEFAULT_ZONES } from "../src/clock";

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
  type MockItem = {
    text: string;
    color?: string;
    backgroundColor?: unknown;
    command: string | undefined;
    name?: string;
    tooltip?: unknown;
    accessibilityInformation: { label: string; role?: string } | undefined;
    show: ReturnType<typeof t.mock.fn>;
    dispose: ReturnType<typeof t.mock.fn>;
  };
  const items: MockItem[] = [];
  const createItem = (): MockItem => {
    const sb: MockItem = {
      text: "",
      color: undefined,
      backgroundColor: undefined,
      command: undefined,
      accessibilityInformation: undefined,
      show: t.mock.fn(),
      dispose: t.mock.fn(),
    };
    items.push(sb);
    return sb;
  };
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
    ColorThemeKind: { Dark: 2, HighContrast: 3, HighContrastLight: 4 },
    StatusBarAlignment: { Right: 2 },
    MarkdownString: class {
      constructor(readonly value: string) {}
    },
    window: {
      activeColorTheme: { kind: 2 },
      createStatusBarItem: createItem,
      onDidChangeActiveColorTheme: () => ({ dispose() {} }),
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
      getConfiguration: () => ({
        get: (key: string) => workspace[key] ?? global[key],
        inspect: (key: string) => ({ workspaceValue: workspace[key] }),
        async update(key: string, value: unknown, target: number) {
          updates.push([key, value, target]);
          (target === ConfigurationTarget.Workspace ? workspace : global)[key] = value;
        },
      }),
      onDidChangeConfiguration: () => ({ dispose() {} }),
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
    extension, subscriptions, commands, items,
    get item() { return items[0]; },
    pending, updates, inputs, validation, configure,
  };
}

test("activation renders an accessible status bar and refresh does not add a second timer", t => {
  const { extension, commands, item, pending } = setup(t);
  assert.equal(item.command, "worldClock.configure");
  assert.equal(item.show.mock.callCount(), 1);
  assert.match(item.text, /^\$\(clock\) \\\$\(star\) Dublin /);
  assert.equal(item.color, "#4ADE80");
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
  ]);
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

test("renders distinct national colours per region and allows custom colour overrides", async t => {
  const longZones = [
    { zone: "Asia/Kolkata", label: "Bangalore" },
    { zone: "Europe/Dublin", label: "Dublin Customer Support Team" },
    { zone: "America/New_York", label: "New York" },
    { zone: "America/Toronto", label: "Toronto" },
  ];
  const { items, configure, inputs, updates } = setup(t, { zones: longZones, theme: "light" });
  assert.equal(items.length, 4);
  assert.deepEqual(items.map(i => i.name), ["World Clock", "World Clock", "World Clock", "World Clock"]);
  assert.deepEqual(items.map(i => i.color), ["#B34700", "#0C7038", "#1D4ED8", "#C8102E"]);

  inputs.push("#6D28D9");
  await configure("$(symbol-color) Set zone colour", "Bangalore — Asia/Kolkata", "$(edit) Enter custom hex colour (#RRGGBB)...");
  assert.equal(updates.length, 1);
  const saved = updates[0][1] as { label: string; color?: string }[];
  assert.equal(saved[0].color, "#6D28D9");
  assert.equal(saved[1].label, "Dublin Customer Support Team");
  assert.equal(items[0].color, "#6D28D9");

  await configure("$(paintcan) Toggle region colours (now on)");
  assert.deepEqual(items.map(i => i.color), [undefined, undefined, undefined, undefined]);
});
