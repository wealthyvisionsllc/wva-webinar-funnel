import { getCurrentRegistration } from "@/lib/auth/registration";
import { getPublicUpcoming } from "@/lib/db/repo";
import { toPublicSession } from "@/lib/webinar/schedule";

export async function GET() {
  const record = await getCurrentRegistration();
  if (!record) {
    return Response.json({ session: await getPublicUpcoming(), joinUrl: null, registered: false });
  }
  const session = toPublicSession(record.session);
  const personal = record.registration.zoomJoinUrl;
  const fallback =
    typeof record.session.secureAccessConfiguration?.attendeeJoinUrl === "string"
      ? String(record.session.secureAccessConfiguration.attendeeJoinUrl)
      : process.env.WEBINAR_JOIN_URL || null;
  const joinUrl = session.isLive ? personal || fallback : null;
  return Response.json({ session, joinUrl, registered: true });
}
