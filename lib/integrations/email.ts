import { allowLiveEmail, siteUrl } from "@/lib/env";
import { formatEasternDate, formatEasternTime } from "@/lib/webinar/timezone";
import type { Contact, WebinarSession } from "@/types/funnel";

export function confirmationEmail(contact: Contact, session: WebinarSession, accessUrl: string) {
  return {
    subject: "You're Registered! See You Sunday.",
    text: `Hey ${contact.firstName},

You're registered for the live masterclass. Come ready to work on structure and consistency.

Date: ${formatEasternDate(session.scheduledStartAt, session.timezone)}
Time: ${formatEasternTime(session.scheduledStartAt, session.timezone)}
Access: ${accessUrl}

See you Sunday,
Abel Melendez

Manage email preferences: ${siteUrl()}/privacy`,
  };
}

export type EmailResult = {
  /** "pending" means no message went out. Never report "sent" without a delivery call. */
  status: "sent" | "pending" | "failed";
  provider: string;
  error?: string;
};

/**
 * No transactional provider is connected yet, so this never delivers a message.
 * With live email on it adds the contact to ActiveCampaign and nothing more.
 */
export async function sendEmail(input: {
  to: string;
  firstName?: string;
  subject: string;
  text: string;
}): Promise<EmailResult> {
  if (!allowLiveEmail()) {
    console.info("[dev-email]", { to: input.to, subject: input.subject });
    return { status: "pending", provider: "development-log" };
  }

  const base = process.env.ACTIVECAMPAIGN_URL;
  const key = process.env.ACTIVECAMPAIGN_API_KEY;
  if (!base || !key) {
    return { status: "failed", provider: "none", error: "Email provider is not configured" };
  }

  const api = `${new URL(base).origin}/api/3`;
  const headers = { "Api-Token": key, "Content-Type": "application/json" };
  const sync = await fetch(`${api}/contact/sync`, {
    method: "POST",
    headers,
    body: JSON.stringify({ contact: { email: input.to, firstName: input.firstName } }),
  });
  if (!sync.ok) return { status: "failed", provider: "activecampaign", error: `Contact sync failed (${sync.status})` };
  return { status: "pending", provider: "activecampaign" };
}
