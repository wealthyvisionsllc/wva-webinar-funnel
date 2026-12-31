import { connection } from "next/server";
import { webinarDefaults } from "@/config/app";
import { listSessions } from "@/lib/db/repo";
import { sessionReplay } from "@/lib/zoom/recordings";

export async function GET() {
  await connection();
  const sessions = await listSessions();
  for (const session of [...sessions].reverse()) {
    const replay = sessionReplay(session);
    if (!replay) continue;
    return Response.json({
      available: true,
      ...replay,
      title: webinarDefaults.title,
      sessionDate: session.scheduledStartAt,
    });
  }

  if (process.env.REPLAY_OVERRIDE_URL) {
    return Response.json({ available: true, url: process.env.REPLAY_OVERRIDE_URL, title: "Day Trading for Faith-Driven Individuals" });
  }
  return Response.json({ available: false });
}
