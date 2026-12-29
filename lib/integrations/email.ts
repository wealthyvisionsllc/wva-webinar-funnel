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

export async function sendEmail(input: { to: string; subject: string; text: string }) {
  if (!allowLiveEmail()) {
    console.info("[dev-email]", { to: input.to, subject: input.subject });
    return { ok: true, provider: "development-log", skipped: true };
  }

  const base = process.env.ACTIVECAMPAIGN_URL;
  const key = process.env.ACTIVECAMPAIGN_API_KEY;
  if (!base || !key) {
    return { ok: false, provider: "none", error: "Email provider is not configured" };
  }

  const api = `${new URL(base).origin}/api/3`;
  const headers = { "Api-Token": key, "Content-Type": "application/json" };
  const sync = await fetch(`${api}/contact/sync`, {
    method: "POST",
    headers,
    body: JSON.stringify({ contact: { email: input.to } }),
  });
  if (!sync.ok) return { ok: false, provider: "activecampaign", error: `Contact sync failed (${sync.status})` };
  return { ok: true, provider: "activecampaign" };
}
