import { siteUrl } from "@/lib/env";

export type ZoomRecordingMeeting = {
  id?: string | number;
  uuid?: string;
  host_id?: string;
  start_time?: string;
  share_url?: string;
  password?: string;
  recording_play_passcode?: string;
  recording_files?: { file_type?: string; status?: string; recording_start?: string }[];
};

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

export function selectLatestCompleted(meetings: ZoomRecordingMeeting[], meetingId: string) {
  const ready = meetings
    .filter((meeting) => String(meeting.id || "") === meetingId && recordingReady(meeting))
    .sort((left, right) => Date.parse(right.start_time || "") - Date.parse(left.start_time || ""));
  const chosen = ready[0];
  if (!chosen?.share_url) return null;
  const passcode = chosen.recording_play_passcode || chosen.password || "";
  return {
    meetingId,
    occurrenceId: String(chosen.uuid || ""),
    sessionDate: chosen.start_time || "",
    shareUrl: shareUrlWithPasscode(chosen.share_url, passcode),
    passcode: chosen.password || passcode,
    source: "zoom" as const,
  };
}

export function replayPageUrl() {
  const configured = process.env.WEBINAR_REPLAY_URL || "";
  if (configured.startsWith("https://")) return configured;
  return `${siteUrl()}/replay`;
}
