// Pure world-clock logic (no VS Code imports; mirrored in Chrome/Kotlin/Python).
import { flagAccent } from "./flag-accents";

export interface ZoneEntry { zone: string; label: string; color?: string; }
export interface ClockConfig {
  hour12: boolean;
  showSeconds: boolean;
  regionColors: boolean;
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
  hour12: false, showSeconds: false, regionColors: true, theme: "auto", zones: DEFAULT_ZONES,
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
      const color = typeof z.color === "string" && /^#[0-9a-f]{6}$/i.test(z.color)
        ? z.color : undefined;
      return color ? { zone: z.zone, label, color } : { zone: z.zone, label };
    });
  if (!cfg.zones.length) cfg.zones = DEFAULT_ZONES.map(z => ({ ...z }));
  cfg.hour12 = !!cfg.hour12; cfg.showSeconds = !!cfg.showSeconds;
  cfg.regionColors = cfg.regionColors !== false;
  if (!["auto", "light", "dark"].includes(cfg.theme)) cfg.theme = "auto";
  return cfg;
}
function displayLabel(z: ZoneEntry): string {
  return (z.label.replace(/\s+/g, " ").trim() || z.zone).slice(0, 24);
}
export function statusLine(date: Date, cfg: ClockConfig): string {
  return cfg.zones.map(z => statusClock(date, z, cfg)).join("  ·  ");
}
export function statusClock(date: Date, zone: ZoneEntry, cfg: ClockConfig): string {
  return `${displayLabel(zone)} ${formatTime(date, zone.zone, cfg)}`;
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
function luminance(rgb: number[]): number {
  const linear = rgb.map(value => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}
export function regionColour(zone: ZoneEntry, hostIsDark: boolean): string {
  const accent = zone.color ?? flagAccent(zone.zone) ?? (hostIsDark ? "#fff1e5" : "#990f3d");
  const rgb = [1, 3, 5].map(i => parseInt(accent.slice(i, i + 2), 16));
  // VS Code exposes the theme kind, but not the resolved status-bar background.
  const surface = hostIsDark ? 38 : 224;
  const background = luminance([surface, surface, surface]);
  const endpoint = hostIsDark ? 255 : 0;
  for (let step = 0; step <= 100; step++) {
    const adjusted = rgb.map(channel => Math.round(channel + (endpoint - channel) * step / 100));
    const foreground = luminance(adjusted);
    const contrast = (Math.max(foreground, background) + 0.05)
      / (Math.min(foreground, background) + 0.05);
    if (contrast >= 4.5 && (hostIsDark ? foreground > background : foreground < background)) {
      return "#" + adjusted.map(channel => channel.toString(16).padStart(2, "0")).join("");
    }
  }
  return hostIsDark ? "#ffffff" : "#000000";
}
export function moveZone(zones: ZoneEntry[], index: number, delta: -1 | 1): ZoneEntry[] {
  const next = [...zones]; const j = index + delta;
  if (index < 0 || index >= next.length || j < 0 || j >= next.length) return next;
  [next[index], next[j]] = [next[j], next[index]];
  return next;
}
