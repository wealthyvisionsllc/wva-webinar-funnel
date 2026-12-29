import { allowLiveEmail } from "@/lib/env";
import type { Contact, WebinarRegistration, WebinarSession } from "@/types/funnel";

export type CrmSyncResult = { ok: boolean; provider: string; skipped?: boolean; error?: string };

async function postJson(url: string, payload: unknown, headers: Record<string, string> = {}) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(9000),
  });
  if (!response.ok) throw new Error(`CRM returned ${response.status}`);
}

export async function syncRegistrationToCrm(input: {
  contact: Contact;
  registration: WebinarRegistration;
  session: WebinarSession;
}): Promise<CrmSyncResult> {
  const closeKey = process.env.CLOSE_API_KEY;
  const webhook = process.env.CRM_WEBHOOK_URL;

  if (!allowLiveEmail() && process.env.NODE_ENV !== "production") {
    return { ok: true, provider: "development-log", skipped: true };
  }

  try {
    if (closeKey) {
      await postJson(
        "https://api.close.com/api/v1/lead/",
        {
          name: input.contact.firstName,
          description: `Webinar registration · ${input.session.title} · ${input.session.scheduledStartAt}`,
          contacts: [
            {
              name: input.contact.firstName,
              emails: [{ email: input.contact.email, type: "home" }],
              phones: input.contact.phone ? [{ phone: input.contact.phone, type: "mobile" }] : [],
            },
          ],
        },
        { Authorization: `Basic ${Buffer.from(`${closeKey}:`).toString("base64")}` },
      );
      return { ok: true, provider: "close" };
    }

    if (webhook) {
      await postJson(webhook, {
        tag: "Webinar Registered",
        contact: {
          firstName: input.contact.firstName,
          email: input.contact.email,
          phone: input.contact.phone,
        },
        session: {
          id: input.session.id,
          start: input.session.scheduledStartAt,
        },
      });
      return { ok: true, provider: "webhook" };
    }

    return { ok: true, provider: "none", skipped: true };
  } catch (error) {
    return { ok: false, provider: closeKey ? "close" : "webhook", error: error instanceof Error ? error.message : "CRM error" };
  }
}
