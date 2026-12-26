// Pure world-clock logic (no VS Code imports; mirrored in Chrome/Kotlin/Python).
export interface ZoneEntry { zone: string; label: string; }
export interface ClockConfig {
  hour12: boolean;
  showSeconds: boolean;
  theme: "auto" | "light" | "dark";
  zones: ZoneEntry[];
}
export const DEFAULT_ZONES: ZoneEntry[] = [
  { zone: "Asia/Kolkata", label: "Bangalore" },
  { zone: "Europe/Dublin", label: "Dublin" },
  { zone: "America/New_York", label: "New York" },
  { zone: "America/Toronto", label: "Toronto" },
];
export const DEFAULT_CONFIG: ClockConfig = {
  hour12: false, showSeconds: false, theme: "auto", zones: DEFAULT_ZONES,
};
export function isValidZone(zone: unknown): zone is string {
  if (typeof zone !== "string" || !zone) return false;
  try { new Intl.DateTimeFormat("en-GB", { timeZone: zone }); return true; }
  catch { return false; }
}
export function allZones(): string[] {
  const supported = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] })
    .supportedValuesOf?.("timeZone");
  return [...new Set([...(supported ?? []), "UTC", ...DEFAULT_ZONES.map(z => z.zone)])].sort();
}
export function formatTime(date: Date, zone: string,
  opts: { hour12?: boolean; showSeconds?: boolean } = {}): string {
  const o: Intl.DateTimeFormatOptions = {
    timeZone: zone, hour: "2-digit", minute: "2-digit", hour12: !!opts.hour12,
  };
  if (opts.showSeconds) o.second = "2-digit";
  return new Intl.DateTimeFormat("en-GB", o).format(date);
}
export function formatDay(date: Date, zone: string): string {
  return new Intl.DateTimeFormat("en-GB",
    { timeZone: zone, weekday: "short", day: "numeric", month: "short" }).format(date);
}
export function offsetLabel(date: Date, zone: string): string {
  const parts = new Intl.DateTimeFormat("en-GB",
    { timeZone: zone, timeZoneName: "shortOffset" }).formatToParts(date);
  const p = parts.find(x => x.type === "timeZoneName");
  return p ? p.value.replace("GMT", "UTC") : "";
}
export function isDaytime(date: Date, zone: string): boolean {
  const h = Number(new Intl.DateTimeFormat("en-GB",
    { timeZone: zone, hour: "numeric", hour12: false }).format(date)) % 24;
  return h >= 7 && h < 19;
}
export function sanitizeConfig(raw: Partial<ClockConfig> | undefined | null): ClockConfig {
  const cfg: ClockConfig = { ...DEFAULT_CONFIG, ...(raw || {}) };
  cfg.zones = (Array.isArray(cfg.zones) ? cfg.zones : [])
    .filter(z => z && isValidZone(z.zone))
    .map(z => {
      const rawLabel = typeof z.label === "string" ? z.label : "";
      const label = (rawLabel.trim() ? rawLabel : z.zone).slice(0, 24);
      return { zone: z.zone, label };
    });
  if (!cfg.zones.length) cfg.zones = DEFAULT_ZONES.map(z => ({ ...z }));
  cfg.hour12 = !!cfg.hour12; cfg.showSeconds = !!cfg.showSeconds;
  if (!["auto", "light", "dark"].includes(cfg.theme)) cfg.theme = "auto";
  return cfg;
}
function displayLabel(z: ZoneEntry): string {
  return (z.label.replace(/\s+/g, " ").trim() || z.zone).slice(0, 24);
}
export function statusLine(date: Date, cfg: ClockConfig): string {
  return cfg.zones.map(z => `${displayLabel(z)} ${formatTime(date, z.zone, cfg)}`).join("  ·  ");
}
export function tooltipLines(date: Date, cfg: ClockConfig): string[] {
  return cfg.zones.map(z =>
    `${displayLabel(z)} (${z.zone}) — ${formatDay(date, z.zone)} ${formatTime(date, z.zone, cfg)} ${offsetLabel(date, z.zone)}${isDaytime(date, z.zone) ? " · day" : " · night"}`);
}
export function escapeMarkdown(text: string): string {
  return text.replace(/\r?\n/g, " ").replace(/[\\`*_{}[\]()#+\-.!|<>~&]/g, "\\$&");
}
export function escapeStatusBarText(text: string): string {
  return text.replace(/\$\(/g, "\\$(");
}
export function tooltipMarkdown(date: Date, cfg: ClockConfig): string {
  const rows = cfg.zones.map(z => {
    const label = escapeMarkdown(displayLabel(z));
    const time = formatTime(date, z.zone, cfg);
    const day = formatDay(date, z.zone);
    const offset = offsetLabel(date, z.zone);
    const tod = isDaytime(date, z.zone) ? "Day" : "Night";
    return `| **${label}** | **${time}** | ${day} | ${offset} | ${tod} |`;
  });
  return [
    "**World Clock**",
    "",
    "| City | Time | Date | Offset | Period |",
    "| :--- | ---: | :--- | :--- | :--- |",
    ...rows,
    "",
    "_Click to configure._",
  ].join("\n");
}
/** FT palette; VS Code status bar only allows foreground/background overrides. */
export function ftColours(theme: ClockConfig["theme"], hostIsDark: boolean):
  { foreground: string; background: string } {
  const dark = theme === "dark" || (theme === "auto" && hostIsDark);
  return dark
    ? { foreground: "#fff1e5", background: "#990f3d" }   // salmon on claret
    : { foreground: "#33302e", background: "#fff1e5" };  // ink on salmon paper
}
export function moveZone(zones: ZoneEntry[], index: number, delta: -1 | 1): ZoneEntry[] {
  const next = [...zones]; const j = index + delta;
  if (index < 0 || index >= next.length || j < 0 || j >= next.length) return next;
  [next[index], next[j]] = [next[j], next[index]];
  return next;
}
