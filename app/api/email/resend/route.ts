import { getRegistrationToken } from "@/lib/auth/registration";
import { getRegistrationByToken, hitRateLimit, updateRegistration } from "@/lib/db/repo";
import { syncRegistrationEmail } from "@/lib/integrations/email";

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

  if (record.registration.confirmationEmailStatus === "queued" || record.registration.confirmationEmailStatus === "sent") {
    return Response.json({ error: "A confirmation has already been handed to the email provider. Check your inbox or spam folder." }, { status: 409 });
  }
  const result = await syncRegistrationEmail({ ...record, token });
  await updateRegistration(record.registration.id, {
    confirmation_email_status: result.ok ? (result.skipped ? "pending" : "queued") : "failed",
  });
  if (!result.ok || result.skipped) return Response.json({ error: "Email delivery is not available right now. Your seat remains reserved." }, { status: 503 });
  return Response.json({ ok: true, status: "queued" });
}
