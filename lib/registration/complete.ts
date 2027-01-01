import { googleCalendarUrl } from "@/lib/calendar";
import { siteUrl } from "@/lib/env";
import { replayPageUrl } from "@/lib/zoom/replay";
import { getAdminDb } from "@/lib/db/client";
import { updateContact, updateRegistration } from "@/lib/db/repo";
import { AC_TAGS, REENTRY_TAGS, isClientContact, maySubscribe, recordWebinarContact } from "@/lib/integrations/activecampaign";
import { syncRegistrationToCrm } from "@/lib/integrations/crm";
import { registerZoomAttendee } from "@/lib/integrations/zoom";
import { formatEasternDateTime } from "@/lib/webinar/timezone";
import { formatAcDateTime, nurtureEligible, reminderEligibility } from "@/lib/webinar/reminders";
import type { Contact, WebinarRegistration, WebinarSession } from "@/types/funnel";

export function accessUrlFor(registration: WebinarRegistration) {
  return registration.zoomJoinUrl || `${siteUrl()}/live`;
}

async function logAcHandoff(registrationId: string, status: "queued" | "skipped" | "failed", reason: string) {
  const db = getAdminDb();
  await db
    .from("scheduled_communications")
    .update({
      status,
      failure_reason: reason,
      provider_message_id: "activecampaign",
      attempt_count: 1,
      updated_at: new Date().toISOString(),
    })
    .eq("webinar_registration_id", registrationId)
    .eq("channel", "email")
    .eq("status", "pending");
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
      registration = {
        ...registration,
        zoomRegistrantId: zoom.registrantId,
        zoomJoinUrl: zoom.joinUrl,
        zoomSyncStatus: "synced",
      };
    } else {
      await updateRegistration(registration.id, { zoom_sync_status: zoom.skipped ? "skipped" : "failed" });
    }
  } catch (error) {
    console.error("zoom_registration_failed", error instanceof Error ? error.message : "unknown");
    await updateRegistration(registration.id, { zoom_sync_status: "failed" });
  }

  const reminders = reminderEligibility(session.scheduledStartAt, new Date());
  const joinUrl = accessUrlFor(registration);
  try {
    const ac = await recordWebinarContact({
      email: contact.email,
      firstName: contact.firstName,
      phone: contact.phone || undefined,
      subscribe: true,
      clearTags: REENTRY_TAGS,
      tags: [],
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
        webinar_session_datetime: formatAcDateTime(session.scheduledStartAt),
        webinar_session_datetime_et: formatEasternDateTime(session.scheduledStartAt, session.timezone),
        webinar_occurrence_id: session.zoomOccurrenceId || "",
        webinar_registration_url: `${siteUrl()}/`,
        webinar_replay_url: replayPageUrl(),
        webinar_join_url: joinUrl,
        webinar_calendar_url: googleCalendarUrl(session),
        webinar_remind_24h_at: formatAcDateTime(reminders[0].sendAt.toISOString()),
        webinar_remind_3h_at: formatAcDateTime(reminders[1].sendAt.toISOString()),
        webinar_remind_1h_at: formatAcDateTime(reminders[2].sendAt.toISOString()),
        webinar_remind_15m_at: formatAcDateTime(reminders[3].sendAt.toISOString()),
        webinar_live_at: formatAcDateTime(session.scheduledStartAt),
      },
    });
    if (ac.ok) {
      const client = await isClientContact(ac.contactId);
      const subscribed = await maySubscribe(ac.contactId);
      const tags: string[] = [AC_TAGS.webinarRegistered];
      // Reminders and live-now are session logistics. Apply them for every
      // registrant whose send time is still ahead, unless ActiveCampaign has
      // the contact unsubscribed. Do not resubscribe an unsubscribed contact.
      if (subscribed) {
        tags.push(...reminders.filter((item) => item.eligible).map((item) => item.tag));
      }
      if (subscribed && !client && nurtureEligible(session.scheduledStartAt, new Date(), contact.emailMarketingConsent)) {
        tags.push(AC_TAGS.webinarNurture);
      }
      await recordWebinarContact({
        email: contact.email,
        subscribe: false,
        tags,
      });
      await updateContact(contact.id, { ac_contact_id: ac.contactId });
      await updateRegistration(registration.id, {
        ac_sync_status: "synced",
        confirmation_email_status: "queued",
      });
      await logAcHandoff(registration.id, "queued", "handed-to-activecampaign");
    } else {
      await updateRegistration(registration.id, {
        ac_sync_status: ac.skipped ? "skipped" : "failed",
        confirmation_email_status: ac.skipped ? "pending" : "failed",
      });
      await logAcHandoff(registration.id, ac.skipped ? "skipped" : "failed", ac.error || "activecampaign-skipped");
    }
  } catch (error) {
    console.error("ac_sync_failed", error instanceof Error ? error.message : "unknown");
    await updateRegistration(registration.id, { ac_sync_status: "failed", confirmation_email_status: "failed" });
    await logAcHandoff(registration.id, "failed", error instanceof Error ? error.message : "ac-sync-failed");
  }

  const crm = await syncRegistrationToCrm({ contact, registration, session });
  await updateRegistration(registration.id, {
    crm_sync_status: crm.ok ? (crm.skipped ? "skipped" : "synced") : "failed",
    crm_sync_error: crm.error || null,
  });
  if (crm.leadId) await updateContact(contact.id, { close_lead_id: crm.leadId });

  return { registration, crm };
}
