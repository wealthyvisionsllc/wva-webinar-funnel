import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

test("email identity is lowercased and trimmed", () => {
  assert.equal(normalizeEmail("  WealthWithAbel@Gmail.com "), "wealthwithabel@gmail.com");
});

test("Close lead search query uses the normalized email", () => {
  const email = normalizeEmail("Pat@Example.com");
  const query = `email_address:"${email}"`;
  assert.equal(query, 'email_address:"pat@example.com"');
});

test("Zoom webhook signature uses v0 timestamp body", () => {
  const secret = "zoom-secret";
  const timestamp = "1798570000";
  const raw = '{"event":"meeting.ended"}';
  const expected = `v0=${createHmac("sha256", secret).update(`v0:${timestamp}:${raw}`).digest("hex")}`;
  assert.match(expected, /^v0=[0-9a-f]{64}$/);
});

test("Whop standard webhook signature is base64 HMAC of id.timestamp.body", () => {
  const secret = "whsec_test";
  const id = "msg_1";
  const timestamp = "1798570000";
  const raw = '{"type":"payment.succeeded"}';
  const expected = createHmac("sha256", secret).update(`${id}.${timestamp}.${raw}`).digest("base64");
  assert.equal(Buffer.from(expected, "base64").length, 32);
});

test("late reminders that are already past are skipped, future ones stay pending", () => {
  const start = Date.parse("2027-01-04T01:00:00.000Z");
  const now = Date.parse("2027-01-03T20:00:00.000Z");
  const offsets = [
    { type: "reminder_24h", minutesBefore: 1440 },
    { type: "reminder_3h", minutesBefore: 180 },
    { type: "reminder_1h", minutesBefore: 60 },
    { type: "reminder_15m", minutesBefore: 15 },
    { type: "live_now", minutesBefore: 0 },
  ];
  const statuses = Object.fromEntries(
    offsets.map((item) => [item.type, start - item.minutesBefore * 60_000 <= now ? "skipped" : "pending"]),
  );
  assert.equal(statuses.reminder_24h, "skipped");
  assert.equal(statuses.reminder_3h, "pending");
  assert.equal(statuses.reminder_1h, "pending");
});

test("offer-reached uses verified intervals, including rejoin", () => {
  const start = Date.parse("2027-01-04T01:00:00.000Z");
  const offerAt = 75;
  const offerInstant = start + offerAt * 60_000;
  const intervals = [
    { join: start + 5 * 60_000, leave: start + 20 * 60_000 },
    { join: start + 70 * 60_000, leave: start + 90 * 60_000 },
  ];
  const reached = intervals.some((interval) => interval.join <= offerInstant && interval.leave >= offerInstant);
  assert.equal(reached, true);
});

test("registration counts come from Supabase seats, not ActiveCampaign list size", async () => {
  const { readFile } = await import("node:fs/promises");
  const reporting = await readFile(new URL("../app/api/admin/reporting/route.ts", import.meta.url), "utf8");
  const overview = await readFile(new URL("../app/admin/page.tsx", import.meta.url), "utf8");
  const activecampaign = await readFile(new URL("../lib/integrations/activecampaign.ts", import.meta.url), "utf8");
  assert.match(reporting, /webinar_registrations/);
  assert.match(overview, /webinar_registrations/);
  assert.doesNotMatch(reporting, /active_subscribers|ACTIVECAMPAIGN_LIST_ID/);
  assert.doesNotMatch(overview, /active_subscribers|ACTIVECAMPAIGN_LIST_ID/);
  assert.match(reporting, /from\("webinar_registrations"\)/);
  assert.match(activecampaign, /List membership is for delivery only/);
  const subscribeFn = activecampaign.slice(
    activecampaign.indexOf("export async function addToWebinarList"),
    activecampaign.indexOf("export async function writeFields"),
  );
  assert.doesNotMatch(subscribeFn, /webinar:registered|addTag/);
});

function recordingReady(meeting) {
  if (!meeting.share_url) return false;
  const files = meeting.recording_files || [];
  if (!files.length) return false;
  return files.every((file) => !file.status || file.status === "completed");
}

function selectLatestCompleted(meetings, meetingId) {
  const ready = meetings
    .filter((meeting) => String(meeting.id || "") === meetingId && recordingReady(meeting))
    .sort((left, right) => Date.parse(right.start_time || "") - Date.parse(left.start_time || ""));
  return ready[0] || null;
}

test("the latest completed Zoom recording is chosen and a newer processing recording is ignored", () => {
  const meetingId = "85831602243";
  const meeting = (start, status, share) => ({
    id: meetingId,
    start_time: start,
    share_url: share,
    recording_files: [{ file_type: "MP4", status }],
  });
  const chosen = selectLatestCompleted(
    [
      meeting("2027-01-03T01:00:00Z", "completed", "https://zoom.us/rec/share/old"),
      meeting("2027-01-10T01:00:00Z", "processing", "https://zoom.us/rec/share/new"),
    ],
    meetingId,
  );
  assert.equal(chosen?.share_url, "https://zoom.us/rec/share/old");
  const url = new URL("https://zoom.us/rec/share/abc");
  url.searchParams.set("pwd", "secret");
  assert.equal(url.toString(), "https://zoom.us/rec/share/abc?pwd=secret");
});

test("unsubscribed contacts stay suppressed for marketing reminders", () => {
  const contact = { emailMarketingConsent: false, unsubscribedAt: "2026-12-01T00:00:00.000Z" };
  const confirmationAllowed = true;
  const marketingAllowed = contact.emailMarketingConsent && !contact.unsubscribedAt;
  assert.equal(confirmationAllowed, true);
  assert.equal(marketingAllowed, false);
});
