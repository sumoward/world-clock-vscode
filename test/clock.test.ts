import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_ZONES, allZones, escapeMarkdown, formatTime, ftColours, isValidZone,
  moveZone, offsetLabel, sanitizeConfig, statusLine, tooltipMarkdown,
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
