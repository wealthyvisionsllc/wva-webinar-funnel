import test from "node:test";
import assert from "node:assert/strict";
import { awaitingReplay, selectSessionRecording, sessionReplay } from "../lib/zoom/recordings.ts";

const meetingId = "85831602243";
const session = {
  scheduledStartAt: "2027-01-04T01:00:00.000Z",
  durationMinutes: 90,
  status: "completed",
  replayEnabled: false,
  replayUrl: null,
  replayExpiresAt: null,
  replayPublished: false,
  replayShareUrl: null,
  replayPasscode: null,
  replayReadyAt: null,
};
const recording = (start, end, share, status = "completed") => ({
  id: Number(meetingId),
  start_time: start,
  share_url: `https://zoom.us/rec/share/${share}`,
  recording_play_passcode: "secret",
  recording_files: [{ file_type: "MP4", status, recording_end: end }],
});
const main = recording("2027-01-04T00:55:00Z", "2027-01-04T02:35:00Z", "main");
const later = new Date("2027-01-04T03:00:00Z");

test("the session's own recording is chosen, with its passcode in the link", () => {
  const soundCheck = recording("2027-01-04T00:20:00Z", "2027-01-04T00:30:00Z", "check");
  const nextWeek = recording("2027-01-11T00:55:00Z", "2027-01-11T02:35:00Z", "next");
  const chosen = selectSessionRecording([nextWeek, soundCheck, main], meetingId, session);
  assert.equal(chosen.shareUrl, "https://zoom.us/rec/share/main?pwd=secret");
});

test("a sound check, another meeting or an unfinished recording is never chosen", () => {
  const soundCheck = recording("2027-01-04T00:20:00Z", "2027-01-04T00:30:00Z", "check");
  const processing = recording("2027-01-04T00:55:00Z", "2027-01-04T02:35:00Z", "main", "processing");
  assert.equal(selectSessionRecording([soundCheck, processing, { ...main, id: 1 }], meetingId, session), null);
});

test("a replay is published once, after the session, and stays hidden if the admin hides it", () => {
  assert.equal(awaitingReplay(session, later), true);
  assert.equal(awaitingReplay(session, new Date("2027-01-04T02:00:00Z")), false);
  assert.equal(awaitingReplay({ ...session, status: "canceled" }, later), false);
  assert.equal(awaitingReplay({ ...session, replayReadyAt: "2027-01-04T02:50:00Z" }, later), false);
  assert.equal(awaitingReplay({ ...session, replayEnabled: true, replayUrl: "https://example.com/v" }, later), false);
});

test("visitors get the admin's link first, then Zoom's, and nothing when hidden or expired", () => {
  const published = { ...session, replayPublished: true, replayShareUrl: "https://zoom.us/rec/share/main?pwd=secret" };
  assert.equal(sessionReplay(published, later).url, "https://zoom.us/rec/share/main?pwd=secret");
  assert.equal(sessionReplay({ ...published, replayEnabled: true, replayUrl: "https://example.com/v" }, later).url, "https://example.com/v");
  assert.equal(sessionReplay({ ...published, replayPublished: false }, later), null);
  assert.equal(sessionReplay({ ...published, replayExpiresAt: "2027-01-04T02:59:00Z" }, later), null);
});
