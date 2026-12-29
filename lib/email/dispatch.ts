import { reminderOffsetsMinutes } from "@/config/app";
import {
  getContactById,
  getRegistrationById,
  getSession,
  listDueCommunications,
  updateCommunication,
  updateRegistration,
} from "@/lib/db/repo";
import { confirmationEmail, reminderEmail, sendEmail } from "@/lib/integrations/email";
import { accessUrlFor } from "@/lib/registration/complete";

const reminderTypes = new Set(reminderOffsetsMinutes.map((item) => item.type));

export async function dispatchDueCommunications(limit = 50) {
  const due = await listDueCommunications(limit);
  const results = [];
  for (const row of due) {
    const contact = await getContactById(row.contact_id);
    const registration = await getRegistrationById(row.webinar_registration_id);
    if (!contact || !registration) {
      await updateCommunication(row.id, { status: "failed", failure_reason: "missing-record", attempt_count: (row.attempt_count || 0) + 1 });
      results.push({ id: row.id, status: "failed" });
      continue;
    }
    if (contact.emailSuppressed || contact.unsubscribedAt) {
      if (row.message_type !== "confirmation") {
        await updateCommunication(row.id, { status: "skipped", failure_reason: "suppressed" });
        results.push({ id: row.id, status: "skipped" });
        continue;
      }
    }
    const session = await getSession(registration.webinarSessionId);
    if (!session || session.status === "canceled") {
      await updateCommunication(row.id, { status: "canceled", failure_reason: "session-canceled" });
      results.push({ id: row.id, status: "canceled" });
      continue;
    }

    const accessUrl = accessUrlFor(registration);
    const template =
      row.message_type === "confirmation"
        ? confirmationEmail(contact, session, accessUrl)
        : reminderTypes.has(row.message_type)
          ? reminderEmail(contact, session, accessUrl, row.message_type as "reminder_24h")
          : null;
    if (!template) {
      await updateCommunication(row.id, { status: "skipped", failure_reason: "unknown-type" });
      results.push({ id: row.id, status: "skipped" });
      continue;
    }

    const sent = await sendEmail({ to: contact.email, subject: template.subject, text: template.text });
    const attempt = (row.attempt_count || 0) + 1;
    if (sent.ok && sent.skipped) {
      await updateCommunication(row.id, { status: "queued", attempt_count: attempt, failure_reason: "live-email-disabled" });
      results.push({ id: row.id, status: "queued" });
      continue;
    }
    if (!sent.ok) {
      await updateCommunication(row.id, {
        status: attempt >= 5 ? "failed" : "pending",
        attempt_count: attempt,
        failure_reason: sent.error || "send-failed",
      });
      results.push({ id: row.id, status: "failed" });
      continue;
    }
    await updateCommunication(row.id, {
      status: "sent",
      attempt_count: attempt,
      sent_at: new Date().toISOString(),
      provider_message_id: sent.id || sent.provider,
      failure_reason: null,
    });
    if (row.message_type === "confirmation") {
      await updateRegistration(registration.id, { confirmation_email_status: "sent" });
    }
    results.push({ id: row.id, status: "sent" });
  }
  return results;
}
