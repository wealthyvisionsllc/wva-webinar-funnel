import { applicationNote, qualifies, type Application } from "@/lib/application/schema";
import { getContactByEmail, markLatestRegistrationApplied, recordEvent, updateContact, upsertContact } from "@/lib/db/repo";
import { addLeadNote, closeConfigured, findLeadByEmail, upsertLead } from "@/lib/integrations/close";
import type { Contact } from "@/types/funnel";

type Saved = { contact: Contact; event: Parameters<typeof recordEvent>[0] & { metadata: Record<string, unknown> } };

export async function saveApplication(input: Application): Promise<Saved> {
  // Anyone can type any email here, so an existing contact's details and consent
  // stay as they are. What was typed is kept with the application itself.
  const contact =
    (await getContactByEmail(input.email)) ||
    (await upsertContact({
      firstName: input.firstName,
      email: input.email,
      phone: input.phone,
      emailMarketingConsent: false,
      smsMarketingConsent: false,
      attribution: input.attribution,
    }));
  const qualified = qualifies(input);
  const registrationId = await markLatestRegistrationApplied(contact.id, qualified ? "qualified" : "not_qualified");
  const { website: _website, ...answers } = input;
  void _website;
  const event = {
    eventName: "application_completed",
    eventId: `application_${crypto.randomUUID()}`,
    contactId: contact.id,
    webinarRegistrationId: registrationId,
    metadata: { ...answers, qualified, crm: "pending" },
  };
  await recordEvent(event);
  return { contact, event };
}

/** Adds the application to Close and records whether that worked. */
export async function sendApplicationToCrm(input: Application, saved: Saved) {
  let crm = "skipped";
  if (closeConfigured()) {
    try {
      let leadId = (await findLeadByEmail(input.email))?.id;
      if (!leadId) {
        const lead = await upsertLead({
          email: input.email,
          name: `${input.firstName} ${input.lastName}`,
          phone: input.phone,
          source: input.attribution.utmSource || "webinar-funnel",
        });
        if (!lead.ok) throw new Error(lead.error);
        leadId = lead.leadId;
      }
      await addLeadNote(leadId, applicationNote(input));
      await updateContact(saved.contact.id, { close_lead_id: leadId });
      crm = "synced";
    } catch (error) {
      console.error("application_crm_failed", error instanceof Error ? error.message : "unknown");
      crm = "failed";
    }
  }
  await recordEvent({ ...saved.event, metadata: { ...saved.event.metadata, crm } });
}
