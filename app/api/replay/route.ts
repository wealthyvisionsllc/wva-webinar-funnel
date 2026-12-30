import { connection } from "next/server";
import { listSessions } from "@/lib/db/repo";

export async function GET() {
  await connection();
  const sessions = await listSessions();
  const replay = [...sessions]
    .reverse()
    .find((session) => session.replayEnabled && session.replayUrl && (!session.replayExpiresAt || new Date(session.replayExpiresAt) > new Date()));
  if (!replay) return Response.json({ available: false });
  return Response.json({ available: true, url: replay.replayUrl, title: replay.title });
}
