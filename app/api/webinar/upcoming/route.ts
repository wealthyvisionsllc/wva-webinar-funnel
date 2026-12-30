import { connection } from "next/server";
import { getPublicUpcoming } from "@/lib/db/repo";

export async function GET() {
  await connection();
  try {
    const session = await getPublicUpcoming();
    return Response.json({ session, serverNow: new Date().toISOString() });
  } catch (error) {
    console.error("upcoming_session_failed", error instanceof Error ? error.message : "unknown");
    return Response.json({ error: "Unable to load the upcoming masterclass." }, { status: 500 });
  }
}
