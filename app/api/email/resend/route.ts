import { getCurrentRegistration } from "@/lib/auth/registration";
import { hitRateLimit, updateRegistration } from "@/lib/db/repo";
import { confirmationEmail, sendEmail } from "@/lib/integrations/email";
import { siteUrl } from "@/lib/env";

export async function POST(request: Request) {
  const record = await getCurrentRegistration();
  if (!record) return Response.json({ error: "Registration required." }, { status: 401 });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const allowed = await hitRateLimit(`resend:${record.contact.id}:${ip}`, 3, 15 * 60_000);
  if (!allowed) {
    return Response.json({ error: "Please wait before requesting another confirmation email." }, { status: 429 });
  }

  const email = confirmationEmail(record.contact, record.session, `${siteUrl()}/live`);
  const result = await sendEmail({
    to: record.contact.email,
    firstName: record.contact.firstName,
    subject: email.subject,
    text: email.text,
  });
  await updateRegistration(record.registration.id, {
    confirmation_email_status: result.status,
  });
  if (result.status === "pending") {
    return Response.json({ error: "Confirmation emails are not available yet. Your seat is saved." }, { status: 503 });
  }
  if (result.status === "failed") return Response.json({ error: "The confirmation email could not be sent." }, { status: 502 });
  return Response.json({ ok: true, status: result.status });
}
