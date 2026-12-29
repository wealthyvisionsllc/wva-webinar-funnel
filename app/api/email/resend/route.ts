import { getRegistrationToken } from "@/lib/auth/registration";
import { getRegistrationByToken, hitRateLimit, updateRegistration } from "@/lib/db/repo";
import { reenterConfirmation } from "@/lib/integrations/activecampaign";

export async function POST(request: Request) {
  const token = await getRegistrationToken();
  if (!token) return Response.json({ error: "Registration required." }, { status: 401 });
  const record = await getRegistrationByToken(token);
  if (!record) return Response.json({ error: "Registration required." }, { status: 401 });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const allowed = await hitRateLimit(`resend:${record.contact.id}:${ip}`, 3, 15 * 60_000);
  if (!allowed) {
    return Response.json({ error: "Please wait before requesting another confirmation email." }, { status: 429 });
  }

  const result = await reenterConfirmation(record.contact.email);
  await updateRegistration(record.registration.id, {
    confirmation_email_status: result.ok ? "queued" : "failed",
  });
  if (!result.ok) return Response.json({ error: "The confirmation email could not be queued." }, { status: 502 });
  return Response.json({ ok: true, status: "queued" });
}
