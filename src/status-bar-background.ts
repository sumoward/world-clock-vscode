type BarState = "background" | "debuggingBackground" | "noFolderBackground";
type BarColours = Record<BarState, string>;

// VS Code's colour registry defaults and built-in theme overrides.
const defaults: BarColours = {
  background: "#007acc", debuggingBackground: "#cc6633", noFolderBackground: "#68217a",
};
const same = (color: string): BarColours =>
  ({ background: color, debuggingBackground: color, noFolderBackground: color });
const builtInThemes = new Map<string, BarColours>([
  ["Light+", defaults], ["Default Light+", defaults],
  ["Dark+", defaults], ["Default Dark+", defaults],
  ["Visual Studio Light", defaults], ["Visual Studio Dark", defaults],
  ["Light Modern", { ...same("#f8f8f8"), debuggingBackground: "#fd716c" }],
  ["Dark Modern", { background: "#181818", debuggingBackground: "#0078d4", noFolderBackground: "#1f1f1f" }],
  ["Light 2026", { background: "#fafafd", debuggingBackground: "#0069cc", noFolderBackground: "#f0f0f3" }],
  ["Dark 2026", { ...same("#191a1b"), debuggingBackground: "#3994bc" }],
  ["Abyss", same("#10192c")], ["Kimbie Dark", same("#423523")],
  ["Monokai", { ...same("#414339"), debuggingBackground: "#75715e" }],
  ["Monokai Dimmed", same("#505050")], ["Quiet Light", same("#705697")],
  ["Red", { ...same("#700000"), debuggingBackground: defaults.debuggingBackground }],
  ["Solarized Dark", same("#00212b")], ["Solarized Light", same("#eee8d5")],
  ["Tomorrow Night Blue", same("#001126")],
]);

function matchesTheme(scope: string, theme: string): boolean {
  const startsWithWildcard = scope.startsWith("*");
  const endsWithWildcard = scope.endsWith("*");
  if (startsWithWildcard && endsWithWildcard) return theme.includes(scope.slice(1, -1));
  if (startsWithWildcard) return theme.endsWith(scope.slice(1));
  if (endsWithWildcard) return theme.startsWith(scope.slice(0, -1));
  return scope === theme;
}

function opaqueHex(value: string): string | undefined {
  const full = /^#([0-9a-f]{6})(?:ff)?$/i.exec(value);
  if (full) return "#" + full[1];
  const short = /^#([0-9a-f]{3})f?$/i.exec(value);
  if (short) return "#" + [...short[1]].map(channel => channel.repeat(2)).join("");
  return undefined;
}

export function statusBarBackground(theme: string | undefined, customizations: Record<string, unknown>,
  debugging: boolean, hasWorkspace: boolean): string | undefined {
  const state = debugging ? "debuggingBackground" : hasWorkspace ? "background" : "noFolderBackground";
  const key = "statusBar." + state;
  let override = customizations[key];
  for (const [scopes, colors] of Object.entries(customizations)) {
    if (!theme || !scopes.startsWith("[") || !scopes.endsWith("]") || !colors || typeof colors !== "object"
      || ![...scopes.matchAll(/\[([^\]]+)\]/g)].some(([, scope]) => matchesTheme(scope, theme))) continue;
    const color = (colors as Record<string, unknown>)[key];
    if (typeof color === "string" && color) override = color;
  }
  if (override === "default") return defaults[state];
  if (typeof override === "string") return opaqueHex(override);
  return theme ? builtInThemes.get(theme)?.[state] : undefined;
}
