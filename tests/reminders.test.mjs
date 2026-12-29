import test from "node:test";
import assert from "node:assert/strict";

function reminderEligibility(sessionStartIso, nowIso, emailConsent = true) {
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
    eligible: emailConsent && start - item.minutesBefore * 60_000 > now,
  }));
}

test("late registration skips reminders whose time has already passed", () => {
  const result = reminderEligibility("2027-01-04T01:00:00.000Z", "2027-01-03T23:10:00.000Z", true);
  assert.equal(result.find((item) => item.type === "reminder_24h")?.eligible, false);
  assert.equal(result.find((item) => item.type === "reminder_3h")?.eligible, false);
  assert.equal(result.find((item) => item.type === "reminder_1h")?.eligible, true);
  assert.equal(result.find((item) => item.type === "live_now")?.eligible, true);
});

test("reminders require marketing consent", () => {
  const result = reminderEligibility("2027-01-04T01:00:00.000Z", "2026-12-29T20:00:00.000Z", false);
  assert.equal(result.every((item) => item.eligible === false), true);
});
