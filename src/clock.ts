// Pure world-clock logic (no VS Code imports; mirrored in Chrome/Kotlin/Python).
export interface ZoneEntry { zone: string; label: string; color?: string; }
export interface ColorPair { light: string; dark: string; }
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

const PALETTE: Record<string, ColorPair> = {
  india:       { light: "#B34700", dark: "#FF9933" }, // Saffron
  ireland:     { light: "#0C7038", dark: "#4ADE80" }, // Emerald Green
  usa:         { light: "#1D4ED8", dark: "#60A5FA" }, // Stars & Stripes Blue
  canada:      { light: "#C8102E", dark: "#F87171" }, // Maple Leaf Red
  uk:          { light: "#1E3A8A", dark: "#7AA2F7" }, // Union Navy
  france:      { light: "#0055A4", dark: "#66A3FF" }, // Tricolore Blue
  germany:     { light: "#854D0E", dark: "#FACC15" }, // Gold
  italy:       { light: "#006B4E", dark: "#34D399" }, // Italian Green
  spain:       { light: "#B91C1C", dark: "#FB7185" }, // Spanish Crimson
  netherlands: { light: "#B53D00", dark: "#FB923C" }, // Oranje
  sweden:      { light: "#005B99", dark: "#FDE047" }, // Swedish Blue / Gold
  switzerland: { light: "#B91C1C", dark: "#FCA5A5" }, // Swiss Red
  poland:      { light: "#BE123C", dark: "#FDA4AF" }, // Polish Crimson
  portugal:    { light: "#166534", dark: "#4ADE80" }, // Portuguese Green
  greece:      { light: "#0369A1", dark: "#38BDF8" }, // Aegean Blue
  ukraine:     { light: "#0057B7", dark: "#FFD700" }, // Ukrainian Azure / Gold
  singapore:   { light: "#BE123C", dark: "#FB7185" }, // Singapore Crimson
  japan:       { light: "#BC002D", dark: "#FF6B81" }, // Hinomaru Crimson
  korea:       { light: "#1D4ED8", dark: "#60A5FA" }, // Taegeuk Blue
  china:       { light: "#B91C1C", dark: "#F87171" }, // China Red
  taiwan:      { light: "#1E40AF", dark: "#93C5FD" }, // Taiwan Blue
  uae:         { light: "#046C4E", dark: "#34D399" }, // UAE Emerald
  israel:      { light: "#0369A1", dark: "#38BDF8" }, // Israel Blue
  australia:   { light: "#006847", dark: "#FACC15" }, // Green & Gold
  nz:          { light: "#0F6E66", dark: "#2DD4BF" }, // Silver Fern Teal
  brazil:      { light: "#15703A", dark: "#4ADE80" }, // Brazilian Green
  mexico:      { light: "#006847", dark: "#34D399" }, // Mexican Green
  argentina:   { light: "#0369A1", dark: "#7DD3FC" }, // Celeste
  southafrica: { light: "#15703A", dark: "#4ADE80" }, // Springbok Green
  utc:         { light: "#990F3D", dark: "#E56B8C" }, // FT Claret
};

const ZONE_TO_COUNTRY: Record<string, string> = {
  "Asia/Kolkata": "india", "Asia/Calcutta": "india",
  "Europe/Dublin": "ireland", "Eire": "ireland",
  "America/New_York": "usa", "America/Chicago": "usa", "America/Denver": "usa",
  "America/Los_Angeles": "usa", "America/Phoenix": "usa", "America/Anchorage": "usa",
  "America/Detroit": "usa", "Pacific/Honolulu": "usa",
  "US/Eastern": "usa", "US/Central": "usa", "US/Mountain": "usa", "US/Pacific": "usa",
  "America/Toronto": "canada", "America/Vancouver": "canada", "America/Montreal": "canada",
  "America/Halifax": "canada", "America/Edmonton": "canada", "America/Winnipeg": "canada",
  "America/St_Johns": "canada", "Canada/Eastern": "canada", "Canada/Pacific": "canada",
  "Europe/London": "uk", "Europe/Belfast": "uk", "GB": "uk",
  "Europe/Paris": "france",
  "Europe/Berlin": "germany",
  "Europe/Rome": "italy",
  "Europe/Madrid": "spain", "Atlantic/Canary": "spain",
  "Europe/Amsterdam": "netherlands",
  "Europe/Stockholm": "sweden",
  "Europe/Zurich": "switzerland",
  "Europe/Warsaw": "poland",
  "Europe/Lisbon": "portugal",
  "Europe/Athens": "greece",
  "Europe/Kyiv": "ukraine", "Europe/Kiev": "ukraine",
  "Asia/Singapore": "singapore",
  "Asia/Tokyo": "japan",
  "Asia/Seoul": "korea",
  "Asia/Shanghai": "china", "Asia/Hong_Kong": "china", "Asia/Chongqing": "china",
  "Asia/Taipei": "taiwan",
  "Asia/Dubai": "uae",
  "Asia/Jerusalem": "israel",
  "Pacific/Auckland": "nz",
  "America/Sao_Paulo": "brazil", "America/Fortaleza": "brazil", "America/Recife": "brazil",
  "America/Mexico_City": "mexico", "America/Cancun": "mexico", "America/Monterrey": "mexico",
  "Africa/Johannesburg": "southafrica",
  "UTC": "utc", "Etc/UTC": "utc", "Etc/GMT": "utc", "GMT": "utc",
};

