import { listSessions, updateSession } from "@/lib/db/repo";
import { siteUrl } from "@/lib/env";
import { listMeetingRecordings, zoomMeetingId } from "@/lib/integrations/zoom";
import { awaitingReplay, selectSessionRecording } from "@/lib/zoom/recordings";

export function replayPageUrl() {
  const configured = process.env.WEBINAR_REPLAY_URL || "";
  if (configured.startsWith("https://")) return configured;
  return `${siteUrl()}/replay`;
}

/** Publishes the Zoom recording of every recently ended session that has one ready. */
export async function publishReadyReplays() {
  const waiting = (await listSessions()).filter((session) => awaitingReplay(session));
  if (!waiting.length) return 0;
  const meetingId = zoomMeetingId();
  const recordings = await listMeetingRecordings(meetingId);
  let published = 0;
  for (const session of waiting) {
    const ready = selectSessionRecording(recordings, meetingId, session);
    if (!ready) continue;
    await updateSession(session.id, {
      replay_share_url: ready.shareUrl,
      replay_passcode: ready.passcode || null,
      replay_ready_at: new Date().toISOString(),
      replay_published: true,
    });
    published += 1;
  }
  return published;
}
