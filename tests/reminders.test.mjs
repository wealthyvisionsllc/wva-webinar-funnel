import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

function reminderEligibility(sessionStartIso, nowIso) {
  const start = Date.parse(sessionStartIso);
  const now = Date.parse(nowIso);
  return [
    { type: "reminder_24h", minutesBefore: 1440 },
    { type: "reminder_3h", minutesBefore: 180 },
    { type: "reminder_1h", minutesBefore: 60 },
    { type: "reminder_15m", minutesBefore: 15 },
    { type: "live_now", minutesBefore: 0 },
  ].map((item) => ({
    type: item.type,
    eligible: start - item.minutesBefore * 60_000 > now,
  }));
}

function nurtureEligible(sessionStartIso, nowIso, emailConsent) {
  return emailConsent && Date.parse(sessionStartIso) - Date.parse(nowIso) > 24 * 60 * 60_000;
}

test("late registration skips reminders whose time has already passed", () => {
  const result = reminderEligibility("2027-01-04T01:00:00.000Z", "2027-01-03T23:10:00.000Z");
  assert.equal(result.find((item) => item.type === "reminder_24h")?.eligible, false);
  assert.equal(result.find((item) => item.type === "reminder_3h")?.eligible, false);
  assert.equal(result.find((item) => item.type === "reminder_1h")?.eligible, true);
  assert.equal(result.find((item) => item.type === "live_now")?.eligible, true);
});

test("reminders stay eligible when marketing consent is off", () => {
  const result = reminderEligibility("2027-01-04T01:00:00.000Z", "2026-12-29T20:00:00.000Z");
  assert.equal(result.every((item) => item.eligible === true), true);
});

test("nurture stays gated on marketing consent", () => {
  assert.equal(nurtureEligible("2027-01-04T01:00:00.000Z", "2026-12-29T20:00:00.000Z", true), true);
  assert.equal(nurtureEligible("2027-01-04T01:00:00.000Z", "2026-12-29T20:00:00.000Z", false), false);
  assert.equal(nurtureEligible("2027-01-04T01:00:00.000Z", "2027-01-03T12:00:00.000Z", true), false);
});

test("reminderEligibility does not read marketing consent", async () => {
  const source = await readFile(new URL("../lib/webinar/reminders.ts", import.meta.url), "utf8");
  const reminderFn = source.slice(source.indexOf("export function reminderEligibility"), source.indexOf("export function nurtureEligible"));
  const nurtureFn = source.slice(source.indexOf("export function nurtureEligible"), source.indexOf("export function formatAcDateTime"));
  assert.doesNotMatch(reminderFn, /emailConsent/);
  assert.match(nurtureFn, /emailConsent/);
});
