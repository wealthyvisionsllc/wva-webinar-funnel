import { getRegistrationByToken, recordEvent } from "@/lib/db/repo";
import { setRegistrationCookie } from "@/lib/auth/registration";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token") || "";
  const destination = url.searchParams.get("destination") === "replay" ? "replay" : "live";
  const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
  if (!/^[A-Za-z0-9_-]{32,64}$/.test(token)) return new Response("Invalid access link", { status: 400, headers });
  const record = await getRegistrationByToken(token);
  if (!record || record.registration.registrationStatus !== "registered" || record.session.status === "canceled" || Date.now() > new Date(record.session.scheduledStartAt).getTime() + 14 * 86400000) return new Response("Access link expired or invalid", { status: 403, headers });
  // A click is not evidence of attendance or a completed replay.
  if (destination === "replay") await recordEvent({ eventName: "webinar_replay_link_requested", eventId: `replay_link_${record.registration.id}`, contactId: record.contact.id, webinarRegistrationId: record.registration.id });
  await setRegistrationCookie(token);
  return new Response(null, { status: 303, headers: { ...headers, Location: `/${destination}` } });
}
