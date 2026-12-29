import { allowLiveEmail } from "@/lib/env";
import { confirmationEmail, courseBuyerEmail, reminderEmail, type EmailTemplate } from "@/lib/email/templates";

export { confirmationEmail, courseBuyerEmail, reminderEmail };
export type { EmailTemplate };

export type SendResult = {
  ok: boolean;
  provider: string;
  skipped?: boolean;
  id?: string;
  error?: string;
};

function fromAddress() {
  return process.env.EMAIL_FROM || "Abel | Wealthy Visions <abel@wealthyvisions.com>";
}

export async function sendEmail(input: { to: string; subject: string; text: string }): Promise<SendResult> {
  if (!allowLiveEmail()) {
    console.info("[dev-email]", { to: input.to, subject: input.subject });
    return { ok: true, provider: "development-log", skipped: true };
  }

  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: fromAddress(),
        to: [input.to],
        subject: input.subject,
        text: input.text,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      return { ok: false, provider: "resend", error: `Resend returned ${response.status}` };
    }
    const body = (await response.json()) as { id?: string };
    return { ok: true, provider: "resend", id: body.id };
  }

  return { ok: false, provider: "none", error: "No transactional email provider is configured" };
}
