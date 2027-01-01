import { webinarDefaults } from "@/config/app";
import { siteUrl } from "@/lib/env";
import { closeConfigured, upsertLead } from "@/lib/integrations/close";
import type { Contact, WebinarRegistration, WebinarSession } from "@/types/funnel";

export type CrmSyncResult = {
  ok: boolean;
  provider: string;
  skipped?: boolean;
  leadId?: string;
  created?: boolean;
  error?: string;
};

export async function syncRegistrationToCrm(input: {
  contact: Contact;
  registration: WebinarRegistration;
  session: WebinarSession;
}): Promise<CrmSyncResult> {
  if (!closeConfigured()) {
    const webhook = process.env.CRM_WEBHOOK_URL;
    if (!webhook) return { ok: true, provider: "none", skipped: true };
    try {
      const response = await fetch(webhook, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(process.env.CRM_WEBHOOK_TOKEN ? { Authorization: `Bearer ${process.env.CRM_WEBHOOK_TOKEN}` } : {}),
        },
        body: JSON.stringify({
          tag: "Webinar Registered",
          contact: {
            firstName: input.contact.firstName,
            email: input.contact.email,
            phone: input.contact.phone,
          },
          session: { id: input.session.id, start: input.session.scheduledStartAt },
          funnelUrl: siteUrl(),
          liveUrl: `${siteUrl()}/live`,
          replayUrl: `${siteUrl()}/replay`,
        }),
        signal: AbortSignal.timeout(9000),
      });
      if (!response.ok) throw new Error(`CRM returned ${response.status}`);
      return { ok: true, provider: "webhook" };
    } catch (error) {
      return { ok: false, provider: "webhook", error: error instanceof Error ? error.message : "CRM error" };
    }
  }

  try {
    const result = await upsertLead({
      email: input.contact.email,
      name: input.contact.firstName,
      phone: input.contact.phone || undefined,
      description: `Webinar registration · ${webinarDefaults.title} · ${input.session.scheduledStartAt} · ${siteUrl()}`,
      source: input.registration.utmSource || input.contact.originalSource || "webinar-funnel",
    });
    if (!result.ok) return { ok: false, provider: "close", skipped: result.skipped, error: result.error };
    return { ok: true, provider: "close", leadId: result.leadId, created: result.created };
  } catch (error) {
    return { ok: false, provider: "close", error: error instanceof Error ? error.message : "CRM error" };
  }
}
