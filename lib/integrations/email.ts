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

export async function sendEmail(input: { to: string; subject: string; text: string }): Promise<SendResult> {
  console.info("[ac-owned-email]", { to: input.to, subject: input.subject });
  return { ok: true, provider: "activecampaign", skipped: true };
}
