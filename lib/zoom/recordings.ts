import type { WebinarSession } from "@/types/funnel";

export type ZoomRecordingMeeting = {
  id?: string | number;
  uuid?: string;
  host_id?: string;
  start_time?: string;
  /** Minutes. */
  duration?: number;
  share_url?: string;
  password?: string;
  recording_play_passcode?: string;
  recording_files?: { file_type?: string; status?: string; recording_start?: string; recording_end?: string }[];
};

type SessionTimes = Pick<WebinarSession, "scheduledStartAt" | "durationMinutes">;
type SessionReplay = Pick<
  WebinarSession,
  "status" | "replayEnabled" | "replayUrl" | "replayExpiresAt" | "replayPublished" | "replayShareUrl" | "replayReadyAt"
>;

const MINUTE = 60_000;
const START_TOLERANCE = 60 * MINUTE;
const MIN_COVERAGE = 30 * MINUTE;
const PUBLISH_WINDOW = 14 * 24 * 60 * MINUTE;

export function recordingReady(meeting: ZoomRecordingMeeting) {
  if (!meeting.share_url) return false;
  const files = meeting.recording_files || [];
  if (!files.length) return false;
  return files.every((file) => !file.status || file.status === "completed");
}

export function shareUrlWithPasscode(shareUrl: string, passcode: string) {
  if (!shareUrl || !passcode) return shareUrl;
  const url = new URL(shareUrl);
  if (!url.searchParams.get("pwd")) url.searchParams.set("pwd", passcode);
  return url.toString();
}

function recordingEnd(meeting: ZoomRecordingMeeting) {
  const ends = (meeting.recording_files || []).map((file) => Date.parse(file.recording_end || "")).filter(Number.isFinite);
  if (ends.length) return Math.max(...ends);
  return Date.parse(meeting.start_time || "") + (meeting.duration || 0) * MINUTE;
}

/**
 * The finished recording of one session. It has to run at least 30 minutes past
 * the scheduled start, so a sound check beforehand is never published.
 */
export function selectSessionRecording(meetings: ZoomRecordingMeeting[], meetingId: string, session: SessionTimes) {
  const start = Date.parse(session.scheduledStartAt);
  const [chosen] = meetings
    .filter(
      (meeting) =>
        String(meeting.id || "") === meetingId &&
        recordingReady(meeting) &&
        Math.abs(Date.parse(meeting.start_time || "") - start) < START_TOLERANCE &&
        recordingEnd(meeting) >= start + MIN_COVERAGE,
    )
    .sort((left, right) => recordingEnd(right) - recordingEnd(left));
  if (!chosen?.share_url) return null;
  const passcode = chosen.recording_play_passcode || chosen.password || "";
  return {
    shareUrl: shareUrlWithPasscode(chosen.share_url, passcode),
    passcode: chosen.password || passcode,
  };
}

/**
 * True for a recently ended session whose replay was never published. Once
 * replayReadyAt is set the admin is in charge, so a hidden replay stays hidden.
 */
export function awaitingReplay(session: SessionTimes & SessionReplay, now = new Date()) {
  if (session.status === "canceled" || session.replayReadyAt || session.replayPublished) return false;
  if (session.replayEnabled && session.replayUrl) return false;
  const end = Date.parse(session.scheduledStartAt) + session.durationMinutes * MINUTE;
  return now.getTime() >= end && now.getTime() - end < PUBLISH_WINDOW;
}

/** The link visitors get for a session. A link entered by the admin wins over Zoom's. */
export function sessionReplay(session: SessionReplay & { replayPasscode: string | null }, now = new Date()) {
  if (session.replayExpiresAt && new Date(session.replayExpiresAt) <= now) return null;
  if (session.replayEnabled && session.replayUrl) return { url: session.replayUrl, passcode: null };
  if (session.replayPublished && session.replayShareUrl) {
    return {
      url: shareUrlWithPasscode(session.replayShareUrl, session.replayPasscode || ""),
      passcode: session.replayPasscode,
    };
  }
  return null;
}
