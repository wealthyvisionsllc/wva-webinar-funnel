import { listSessions } from "@/lib/db/repo";
import { listUserRecordings, recordingReady } from "@/lib/integrations/zoom";

export async function GET() {
  const sessions = await listSessions();
  const published = [...sessions]
    .reverse()
    .find(
      (session) =>
        session.replayPublished &&
        (session.replayShareUrl || session.replayUrl) &&
        (!session.replayExpiresAt || new Date(session.replayExpiresAt) > new Date()),
    );
  if (published) {
    return Response.json({
      available: true,
      url: published.replayShareUrl || published.replayUrl,
      title: published.title,
      sessionDate: published.scheduledStartAt,
      passcode: published.replayPasscode,
    });
  }

  const previous = [...sessions]
    .reverse()
    .find((session) => session.replayEnabled && session.replayUrl);
  if (previous) {
    return Response.json({
      available: true,
      url: previous.replayUrl,
      title: previous.title,
      sessionDate: previous.scheduledStartAt,
    });
  }

  try {
    const recordings = await listUserRecordings();
    const ready = recordings.find((item) => recordingReady(item));
    if (ready?.share_url && process.env.REPLAY_OVERRIDE_URL) {
      return Response.json({ available: true, url: process.env.REPLAY_OVERRIDE_URL, title: "The Trading Independence Masterclass" });
    }
  } catch {
    // Replay lookup stays unavailable until a recording is published.
  }

  if (process.env.REPLAY_OVERRIDE_URL) {
    return Response.json({ available: true, url: process.env.REPLAY_OVERRIDE_URL, title: "The Trading Independence Masterclass" });
  }
  return Response.json({ available: false });
}
