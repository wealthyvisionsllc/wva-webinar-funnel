import { getZoomRegistration } from "@/lib/integrations/zoom";
import { getRegistrationToken } from "@/lib/auth/registration";
import { getPublicUpcoming, getRegistrationByToken } from "@/lib/db/repo";
import { toPublicSession } from "@/lib/webinar/schedule";

export async function GET() {
  const token = await getRegistrationToken();
  const upcoming = await getPublicUpcoming();
  if (!token) {
    return Response.json({ session: upcoming, joinUrl: null, registered: false });
  }
  const record = await getRegistrationByToken(token);
  if (!record) {
    return Response.json({ session: upcoming, joinUrl: null, registered: false });
  }
  const session = toPublicSession(record.session);
  const individual = session.isLive && record.session.provider === "zoom" ? await getZoomRegistration(record.registration.id) : null;
  const joinUrl = session.isLive && record.registration.registrationStatus === "registered"
    ? record.session.provider === "zoom" ? individual?.join_url || null
      : typeof record.session.secureAccessConfiguration?.attendeeJoinUrl === "string" ? record.session.secureAccessConfiguration.attendeeJoinUrl : null
    : null;
  return Response.json({ session, joinUrl, registered: record.registration.registrationStatus === "registered" }, {headers:{"Cache-Control":"no-store"}});
}
