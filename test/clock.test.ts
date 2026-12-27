import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  DEFAULT_ZONES, allZones, escapeMarkdown, escapeStatusBarText, formatTime, ftColours, isValidZone,
  moveZone, offsetLabel, regionColour, sanitizeConfig, statusLine, tooltipLines, tooltipMarkdown,
} from "../src/clock";
import { flagAccent } from "../src/flag-accents";

test("defaults are Bangalore, Dublin, New York, Toronto", () => {
  assert.deepEqual(DEFAULT_ZONES.map(z => z.zone),
    ["Asia/Kolkata", "Europe/Dublin", "America/New_York", "America/Toronto"]);
});
test("formats 24h and 12h with seconds", () => {
  const d = new Date("2026-12-24T18:30:45Z");
  assert.equal(formatTime(d, "Europe/Dublin"), "18:30");
  assert.match(formatTime(d, "Europe/Dublin", { hour12: true }), /6:30/);
  assert.equal(formatTime(d, "Asia/Kolkata", { showSeconds: true }), "00:00:45");
});
test("DST: Dublin and New York offsets shift between winter and summer", () => {
  const winter = new Date("2026-01-15T12:00:00Z");
  const summer = new Date("2026-07-15T12:00:00Z");
  assert.equal(formatTime(winter, "Europe/Dublin"), "12:00");
  assert.equal(formatTime(summer, "Europe/Dublin"), "13:00");
  assert.equal(formatTime(winter, "America/New_York"), "07:00");
  assert.equal(formatTime(summer, "America/New_York"), "08:00");
  assert.equal(formatTime(winter, "America/Toronto"), "07:00");
  assert.notEqual(offsetLabel(winter, "Europe/Dublin"), offsetLabel(summer, "Europe/Dublin"));
});
test("invalid zones rejected, config sanitised with fallback", () => {
  assert.equal(isValidZone("Europe/Dublin"), true);
  assert.equal(isValidZone("Mars/Olympus"), false);
  const cfg = sanitizeConfig({ zones: [{ zone: "Nope", label: "X" }], theme: "bogus" as never });
  assert.equal(cfg.zones.length, 4);
  assert.equal(cfg.theme, "auto");
});
test("preserves label whitespace, truncates long labels, and fills blank labels", () => {
  const cfg = sanitizeConfig({ zones: [
    { zone: "Europe/Dublin", label: "  North\t \r\nDublin  " },
    { zone: "UTC", label: "\n \t" },
    { zone: "America/Argentina/Buenos_Aires", label: "" },
    { zone: "Asia/Kolkata", label: "123456789012345678901234567890" },
  ] });
  assert.deepEqual(cfg.zones.map(z => z.label), [
    "  North\t \r\nDublin  ", "UTC", "America/Argentina/Buenos", "123456789012345678901234",
  ]);
});
test("picker zones are unique and sorted, and include UTC and the defaults", () => {
  const zones = allZones();
  assert.ok(zones.includes("UTC"));
  assert.ok(zones.includes("Asia/Kolkata"));
  for (const { zone } of DEFAULT_ZONES) assert.ok(zones.includes(zone));
  assert.deepEqual(zones, [...new Set(zones)].sort());
});
test("status line and reorder", () => {
  const cfg = sanitizeConfig(undefined);
  assert.match(statusLine(new Date("2026-12-24T18:30:00Z"), cfg),
    /Bangalore .*Dublin 18:30.*New York 13:30.*Toronto 13:30/);
  assert.equal(moveZone(DEFAULT_ZONES, 0, 1)[0].label, "Dublin");
  assert.equal(moveZone(DEFAULT_ZONES, 0, -1)[0].label, "Bangalore");
});
test("FT colours follow theme and host", () => {
  assert.equal(ftColours("light", true).background, "#fff1e5");
  assert.equal(ftColours("auto", true).foreground, "#fff1e5");
  assert.equal(ftColours("auto", false).foreground, "#33302e");
});
test("default clock zones, aliases, and zones sharing offsets get national accents", () => {
  assert.deepEqual(DEFAULT_ZONES.map(z => flagAccent(z.zone)),
    ["#f5a623", "#00843d", "#0057b8", "#dc2626"]);
  assert.equal(flagAccent("asia/calcutta"), flagAccent("Asia/Kolkata"));
  assert.equal(flagAccent("US/Eastern"), flagAccent("America/New_York"));
  assert.notEqual(flagAccent("Europe/Amsterdam"), flagAccent("Europe/Berlin"));
});
test("all picker zones have a flag accent except generic offsets and international stations", () => {
  const nonNational = new Set([
    "UTC", "Antarctica/Casey", "Antarctica/Davis", "Antarctica/DumontDUrville",
    "Antarctica/Mawson", "Antarctica/McMurdo", "Antarctica/Palmer", "Antarctica/Rothera",
    "Antarctica/Syowa", "Antarctica/Troll", "Antarctica/Vostok",
  ]);
  const unassigned = allZones().filter(zone =>
    !nonNational.has(zone) && !zone.startsWith("Etc/") && !flagAccent(zone));
  assert.deepEqual(unassigned, []);
});
test("zone colour overrides are per entry, with invalid values falling back", () => {
  const cfg = sanitizeConfig({ zones: [
    { zone: "Europe/Dublin", label: "Default" },
    { zone: "Europe/Dublin", label: "Custom", color: "#7138B7" },
    { zone: "Europe/Dublin", label: "Invalid", color: "#f0f" },
    { zone: "UTC", label: "UTC" },
  ] });
  const [normal, custom, invalid, utc] = cfg.zones;
  assert.equal(custom.color, "#7138B7");
  assert.equal(regionColour(custom, false, "#e0e0e0"), "#7138B7");
  assert.equal(regionColour(invalid, false, "#e0e0e0"), regionColour(normal, false, "#e0e0e0"));
  assert.equal(regionColour(utc, false, "#e0e0e0"), "#990f3d");
  assert.equal(regionColour(utc, true, "#262626"), "#fff1e5");
  assert.equal(regionColour(custom, true, undefined), "#7138B7");
});
test("national and FT accents contrast on light and dark surfaces", () => {
  const luminance = (hex: string) => [0.2126, 0.7152, 0.0722].reduce((total, weight, i) => {
    const value = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return total + weight * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  }, 0);
  for (const zone of [...DEFAULT_ZONES, { zone: "UTC", label: "UTC" }]) {
    for (const [background, hostIsDark] of [
      ["#e0e0e0", false], ["#262626", true], ["#007acc", false], ["#0078d4", true],
    ] as const) {
      const color = regionColour(zone, hostIsDark, background);
      assert.ok(color);
      const values = [luminance(background) + 0.05, luminance(color) + 0.05];
      assert.ok(Math.max(...values) / Math.min(...values) >= 4.5, `${color} on ${background}`);
    }
    assert.equal(regionColour(zone, false, undefined), regionColour(zone, false, "#e0e0e0"));
    assert.equal(regionColour(zone, true, undefined), regionColour(zone, true, "#262626"));
  }
});
test("an explicit hex accent is unchanged even when it has poor contrast", () => {
  const zone = { zone: "UTC", label: "UTC", color: "#FFFFFF" };
  assert.equal(regionColour(zone, false, "#ffffff"), zone.color);
  assert.equal(regionColour(zone, true, "#ffffff"), zone.color);
  assert.equal(regionColour(zone, false, undefined), zone.color);
});
test("tooltipMarkdown escapes special chars and renders table", () => {
  assert.equal(escapeMarkdown("A|B*C_D"), "A\\|B\\*C\\_D");
  const cfg = sanitizeConfig({ zones: [{ zone: "Europe/Dublin", label: "Dub|lin" }] });
  const md = tooltipMarkdown(new Date("2026-12-24T12:00:00Z"), cfg);
  assert.match(md, /\| \*\*Dub\\\|lin\*\* \| \*\*12:00\*\* \|/);
  assert.ok(allZones().length >= 4);
});
test("escapes codicon syntax in status-bar text without changing plain text", () => {
  assert.equal(escapeStatusBarText("Dublin 12:00 · UTC 12:00"), "Dublin 12:00 · UTC 12:00");
  assert.equal(escapeStatusBarText("$(star) Dublin $(clock)"), "\\$(star) Dublin \\$(clock)");
  assert.equal(escapeStatusBarText(""), "");
});
test("clock displays keep whitespace-heavy multiline labels on one line", () => {
  assert.equal(escapeMarkdown("New\r\nYork\nCity"), "New York City");
  const cfg = sanitizeConfig({ zones: [{ zone: "America/New_York", label: "  New \t\r\n  York  " }] });
  const date = new Date("2026-12-24T12:00:00Z");
  assert.equal(statusLine(date, cfg), "New York 07:00");
  assert.deepEqual(tooltipLines(date, cfg), ["New York (America/New_York) — Thu 24 Dec 07:00 UTC-5 · day"]);
  const md = tooltipMarkdown(date, cfg);
  assert.deepEqual(md.split("\n").filter(line => line.startsWith("| **")), [
    "| **New York** | **07:00** | Thu 24 Dec | UTC-5 | Day |",
  ]);
});
test("tooltip shows angle brackets, tildes and ampersands in labels literally", () => {
  assert.equal(escapeMarkdown("<HQ> ~~a~~ &amp;"), "\\<HQ\\> \\~\\~a\\~\\~ \\&amp;");
});
test("manifest keeps the clock enabled in untrusted workspaces", () => {
  const manifest = JSON.parse(readFileSync(join(__dirname, "../../package.json"), "utf8"));
  assert.equal(manifest.capabilities.untrustedWorkspaces.supported, true);
});
