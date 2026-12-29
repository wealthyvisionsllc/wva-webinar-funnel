import { cronSecret } from "@/lib/env";
import { ensureUpcomingSessions } from "@/lib/db/repo";

export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  if (!cronSecret() || auth !== `Bearer ${cronSecret()}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sessions = await ensureUpcomingSessions();
  return Response.json({ ok: true, count: sessions.length });
}
