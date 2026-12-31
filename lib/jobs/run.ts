import { endApplicantFollowUps } from "@/lib/integrations/activecampaign";
import { ensureUpcomingSessions, updateSession } from "@/lib/db/repo";
import { classifySessionAttendance } from "@/lib/zoom/events";
import { deriveSessionStatus } from "@/lib/webinar/schedule";
import { publishReadyReplays } from "@/lib/zoom/replay";

export async function runWebinarJobs() {
  if (process.env.WEBINAR_JOBS_ENABLED !== "true") {
    return { ok: true, enabled: false, reason: "WEBINAR_JOBS_ENABLED is not true" };
  }

  const sessions = await ensureUpcomingSessions();
  const classified: string[] = [];
  for (const session of sessions) {
    if (deriveSessionStatus(session) === "completed" && session.status !== "completed") {
      await classifySessionAttendance(session.id);
      await updateSession(session.id, { status: "completed" });
      classified.push(session.id);
    }
  }

  let published = 0;
  try {
    published = await publishReadyReplays();
  } catch (error) {
    console.error("replay_publish_failed", error instanceof Error ? error.message : "unknown");
  }

  let followUps: Awaited<ReturnType<typeof endApplicantFollowUps>> | "failed" = "failed";
  try {
    followUps = await endApplicantFollowUps();
  } catch (error) {
    console.error("follow_up_check_failed", error instanceof Error ? error.message : "unknown");
  }

  return { ok: true, enabled: true, sessions: sessions.length, classified: classified.length, published, followUps };
}
