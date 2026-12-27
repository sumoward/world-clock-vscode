import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  DEFAULT_ZONES, adaptColorForTheme, allNationalColourPairs, allZones, contrastRatio,
  defaultZoneColorPair, escapeMarkdown, escapeStatusBarText, formatTime, ftColours, isValidZone,
  moveZone, normalizeHexColor, offsetLabel, resolveZoneColor, sanitizeConfig, statusLine,
  tooltipLines, tooltipMarkdown,
} from "../src/clock";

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
test("default regions get distinct national colours with >= 4.5:1 contrast in light and dark", () => {
  const lightSet = new Set(DEFAULT_ZONES.map(z => resolveZoneColor(z, false)));
  const darkSet = new Set(DEFAULT_ZONES.map(z => resolveZoneColor(z, true)));
  assert.equal(lightSet.size, 4);
  assert.equal(darkSet.size, 4);
  for (const pair of allNationalColourPairs()) {
    assert.ok(contrastRatio(pair.light, "#FFF1E5") >= 4.5, `light ${pair.light} on FT paper`);
    assert.ok(contrastRatio(pair.light, "#FFFFFF") >= 4.5, `light ${pair.light} on white`);
    assert.ok(contrastRatio(pair.dark, "#1A1817") >= 4.5, `dark ${pair.dark} on FT dark`);
    assert.ok(contrastRatio(pair.dark, "#1E1F22") >= 4.5, `dark ${pair.dark} on IDE dark`);
  }
  assert.deepEqual(defaultZoneColorPair("Australia/Perth"), defaultZoneColorPair("Australia/Sydney"));
});
test("custom hex colour overrides are sanitized and adapted for light/dark readability", () => {
  assert.equal(normalizeHexColor("#0c7"), "#00CC77");
  assert.equal(normalizeHexColor("not-a-color"), undefined);
  const cfg = sanitizeConfig({
    zones: [
      { zone: "Europe/Dublin", label: "Dublin", color: "#ff00aa" },
      { zone: "UTC", label: "UTC", color: "invalid" },
    ],
  });
  assert.equal(cfg.zones[0].color, "#FF00AA");
  assert.equal(cfg.zones[1].color, undefined);
  assert.ok(contrastRatio(adaptColorForTheme("#000000", true), "#1E1F22") >= 4.5);
  assert.ok(contrastRatio(adaptColorForTheme("#FFFF00", false), "#FFF1E5") >= 4.5);
});
