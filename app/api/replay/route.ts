import { connection } from "next/server";
import { webinarDefaults } from "@/config/app";
import { listSessions } from "@/lib/db/repo";
import { shareUrlWithPasscode } from "@/lib/zoom/replay";

export async function GET() {
  await connection();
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
      url: shareUrlWithPasscode(published.replayShareUrl || published.replayUrl || "", published.replayPasscode || ""),
      title: webinarDefaults.title,
      sessionDate: published.scheduledStartAt,
      passcode: published.replayPasscode,
    });
  }

  const previous = [...sessions]
    .reverse()
    .find(
      (session) =>
        session.replayEnabled &&
        session.replayUrl &&
        (!session.replayExpiresAt || new Date(session.replayExpiresAt) > new Date()),
    );
  if (previous) {
    return Response.json({
      available: true,
      url: previous.replayUrl,
      title: webinarDefaults.title,
      sessionDate: previous.scheduledStartAt,
    });
  }

  if (process.env.REPLAY_OVERRIDE_URL) {
    return Response.json({ available: true, url: process.env.REPLAY_OVERRIDE_URL, title: "Day Trading for Faith-Driven Individuals" });
  }
  return Response.json({ available: false });
}
