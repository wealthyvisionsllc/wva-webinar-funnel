import { siteUrl } from "@/lib/env";
import { getAdminDb } from "@/lib/db/client";
import { updateContact, updateRegistration } from "@/lib/db/repo";
import { confirmationEmail, sendEmail } from "@/lib/integrations/email";
import { recordWebinarContact } from "@/lib/integrations/activecampaign";
import { syncRegistrationToCrm } from "@/lib/integrations/crm";
import { registerZoomAttendee } from "@/lib/integrations/zoom";
import type { Contact, WebinarRegistration, WebinarSession } from "@/types/funnel";

export function accessUrlFor(registration: WebinarRegistration) {
  return registration.zoomJoinUrl || `${siteUrl()}/live`;
}

export async function completeRegistrationSideEffects(input: {
  contact: Contact;
  registration: WebinarRegistration;
  session: WebinarSession;
  duplicate: boolean;
}) {
  let registration = input.registration;
  const contact = input.contact;
  const session = input.session;

  try {
    const zoom = await registerZoomAttendee({
      email: contact.email,
      firstName: contact.firstName,
      startIso: session.scheduledStartAt,
      occurrenceId: session.zoomOccurrenceId,
    });
    if (zoom.ok) {
      await updateRegistration(registration.id, {
        zoom_registrant_id: zoom.registrantId,
        zoom_join_url: zoom.joinUrl,
        zoom_sync_status: "synced",
      });
      registration = { ...registration, zoomRegistrantId: zoom.registrantId, zoomJoinUrl: zoom.joinUrl, zoomSyncStatus: "synced" };
    } else {
      await updateRegistration(registration.id, { zoom_sync_status: zoom.skipped ? "skipped" : "failed" });
    }
  } catch (error) {
    console.error("zoom_registration_failed", error instanceof Error ? error.message : "unknown");
    await updateRegistration(registration.id, { zoom_sync_status: "failed" });
  }

  try {
    const ac = await recordWebinarContact({
      email: contact.email,
      firstName: contact.firstName,
      phone: contact.phone || undefined,
      subscribe: contact.emailMarketingConsent,
      tags: ["webinar:registered"],
      fields: {
        first_utm_source: contact.originalUtmSource || "",
        first_utm_medium: contact.originalUtmMedium || "",
        first_utm_campaign: contact.originalUtmCampaign || "",
        first_utm_content: contact.originalUtmContent || "",
        first_utm_term: contact.originalUtmTerm || "",
        first_funnel: "webinar",
        last_utm_source: registration.utmSource || "",
        last_utm_medium: registration.utmMedium || "",
        last_utm_campaign: registration.utmCampaign || "",
        last_utm_content: registration.utmContent || "",
        last_utm_term: registration.utmTerm || "",
        last_referrer: registration.referrer || "",
        last_landing_page: registration.landingPage || "",
        last_funnel: "webinar",
        webinar_session_id: session.id,
        webinar_session_date: session.scheduledStartAt,
        webinar_occurrence_id: session.zoomOccurrenceId || "",
        webinar_registration_url: `${siteUrl()}/`,
        webinar_replay_url: `${siteUrl()}/replay`,
      },
    });
    if (ac.ok) {
      await updateContact(contact.id, { ac_contact_id: ac.contactId });
      await updateRegistration(registration.id, { ac_sync_status: "synced" });
    } else {
      await updateRegistration(registration.id, { ac_sync_status: ac.skipped ? "skipped" : "failed" });
    }
  } catch (error) {
    console.error("ac_sync_failed", error instanceof Error ? error.message : "unknown");
    await updateRegistration(registration.id, { ac_sync_status: "failed" });
  }

  const crm = await syncRegistrationToCrm({ contact, registration, session });
  await updateRegistration(registration.id, {
    crm_sync_status: crm.ok ? (crm.skipped ? "skipped" : "synced") : "failed",
    crm_sync_error: crm.error || null,
  });
  if (crm.leadId) await updateContact(contact.id, { close_lead_id: crm.leadId });

  const email = confirmationEmail(contact, session, accessUrlFor(registration));
  const emailResult = await sendEmail({ to: contact.email, subject: email.subject, text: email.text });
  await updateRegistration(registration.id, {
    confirmation_email_status: emailResult.ok ? (emailResult.skipped ? "queued" : "sent") : "failed",
  });
  const db = getAdminDb();
  await db
    .from("scheduled_communications")
    .update({
      status: emailResult.ok ? (emailResult.skipped ? "queued" : "sent") : "failed",
      sent_at: emailResult.ok && !emailResult.skipped ? new Date().toISOString() : null,
      provider_message_id: emailResult.id || emailResult.provider,
      failure_reason: emailResult.error || null,
      attempt_count: 1,
      updated_at: new Date().toISOString(),
    })
    .eq("webinar_registration_id", registration.id)
    .eq("channel", "email")
    .eq("message_type", "confirmation");

  return { registration, emailResult, crm };
}
