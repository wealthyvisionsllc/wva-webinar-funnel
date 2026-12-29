import test from "node:test";
import assert from "node:assert/strict";

function getZonedParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  }).formatToParts(date);
  const read = (type) => Number(parts.find((part) => part.type === type)?.value || 0);
  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
    hour: read("hour"),
    minute: read("minute"),
    weekday: parts.find((part) => part.type === "weekday")?.value || "",
  };
}

function zonedLocalToUtc(year, month, day, hour, minute, timeZone) {
  let instant = Date.UTC(year, month - 1, day, hour, minute, 0);
  for (let i = 0; i < 4; i += 1) {
    const parts = getZonedParts(new Date(instant), timeZone);
    const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, 0);
    const desired = Date.UTC(year, month - 1, day, hour, minute, 0);
    const delta = desired - asUtc;
    if (delta === 0) break;
    instant += delta;
  }
  return new Date(instant);
}

test("Sunday 8 PM Eastern converts correctly in winter", () => {
  const start = zonedLocalToUtc(2026, 1, 4, 20, 0, "America/New_York");
  assert.equal(start.toISOString(), "2026-01-05T01:00:00.000Z");
});

test("Sunday 8 PM Eastern converts correctly in summer", () => {
  const start = zonedLocalToUtc(2026, 7, 5, 20, 0, "America/New_York");
  assert.equal(start.toISOString(), "2026-07-06T00:00:00.000Z");
});

test("DST spring-forward Sunday still lands at 8 PM Eastern", () => {
  const start = zonedLocalToUtc(2026, 3, 8, 20, 0, "America/New_York");
  const parts = getZonedParts(start, "America/New_York");
  assert.equal(parts.hour, 20);
  assert.equal(parts.weekday, "Sun");
});

test("DST fall-back Sunday still lands at 8 PM Eastern", () => {
  const start = zonedLocalToUtc(2026, 11, 1, 20, 0, "America/New_York");
  const parts = getZonedParts(start, "America/New_York");
  assert.equal(parts.hour, 20);
  assert.equal(parts.weekday, "Sun");
});
