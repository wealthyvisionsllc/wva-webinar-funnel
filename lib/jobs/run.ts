import { ensureUpcomingSessions, listSessions, updateSession } from "@/lib/db/repo";
import { listUserRecordings, recordingReady } from "@/lib/integrations/zoom";
import { classifySessionAttendance } from "@/lib/zoom/events";
import { deriveSessionStatus } from "@/lib/webinar/schedule";

export async function runWebinarJobs() {
  if (process.env.WEBINAR_JOBS_ENABLED !== "true") {
    return { ok: true, enabled: false, reason: "WEBINAR_JOBS_ENABLED is not true" };
  }

  const sessions = await ensureUpcomingSessions();
  const classified: string[] = [];
  for (const session of sessions) {
    if (deriveSessionStatus(session) === "completed" && session.status !== "canceled") {
      await classifySessionAttendance(session.id);
      if (session.status !== "completed") await updateSession(session.id, { status: "completed" });
      classified.push(session.id);
    }
  }

  let staged = 0;
  try {
    const recordings = await listUserRecordings();
    const ready = recordings.filter((item) => recordingReady(item));
    const current = await listSessions();
    for (const recording of ready) {
      const match = current.find(
        (session) =>
          recording.start_time &&
          Math.abs(new Date(session.scheduledStartAt).getTime() - Date.parse(recording.start_time)) < 60 * 60_000,
      );
      if (match && recording.share_url && !match.replayPublished) {
        await updateSession(match.id, {
          replay_share_url: recording.share_url,
          replay_passcode: recording.recording_play_passcode || recording.password || null,
          replay_ready_at: new Date().toISOString(),
        });
        staged += 1;
      }
    }
  } catch (error) {
    console.error("replay_stage_failed", error instanceof Error ? error.message : "unknown");
  }

  return { ok: true, enabled: true, sessions: sessions.length, classified: classified.length, staged };
}
