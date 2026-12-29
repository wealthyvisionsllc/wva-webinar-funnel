import { getRegistrationToken } from "@/lib/auth/registration";
import { getRegistrationByToken, hitRateLimit, updateRegistration } from "@/lib/db/repo";
import { confirmationEmail, sendEmail } from "@/lib/integrations/email";
import { siteUrl } from "@/lib/env";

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

  const email = confirmationEmail(record.contact, record.session, `${siteUrl()}/live`);
  const result = await sendEmail({ to: record.contact.email, subject: email.subject, text: email.text });
  await updateRegistration(record.registration.id, {
    confirmation_email_status: result.ok ? (result.skipped ? "queued" : "sent") : "failed",
  });
  if (!result.ok) return Response.json({ error: "The confirmation email could not be sent." }, { status: 502 });
  return Response.json({ ok: true, status: result.skipped ? "queued" : "sent" });
}