const FALLBACK_COLOURS: ColorPair[] = [
  { light: "#990F3D", dark: "#E56B8C" },
  { light: "#0D6E77", dark: "#4DB6C0" },
  { light: "#1D4ED8", dark: "#60A5FA" },
  { light: "#0C7038", dark: "#4ADE80" },
  { light: "#B34700", dark: "#FF9933" },
  { light: "#6D28D9", dark: "#C084FC" },
  { light: "#A1420A", dark: "#FBBF24" },
  { light: "#BE123C", dark: "#FB7185" },
];

export const COLOUR_PRESETS: { name: string; hex: string }[] = [
  { name: "India Saffron", hex: "#FF9933" },
  { name: "Ireland Emerald", hex: "#0C7038" },
  { name: "USA Cobalt Blue", hex: "#1D4ED8" },
  { name: "Canada Maple Red", hex: "#C8102E" },
  { name: "FT Claret", hex: "#990F3D" },
  { name: "FT Teal", hex: "#0D6E77" },
  { name: "Royal Purple", hex: "#6D28D9" },
  { name: "Gold Amber", hex: "#D97706" },
];

export function allNationalColourPairs(): ColorPair[] {
  return [...Object.values(PALETTE), ...FALLBACK_COLOURS];
}

export function normalizeHexColor(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return undefined;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hexA: string, hexB: string): number {
  const a = relativeLuminance(hexA);
  const b = relativeLuminance(hexB);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Keeps a user-selected hex colour readable (>= 4.5:1) against light/dark backgrounds. */
export function adaptColorForTheme(hex: string, isDark: boolean): string {
  const norm = normalizeHexColor(hex);
  if (!norm) return isDark ? "#F2E8DD" : "#33302E";
  const bg = isDark ? "#1E1F22" : "#FFF1E5";
  if (contrastRatio(norm, bg) >= 4.5) return norm;
  const [r, g, b] = hexToRgb(norm);
  const [tr, tg, tb] = isDark ? [255, 255, 255] : [26, 24, 23];
  for (let step = 1; step <= 20; step++) {
    const t = step / 20;
    const candidate = rgbToHex(r + (tr - r) * t, g + (tg - g) * t, b + (tb - b) * t);
    if (contrastRatio(candidate, bg) >= 4.5) return candidate;
  }
  return isDark ? "#FFFFFF" : "#1A1817";
}

export function defaultZoneColorPair(zone: string): ColorPair {
  const direct = ZONE_TO_COUNTRY[zone];
  if (direct) return PALETTE[direct];
  if (zone.startsWith("Australia/")) return PALETTE.australia;
  if (zone.startsWith("America/Argentina/")) return PALETTE.argentina;
  if (zone.startsWith("America/Indiana/") || zone.startsWith("America/Kentucky/")) return PALETTE.usa;
  let hash = 0;
  for (let i = 0; i < zone.length; i++) hash = (hash * 31 + zone.charCodeAt(i)) >>> 0;
  return FALLBACK_COLOURS[hash % FALLBACK_COLOURS.length];
}

export function resolveZoneColor(entry: Pick<ZoneEntry, "zone" | "color">, isDark: boolean): string {
  const custom = normalizeHexColor(entry.color);
  if (custom) return adaptColorForTheme(custom, isDark);
  const pair = defaultZoneColorPair(entry.zone);
  return isDark ? pair.dark : pair.light;
}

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
      const color = normalizeHexColor(z.color);
      return color ? { zone: z.zone, label, color } : { zone: z.zone, label };
    });
  if (!cfg.zones.length) cfg.zones = DEFAULT_ZONES.map(z => ({ ...z }));
  cfg.hour12 = !!cfg.hour12; cfg.showSeconds = !!cfg.showSeconds;
  cfg.regionColors = raw?.regionColors !== false;
  if (!["auto", "light", "dark"].includes(cfg.theme)) cfg.theme = "auto";
  return cfg;
}
function displayLabel(z: ZoneEntry): string {
  return (z.label.replace(/\s+/g, " ").trim() || z.zone).slice(0, 24);
}
export function zoneStatusText(date: Date, z: ZoneEntry,
  opts: { hour12?: boolean; showSeconds?: boolean } = {}): string {
  return `${displayLabel(z)} ${formatTime(date, z.zone, opts)}`;
}
export function statusLine(date: Date, cfg: ClockConfig): string {
  return cfg.zones.map(z => zoneStatusText(date, z, cfg)).join("  ·  ");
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
